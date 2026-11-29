import { suggestCompetitors } from '@/lib/competitors';

/** Lista de competidores sugeridos con casillas. Se carga en streaming (Suspense) porque consulta DataForSEO. */
export async function Suggestions({
  url,
  country,
  max,
  selected,
  t,
}: {
  url: string;
  country: string;
  max: number;
  /** Dominios marcados (al volver con un error). Sin valor, se marcan los primeros hasta el límite del plan. */
  selected: string[] | null;
  t: { suggested: string; suggestedHint: string; none: string; shared: (n: number) => string };
}) {
  const list = await suggestCompetitors(url, country, 10);
  if (!list.length) return <p className="text-xs text-ink-3">{t.none}</p>;
  const checked = new Set(selected ?? list.slice(0, Math.min(3, max)).map((c) => c.domain));
  return (
    <div>
      <div className="text-xs font-medium text-ink-2">{t.suggested}</div>
      <p className="mb-2 text-xs text-ink-3">{t.suggestedHint}</p>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {list.map((c) => (
          <label key={c.domain} className="flex cursor-pointer items-center gap-2 rounded-md border border-line px-3 py-2 text-sm hover:bg-hover has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
            <input type="checkbox" name="sug" value={`${c.domain}|${c.name}`} defaultChecked={checked.has(c.domain)} className="accent-[var(--color-accent)]" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{c.name}</span>
              <span className="block truncate text-xs text-ink-3">
                {c.domain} · {t.shared(c.intersections)}
              </span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
