import 'server-only';
import { bareDomain } from './competitor-ranking';
import { db } from './db';
import { checkSiteAccess, type SiteAccessResult } from './site-access';

/**
 * Accesibilidad de las webs de competidores (F2.1) para el alta y Marcas y webs.
 * Caché en memoria de 6 horas por dominio: la misma web se comprueba al ver los sugeridos y al enviar el formulario.
 */
const TTL_MS = 6 * 3600 * 1000;
const cache = new Map<string, { at: number; res: SiteAccessResult }>();

/** Webs ya dadas de alta (con o sin www): ya tenemos su histórico o se siguen por otra vía (p. ej. Google Shopping). */
async function knownDomains(domains: string[]): Promise<Set<string>> {
  if (!domains.length) return new Set();
  const urls = domains.flatMap((d) => [`https://${d}`, `https://www.${d}`, `http://${d}`, `http://www.${d}`]);
  const { data } = await db().from('sites').select('base_url').in('base_url', urls);
  return new Set((data ?? []).map((s: { base_url: string }) => bareDomain(s.base_url)));
}

/**
 * Comprueba varias webs en paralelo (cada una con su tope de 12 s). Devuelve, por dominio sin www, el resultado,
 * o null si la web ya se captura (no hace falta avisar). Nunca lanza.
 */
export async function checkCompetitorsAccess(urls: string[]): Promise<Map<string, SiteAccessResult | null>> {
  const domains = [...new Set(urls.map(bareDomain).filter((d) => d.includes('.')))];
  const out = new Map<string, SiteAccessResult | null>();
  let known = new Set<string>();
  try {
    known = await knownDomains(domains);
  } catch {
    /* sin base de datos se comprueban todas */
  }
  await Promise.all(
    domains.map(async (d) => {
      if (known.has(d)) return out.set(d, null);
      const hit = cache.get(d);
      if (hit && Date.now() - hit.at < TTL_MS) return out.set(d, hit.res);
      const res = await checkSiteAccess(d, { userAgent: process.env.SCRAPER_USER_AGENT });
      cache.set(d, { at: Date.now(), res });
      out.set(d, res);
    }),
  );
  return out;
}

/** Las webs con problemas, para el aviso del formulario. */
export const problems = (results: Map<string, SiteAccessResult | null>) =>
  [...results.entries()].filter((e): e is [string, SiteAccessResult] => e[1] !== null && e[1].status !== 'accessible');
