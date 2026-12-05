import { describe, expect, it } from 'vitest';
import { checkSiteAccess, detectBlock, hasProductJsonLd, pickProductUrl } from '../../web/lib/site-access.js';

type Route = { status: number; body?: string; headers?: Record<string, string> };

/** fetch falso: responde según la ruta; lo que no está, 404. */
function fakeFetch(routes: Record<string, Route>): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = String(input);
    const r = routes[url] ?? { status: 404, body: 'not found' };
    return new Response(r.body ?? '', { status: r.status, headers: r.headers });
  }) as typeof fetch;
}

const CF_403: Route = { status: 403, body: '<title>Just a moment...</title><script src="/cdn-cgi/challenge-platform/h/b/orchestrate"></script>', headers: { server: 'cloudflare', 'cf-mitigated': 'challenge' } };

describe('comprobación de accesibilidad', () => {
  it('Shopify con /products.json público → accesible', async () => {
    const res = await checkSiteAccess('tienda.com', {
      fetchImpl: fakeFetch({
        'https://tienda.com': { status: 200, body: '<html>Shopify</html>' },
        'https://tienda.com/products.json?limit=1': { status: 200, body: JSON.stringify({ products: [{ id: 1 }] }) },
      }),
    });
    expect(res.status).toBe('accessible');
    expect(res.platform).toBe('shopify');
  });

  it('WooCommerce con Store API → accesible', async () => {
    const res = await checkSiteAccess('https://woo.es/', {
      fetchImpl: fakeFetch({
        'https://woo.es': { status: 200, body: '<html></html>' },
        'https://woo.es/wp-json/wc/store/v1/products?per_page=1': { status: 200, body: '[{"id":1}]' },
      }),
    });
    expect(res).toMatchObject({ status: 'accessible', platform: 'woocommerce' });
  });

  it('genérica: robots → índice de sitemaps → ficha con JSON-LD Product → accesible', async () => {
    const res = await checkSiteAccess('www.generica.es', {
      fetchImpl: fakeFetch({
        'https://www.generica.es': { status: 200, body: '<html></html>' },
        'https://www.generica.es/robots.txt': { status: 200, body: 'User-agent: *\nSitemap: https://www.generica.es/sitemap_index.xml' },
        'https://www.generica.es/sitemap_index.xml': {
          status: 200,
          body: '<sitemapindex><sitemap><loc>https://www.generica.es/post-sitemap.xml</loc></sitemap><sitemap><loc>https://www.generica.es/product-sitemap.xml</loc></sitemap></sitemapindex>',
        },
        'https://www.generica.es/product-sitemap.xml': {
          status: 200,
          body: '<urlset><url><loc>https://www.generica.es/blog/hola</loc></url><url><loc>https://www.generica.es/producto/colchon-x</loc></url></urlset>',
        },
        'https://www.generica.es/producto/colchon-x': {
          status: 200,
          body: '<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"BreadcrumbList"},{"@type":"Product","name":"X"}]}</script>',
        },
      }),
    });
    expect(res).toMatchObject({ status: 'accessible', platform: 'generic' });
  });

  it('todo responde 403 con desafío de Cloudflare (caso Flex / Maxcolchón) → no accesible', async () => {
    const res = await checkSiteAccess('flex.es', { fetchImpl: (async () => new Response(CF_403.body, { status: 403, headers: CF_403.headers })) as unknown as typeof fetch });
    expect(res.status).toBe('blocked');
    expect(res.blockedBy).toBe('Cloudflare');
    expect(res.reason).toMatch(/anti-bots: Cloudflare/);
  });

  it('403 sin cabeceras conocidas en todas las peticiones → no accesible', async () => {
    const res = await checkSiteAccess('maxcolchon.com', { fetchImpl: (async () => new Response('Forbidden', { status: 403 })) as unknown as typeof fetch });
    expect(res.status).toBe('blocked');
    expect(res.reason).toMatch(/HTTP 403/);
  });

  it('la web responde pero no hay datos de producto → solo vía Google Shopping', async () => {
    const res = await checkSiteAccess('sinjsonld.com', {
      fetchImpl: fakeFetch({
        'https://sinjsonld.com': { status: 200, body: '<html></html>' },
        'https://sinjsonld.com/sitemap.xml': { status: 200, body: '<urlset><url><loc>https://sinjsonld.com/p/colchon</loc></url></urlset>' },
        'https://sinjsonld.com/p/colchon': { status: 200, body: '<html>sin datos</html>' },
      }),
    });
    expect(res.status).toBe('shopping_only');
  });

  it('nadie responde → no accesible, y respeta el tope de tiempo', async () => {
    const hang = ((_: unknown, init?: RequestInit) =>
      new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('timeout'), { name: 'TimeoutError' }))))) as unknown as typeof fetch;
    const t0 = Date.now();
    const res = await checkSiteAccess('lenta.com', { fetchImpl: hang, budgetMs: 800, requestMs: 400 });
    expect(res.status).toBe('blocked');
    expect(res.reason).toMatch(/no responde/);
    expect(Date.now() - t0).toBeLessThan(2000);
  });
});

describe('piezas de la comprobación', () => {
  it('detecta la protección por cabeceras y por contenido', () => {
    expect(detectBlock(403, new Headers({ 'x-datadome': '1' }))).toBe('DataDome');
    expect(detectBlock(403, new Headers({ server: 'AkamaiGHost' }))).toBe('Akamai');
    expect(detectBlock(404, new Headers({ server: 'cloudflare' }))).toBeNull();
    // Página normal de Cloudflare (carga el script de challenge-platform, pero no es un desafío)
    expect(detectBlock(200, new Headers({ server: 'cloudflare' }), '<title>Colchones</title><script src="/cdn-cgi/challenge-platform/x.js">')).toBeNull();
    expect(detectBlock(200, new Headers(), '<title>Just a moment...</title>')).toBe('Cloudflare');
  });

  it('elige una ficha del sitemap y descarta blog y páginas legales', () => {
    expect(pickProductUrl(['https://a.es/blog/products/x', 'https://a.es/', 'https://a.es/products/colchon'])).toBe('https://a.es/products/colchon');
    expect(pickProductUrl(['https://a.es/contacto'])).toBeNull();
  });

  it('encuentra Product en JSON-LD, también en arrays y @graph', () => {
    expect(hasProductJsonLd('<script type="application/ld+json">[{"@type":"Organization"},{"@type":["Product"]}]</script>')).toBe(true);
    expect(hasProductJsonLd('<script type="application/ld+json">{"@type":"WebPage"}</script>')).toBe(false);
    expect(hasProductJsonLd('<script type="application/ld+json">{roto</script>')).toBe(false);
  });
});
