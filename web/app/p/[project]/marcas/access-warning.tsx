import { checkCompetitorsAccess } from '@/lib/access';
import { suggestCompetitors } from '@/lib/competitors';
import { ACCESS_LABEL } from '@/lib/site-access';
import { addBrand } from './actions';

/**
 * Aviso al añadir un competidor cuya web no se puede capturar (F2.1/F2.2): por qué, alternativas accesibles
 * de los competidores sugeridos (orden de competitor-ranking) y la opción de añadirla igualmente.
 */
export async function AccessWarning({
  project,
  domain,
  name,
  url,
  ownUrl,
  country,
  exclude,
}: {
  project: string;
  domain: string;
  name: string;
  url: string;
  ownUrl: string | null;
  country: string;
  /** Dominios que ya están en el proyecto. */
  exclude: string[];
}) {
  const res = (await checkCompetitorsAccess([domain])).get(domain);
  const skip = new Set([...exclude, domain]);
  const candidates = ownUrl ? (await suggestCompetitors(ownUrl, country, 10)).filter((c) => !skip.has(c.domain)) : [];
  const access = await checkCompetitorsAccess(candidates.map((c) => c.domain));
  const alternatives = candidates.filter((c) => (access.get(c.domain)?.status ?? 'accessible') === 'accessible').slice(0, 4);
  const field = (n: string, v: string) => <input type="hidden" name={n} value={v} />;

  return (
    <div className="mb-4 rounded-md border border-line bg-warn-soft px-4 py-3 text-sm text-warn">
      <div className="font-semibold">
        {name} ({domain}): {res ? ACCESS_LABEL[res.status].es : 'no se ha podido comprobar'}
      </div>
      {res && <p className="mt-0.5">{res.reason}</p>}
      <p className="mt-1 text-xs">
        Sin captura directa no podemos leer su catálogo cada día. Te recomendamos seguir otro competidor; si la añades igualmente,
        intentaremos seguir sus precios vía Google Shopping.
      </p>
      {alternatives.length > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 text-xs font-medium text-ink-2">Competidores accesibles que posicionan en tus mismas búsquedas</div>
          <div className="flex flex-wrap gap-2">
            {alternatives.map((c) => (
              <form key={c.domain} action={addBrand}>
                {field('project', project)}
                {field('name', c.name)}
                {field('url', c.domain)}
                {field('acc_ok', '1')}
                <button className="inline-flex items-center gap-1.5 rounded-full border border-good-line bg-surface px-2.5 py-1 text-xs text-ink hover:border-accent">
                  {c.name} <span className="text-ink-3">{c.domain}</span> +
                </button>
              </form>
            ))}
          </div>
        </div>
      )}
      <form action={addBrand} className="mt-3">
        {field('project', project)}
        {field('name', name)}
        {field('url', url)}
        {field('acc_ok', '1')}
        <button className="text-xs font-medium text-warn underline hover:no-underline">Añadir {name} igualmente</button>
      </form>
    </div>
  );
}
