/**
 * Comprobación rápida de si el scraper puede capturar una web (F2.1). Hace pocas peticiones en paralelo,
 * con un tope de tiempo total, y responde una de tres cosas:
 *   - accessible: hay datos de producto legibles (Shopify /products.json, WooCommerce Store API o una
 *     ficha del sitemap con JSON-LD Product). Es lo que usan los adaptadores de `scrapers/`.
 *   - shopping_only: la web responde, pero no encontramos datos de producto legibles. La captura directa
 *     probablemente fallará; se puede seguir vía Google Shopping.
 *   - blocked: protección anti-bots (403/429/503, desafío de Cloudflare, DataDome…) o la web no responde.
 *     No es accesible por captura directa.
 * Sin dependencias (ni `server-only` ni alias `@/`): la usan el panel, los tests y `scrapers/src/check-access.ts`.
 * Los patrones copian los de `scrapers/src/http.ts` y `scrapers/src/adapters/generic.ts`: si cambian allí, cambiar aquí.
 */

export type SiteAccessStatus = 'accessible' | 'shopping_only' | 'blocked';
export type ProbeKind = 'home' | 'api' | 'robots' | 'sitemap' | 'page';

export interface SiteAccessProbe {
  /** Qué se probaba: la home, una API de plataforma, robots.txt, un sitemap o una ficha. */
  kind: ProbeKind;
  url: string;
  status: number | null;
  /** Protección anti-bots detectada por cabeceras o contenido. */
  blockedBy?: string | null;
  error?: string;
  ms: number;
}

export interface SiteAccessResult {
  url: string;
  status: SiteAccessStatus;
  platform: 'shopify' | 'woocommerce' | 'generic' | null;
  blockedBy: string | null;
  /** Explicación corta para el usuario. */
  reason: string;
  probes: SiteAccessProbe[];
  ms: number;
}

export const ACCESS_LABEL: Record<SiteAccessStatus, { es: string; en: string }> = {
  accessible: { es: 'Accesible', en: 'Accessible' },
  shopping_only: { es: 'Solo vía Google Shopping', en: 'Google Shopping only' },
  blocked: { es: 'No accesible por captura directa', en: 'Not accessible by direct capture' },
};

const DEFAULT_UA = 'Mozilla/5.0 (compatible; CompeteBot/0.1; +https://github.com/jaumegodia/compete)';
const PRODUCT_URL = /\/(products?|productos?|p)\/[^/]+|-p-\d+\/?$|\/\d+-[^/]+\.html$/i;
const PRODUCT_SITEMAP_HINT = /product|producto|catalog|articulo|item/i;
const EXCLUDE = /\/(blog|news|noticias|pages?|legal|privacidad|privacy|cookies|contact|contacto|faq|ayuda|help|account|cuenta|cart|carrito|checkout|search|tag|author)(\/|$)|\.(jpe?g|png|webp|gif|svg|pdf)$/i;

type Fetch = typeof fetch;

export interface CheckOptions {
  /** Tope total en milisegundos (el criterio de la tarea es < 15 s). */
  budgetMs?: number;
  /** Tope por petición. */
  requestMs?: number;
  userAgent?: string;
  fetchImpl?: Fetch;
}

/** Protección anti-bots por cabeceras (igual que `blockedByOf` en scrapers/src/http.ts) o por el contenido de la página de desafío. */
export function detectBlock(status: number, headers: Headers, body = ''): string | null {
  const head = body.slice(0, 20000);
  const server = headers.get('server') ?? '';
  // Una página 200 normal de Cloudflare también carga /cdn-cgi/challenge-platform: con 200 solo cuenta el título del desafío
  if (status === 200) return /<title>\s*(just a moment|un momento)/i.test(head) ? 'Cloudflare' : null;
  if (status !== 403 && status !== 503 && status !== 429) return null;
  if (headers.get('cf-mitigated') || /cloudflare/i.test(server) || /cf-chl|challenge-platform/i.test(head)) return 'Cloudflare';
  if (headers.get('x-datadome') || /datadome/i.test(server) || /captcha-delivery|datadome/i.test(head)) return 'DataDome';
  if (/akamai/i.test(server) || headers.get('akamai-grn')) return 'Akamai';
  if (/px-captcha|perimeterx/i.test(head)) return 'PerimeterX';
  if (/incapsula/i.test(head) || headers.get('x-iinfo')) return 'Imperva';
  if (/captcha|access denied|acceso denegado|\bbots?\b/i.test(head)) return 'desconocida';
  return status === 429 ? 'límite de peticiones' : null;
}

