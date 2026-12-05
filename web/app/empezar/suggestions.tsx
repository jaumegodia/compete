import { checkCompetitorsAccess } from '@/lib/access';
import { suggestCompetitors } from '@/lib/competitors';
import { ACCESS_LABEL, type SiteAccessStatus } from '@/lib/site-access';

/** Etiqueta de accesibilidad de una web (F2.1). */
export function AccessBadge({ status, locale }: { status: SiteAccessStatus; locale: 'es' | 'en' }) {
  const tone = status === 'accessible' ? 'border-good-line bg-good-soft text-good' : status === 'blocked' ? 'border-bad-line bg-bad-soft text-bad' : 'border-line bg-warn-soft text-warn';
  return <span className={`inline-block whitespace-nowrap rounded-full border px-1.5 py-px text-[10px] font-medium ${tone}`}>{ACCESS_LABEL[status][locale]}</span>;
}

/**
 * Lista de competidores sugeridos con casillas. Se carga en streaming (Suspense) porque consulta DataForSEO
 * y comprueba si cada web se puede capturar (hasta ~12 s la primera vez; luego, caché).
 * Se marcan de entrada los primeros accesibles; los que no lo son llevan aviso y no se marcan.
 */
export async function Suggestions({
  url,
  country,
  max,
  selected,
  locale,
  t,
}: {
  url: string;
  country: string;
  max: number;
  /** Dominios marcados (al volver con un error). Sin valor, se marcan los primeros accesibles hasta el límite del plan. */
  selected: string[] | null;
  locale: 'es' | 'en';
  t: { suggested: string; suggestedHint: string; none: string; shared: (n: number) => string };
}) {
  const list = await suggestCompetitors(url, country, 10);
  if (!list.length) return <p className="text-xs text-ink-3">{t.none}</p>;
  const access = await checkCompetitorsAccess(list.map((c) => c.domain));
  // null: ya la capturamos (por web o por Google Shopping), cuenta como accesible
  const ok = (d: string) => (access.get(d)?.status ?? 'accessible') === 'accessible';
  const checked = new Set(selected ?? list.filter((c) => ok(c.domain)).slice(0, Math.min(3, max)).map((c) => c.domain));
  return (
    <div>
      <div className="text-xs font-medium text-ink-2">{t.suggested}</div>
      <p className="mb-2 text-xs text-ink-3">{t.suggestedHint}</p>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {list.map((c) => {
          const res = access.get(c.domain);
          return (
            <label key={c.domain} className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-sm hover:bg-hover has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
              <input type="checkbox" name="sug" value={`${c.domain}|${c.name}`} defaultChecked={checked.has(c.domain)} className="accent-[var(--color-accent)]" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate font-medium">{c.name}</span>
                  {res && <AccessBadge status={res.status} locale={locale} />}
                </span>
                <span className="block truncate text-xs text-ink-3" title={res && res.status !== 'accessible' ? res.reason : undefined}>
                  {c.domain} · {t.shared(c.intersections)}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
