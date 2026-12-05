/**
 * Prueba de accesibilidad de una o varias webs, la misma que hace el panel al añadir un competidor (F2.1).
 *   npm run check-access -- flex.es maxcolchon.com https://comounamarmota.com
 * Sin base de datos ni APIs de pago. Sale con código 0 aunque alguna web esté bloqueada (es un diagnóstico).
 */
import { ACCESS_LABEL, checkSiteAccess } from '../../web/lib/site-access.js';

const urls = process.argv.slice(2).flatMap((a) => a.split(/[\s,]+/)).filter(Boolean);
if (!urls.length) {
  console.error('Uso: npm run check-access -- <web> [<web>…]');
  process.exit(1);
}

const results = await Promise.all(urls.map((u) => checkSiteAccess(u, { userAgent: process.env.SCRAPER_USER_AGENT })));
for (const r of results) {
  console.log(`\n${r.url} → ${ACCESS_LABEL[r.status].es} (${(r.ms / 1000).toFixed(1)} s)`);
  console.log(`  ${r.reason}`);
  for (const p of r.probes) console.log(`  · ${p.status ?? '—'} ${p.url}${p.blockedBy ? ` [${p.blockedBy}]` : ''}${p.error ? ` (${p.error})` : ''} ${p.ms} ms`);
}
const slow = results.filter((r) => r.ms > 15000);
if (slow.length) console.log(`\n::warning::Más de 15 s: ${slow.map((r) => r.url).join(', ')}`);