export const extractLocs = (xml: string): string[] =>
  [...xml.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)\s*(?:\]\]>)?\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, '&'));

const pathOf = (u: string) => {
  try {
    return new URL(u).pathname;
  } catch {
    return '';
  }
};

/** De las URLs de un sitemap, la primera que parece una ficha de producto. */
export function pickProductUrl(locs: string[]): string | null {
  return locs.find((u) => PRODUCT_URL.test(pathOf(u)) && !EXCLUDE.test(pathOf(u))) ?? null;
}

/**
 * Fichas a probar: la primera con pinta de ficha o, si ninguna encaja con los patrones conocidos (webs con
 * fichas en /colchones/modelo-x), hasta `n` URLs repartidas por el sitemap, fuera de la home y de las excluidas.
 */
export function pickCandidatePages(locs: string[], n = 3): string[] {
  const likely = pickProductUrl(locs);
  if (likely) return [likely];
  const pool = locs.filter((u) => {
    const p = pathOf(u);
    return p.length > 1 && !EXCLUDE.test(p);
  });
  if (pool.length <= n) return pool;
  return Array.from({ length: n }, (_, i) => pool[Math.floor(((i + 1) * pool.length) / (n + 1))]);
}

/** ¿Hay un nodo JSON-LD de tipo Product en el HTML? */
export function hasProductJsonLd(html: string): boolean {
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      if (containsProduct(JSON.parse(m[1].trim()))) return true;
    } catch {
      /* JSON-LD mal formado */
    }
  }
  return false;
}

