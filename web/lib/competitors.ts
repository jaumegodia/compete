import 'server-only';
import { rankCompetitors, bareDomain, type CompetitorCandidate, type SuggestedCompetitor } from './competitor-ranking';
import { db } from './db';
import { marketByCode } from './markets';

const TTL_DAYS = 30;

export const suggestionsEnabled = () => Boolean(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD);

/** Candidatos de DataForSEO Labs para un dominio en un país (~0,016 $ por consulta). */
async function fetchCandidates(domain: string, country: string): Promise<CompetitorCandidate[]> {
  const m = marketByCode(country);
  const auth = Buffer.from(`${process.env.DATAFORSEO_LOGIN}:${process.env.DATAFORSEO_PASSWORD}`).toString('base64');
  const res = await fetch('https://api.dataforseo.com/v3/dataforseo_labs/google/competitors_domain/live', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Basic ${auth}` },
    body: JSON.stringify([{ target: domain, location_code: m.location, language_code: m.lang, limit: 100, exclude_top_domains: true, item_types: ['organic'] }]),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`DataForSEO respondió ${res.status}`);
  const json = await res.json();
  const task = json.tasks?.[0];
  // 40501/40102: sin datos para ese dominio (web nueva o muy pequeña)
  if (task?.status_code !== 20000) return [];
  return (task.result?.[0]?.items ?? []).map(
    (it: { domain: string; intersections?: number; metrics?: { organic?: { etv?: number } }; full_domain_metrics?: { organic?: { count?: number } } }) => ({
      domain: it.domain,
      intersections: it.intersections ?? 0,
      totalKeywords: it.full_domain_metrics?.organic?.count ?? 0,
      sharedTraffic: it.metrics?.organic?.etv ?? 0,
    }),
  );
}

/**
 * Competidores sugeridos para una web en un mercado. Usa la caché de 30 días (competitor_suggestions)
 * y, si no hay, consulta DataForSEO. Si algo falla devuelve [] (el alta sigue funcionando a mano).
 */
export async function suggestCompetitors(url: string, country: string, limit = 10): Promise<SuggestedCompetitor[]> {
  if (!suggestionsEnabled()) return [];
  const domain = bareDomain(url);
  if (!domain.includes('.')) return [];
  try {
    const cached = await db().from('competitor_suggestions').select('items, fetched_at').eq('domain', domain).eq('country', country).maybeSingle();
    let items = cached.data && Date.now() - new Date(cached.data.fetched_at).getTime() < TTL_DAYS * 864e5 ? (cached.data.items as CompetitorCandidate[]) : null;
    if (!items) {
      items = await fetchCandidates(domain, country);
      await db().from('competitor_suggestions').upsert({ domain, country, items, fetched_at: new Date().toISOString() });
    }
    return rankCompetitors(items, domain, limit);
  } catch (e) {
    console.warn(`Sugerencia de competidores para ${domain}: ${(e as Error).message}`);
    return [];
  }
}
