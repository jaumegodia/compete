/**
 * Filtra y ordena los «competidores» que devuelve DataForSEO Labs (competitors_domain): dominios que posicionan
 * en las mismas búsquedas. Mezcla competidores de verdad con medios y generalistas (periódicos, Amazon, El
 * Corte Inglés…). Se distinguen por la parte de sus keywords que coincide con las tuyas: un competidor
 * especializado comparte >1 % de sus keywords; un medio o un generalista, <0,3 %.
 * Sin dependencias: se usa en el panel y en los tests.
 */

export interface CompetitorCandidate {
  domain: string;
  /** Keywords en las que ambos posicionan. */
  intersections: number;
  /** Keywords orgánicas totales del competidor. */
  totalKeywords: number;
  /** Tráfico orgánico estimado en las keywords comunes. */
  sharedTraffic: number;
}

export interface SuggestedCompetitor {
  domain: string;
  name: string;
  intersections: number;
  /** Parte de las keywords del competidor que coincide con las tuyas (0-1). */
  overlap: number;
}

/** Marketplaces, redes, buscadores y comparadores: nunca son el competidor que se quiere seguir. */
const NEVER = [
  /(^|\.)amazon\./, /(^|\.)ebay\./, /aliexpress\./, /(^|\.)temu\./, /(^|\.)shein\./, /wikipedia\./, /youtube\./, /facebook\./,
  /instagram\./, /pinterest\./, /tiktok\./, /reddit\./, /(^|\.)x\.com$/, /twitter\./, /linkedin\./, /google\./, /idealo\./,
  /milanuncios\./, /wallapop\./, /trustpilot\./, /tripadvisor\./, /(^|\.)apple\.com$/, /quora\./, /medium\.com$/,
];

export const MIN_OVERLAP = 0.01;

export const bareDomain = (urlOrDomain: string) =>
  urlOrDomain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '');

/** "maxcolchon.com" → "Maxcolchon"; "emma-colchon.es" → "Emma Colchon". */
export function nameFromDomain(domain: string): string {
  const label = bareDomain(domain).split('.')[0] ?? domain;
  return label
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function rankCompetitors(items: CompetitorCandidate[], ownDomain: string, limit = 10): SuggestedCompetitor[] {
  const own = bareDomain(ownDomain);
  const ownLabel = own.split('.')[0];
  return items
    .map((it) => ({ ...it, domain: bareDomain(it.domain) }))
    .filter((it) => it.domain !== own && it.domain.split('.')[0] !== ownLabel) // otras extensiones de la misma marca
    .filter((it) => !NEVER.some((re) => re.test(it.domain)))
    .map((it) => ({ ...it, overlap: it.totalKeywords > 0 ? it.intersections / it.totalKeywords : 0 }))
    .filter((it) => it.overlap >= MIN_OVERLAP && it.intersections >= 5)
    .sort((a, b) => b.intersections - a.intersections || b.sharedTraffic - a.sharedTraffic)
    .slice(0, limit)
    .map((it) => ({ domain: it.domain, name: nameFromDomain(it.domain), intersections: it.intersections, overlap: Math.round(it.overlap * 1000) / 1000 }));
}