function containsProduct(node: unknown): boolean {
  if (Array.isArray(node)) return node.some(containsProduct);
  if (!node || typeof node !== 'object') return false;
  const o = node as Record<string, unknown>;
  const types = ([] as unknown[]).concat(o['@type'] ?? []);
  if (types.some((t) => typeof t === 'string' && /^(Product|ProductGroup)$/.test(t.replace(/^.*[/#]/, '')))) return true;
  return containsProduct(o['@graph'] ?? null) || containsProduct(o.mainEntity ?? null);
}

export function normalizeBase(url: string): string {
  const u = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
  return `${u.protocol}//${u.host}`;
}

/**
 * Resultado a partir de lo que respondió cada prueba. Separado de la red para poder probarlo.
 * `api`: plataforma cuya API pública devolvió productos. `productPage`: si una ficha trae JSON-LD Product.
 */
export function classifyAccess(input: {
  url: string;
  probes: SiteAccessProbe[];
  api: 'shopify' | 'woocommerce' | null;
  productPage: boolean;
  ms: number;
}): SiteAccessResult {
  const { url, probes, api, productPage, ms } = input;
  const base = { url, probes, ms };
  if (api) return { ...base, status: 'accessible', platform: api, blockedBy: null, reason: api === 'shopify' ? 'Tienda Shopify con catálogo público.' : 'Tienda WooCommerce con Store API pública.' };
  if (productPage) return { ...base, status: 'accessible', platform: 'generic', blockedBy: null, reason: 'Las fichas de producto tienen datos estructurados (JSON-LD).' };

  // Las APIs de plataforma no cuentan para el bloqueo: muchas webs responden 403 a rutas que no son suyas
  const relevant = probes.filter((p) => p.kind !== 'api');
  const blockedBy = probes.find((p) => p.blockedBy)?.blockedBy ?? null;
  const answered = relevant.filter((p) => p.status !== null && p.status < 400);
  const isForbidden = (p: SiteAccessProbe) => p.status === 403 || p.status === 429 || p.status === 503;
  const forbidden = relevant.filter(isForbidden);
  // Bloqueada: desafío anti-bots; o la home o las fichas responden 403/429/503 (aunque robots.txt y el sitemap
  // respondan, como en flex.es); o nada respondió bien y algo respondió 403/429/503
  const keyForbidden = relevant.some((p) => (p.kind === 'home' || p.kind === 'page') && isForbidden(p));
  if (blockedBy || keyForbidden || (!answered.length && forbidden.length)) {
    const codes = [...new Set(forbidden.map((p) => p.status))].join(', ');
    const what = keyForbidden && answered.length ? 'la home y las fichas de producto' : 'la web';
    return {
      ...base,
      status: 'blocked',
      platform: null,
      blockedBy,
      reason: `La web bloquea nuestra captura${blockedBy && blockedBy !== 'desconocida' ? ` (protección anti-bots: ${blockedBy})` : ' (protección anti-bots)'}${codes ? `: ${what} responde${what === 'la web' ? '' : 'n'} HTTP ${codes}` : ''}.`,
    };
  }
  if (!answered.length) {
    return { ...base, status: 'blocked', platform: null, blockedBy: null, reason: 'La web no responde a tiempo.' };
  }
  return {
    ...base,
    status: 'shopping_only',
    platform: null,
    blockedBy: null,
    reason: 'La web responde, pero no encontramos fichas con datos de producto legibles (sitemap, API pública o JSON-LD).',
  };
}

/** Prueba de accesibilidad. Nunca lanza: los fallos de red cuentan como «sin respuesta». */
export async function checkSiteAccess(rawUrl: string, opts: CheckOptions = {}): Promise<SiteAccessResult> {
  const { budgetMs = 12000, requestMs = 6000, userAgent = DEFAULT_UA, fetchImpl = fetch } = opts;
  const started = Date.now();
  const deadline = started + budgetMs;
  const baseUrl = normalizeBase(rawUrl);
  const probes: SiteAccessProbe[] = [];

  async function get(kind: ProbeKind, url: string, accept = '*/*'): Promise<{ status: number | null; text: string }> {
    const t0 = Date.now();
    const left = deadline - t0;
    if (left < 300) {
      probes.push({ kind, url, status: null, error: 'sin tiempo', ms: 0 });
      return { status: null, text: '' };
    }
    try {
      const res = await fetchImpl(url, {
        headers: { 'user-agent': userAgent, accept, 'accept-language': 'es-ES,es;q=0.9' },
        redirect: 'follow',
        signal: AbortSignal.timeout(Math.min(requestMs, left)),
      });
      // Solo hace falta el principio de la respuesta (los sitemaps grandes pesan varios MB)
      const text = (await res.text()).slice(0, 2_000_000);
      probes.push({ kind, url, status: res.status, blockedBy: detectBlock(res.status, res.headers, text), ms: Date.now() - t0 });
      return { status: res.status, text };
    } catch (e) {
      probes.push({ kind, url, status: null, error: (e as Error).name === 'TimeoutError' ? 'tiempo agotado' : (e as Error).message, ms: Date.now() - t0 });
      return { status: null, text: '' };
    }
  }

  const json = (text: string): unknown => {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  };

  async function shopify(): Promise<boolean> {
    const r = await get('api', `${baseUrl}/products.json?limit=1`, 'application/json');
    const data = r.status === 200 ? (json(r.text) as { products?: unknown[] } | null) : null;
    return Array.isArray(data?.products) && data.products.length > 0;
  }

  async function woo(): Promise<boolean> {
    const r = await get('api', `${baseUrl}/wp-json/wc/store/v1/products?per_page=1`, 'application/json');
    const data = r.status === 200 ? json(r.text) : null;
    return Array.isArray(data) && data.length > 0;
  }

  /** robots.txt → sitemap (y un hijo de producto si es un índice) → una ficha → ¿JSON-LD Product? */
  async function productPage(): Promise<boolean> {
    const robots = await get('robots', `${baseUrl}/robots.txt`, 'text/plain');
    const declared = robots.status === 200 ? [...robots.text.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1]) : [];
    const sitemaps = declared.length ? declared : [`${baseUrl}/sitemap.xml`];
    let locs: string[] = [];
    for (const sm of sitemaps.slice(0, 2)) {
      const r = await get('sitemap', sm, 'application/xml,text/xml');
      if (r.status !== 200) continue;
      locs = extractLocs(r.text);
      if (/<sitemapindex[\s>]/i.test(r.text)) {
        // Sin la palabra «sitemap», que contiene «item» y haría que todos parecieran de producto
        const child = locs.find((l) => PRODUCT_SITEMAP_HINT.test(pathOf(l).replace(/sitemap/gi, ''))) ?? locs[0];
        if (!child) continue;
        const c = await get('sitemap', child, 'application/xml,text/xml');
        locs = c.status === 200 ? extractLocs(c.text) : [];
      }
      if (pickCandidatePages(locs).length) break;
    }
    const pages = pickCandidatePages(locs);
    if (!pages.length) return false;
    const results = await Promise.all(pages.map((p) => get('page', p, 'text/html')));
    return results.some((r) => r.status === 200 && hasProductJsonLd(r.text));
  }

  const home = get('home', baseUrl, 'text/html');
  const [isShopify, isWoo, hasPage] = await Promise.all([shopify(), woo(), productPage(), home]);
  return classifyAccess({
    url: baseUrl,
    probes,
    api: isShopify ? 'shopify' : isWoo ? 'woocommerce' : null,
    productPage: hasPage,
    ms: Date.now() - started,
  });
}
