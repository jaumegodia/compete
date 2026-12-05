import Link from 'next/link';
import { Suspense } from 'react';
import { Notice, fieldClass, submitClass } from '@/components/auth-shell';
import { LogoMark } from '@/components/logo';
import { requireSession } from '@/lib/auth';
import { checkCompetitorsAccess } from '@/lib/access';
import { suggestionsEnabled } from '@/lib/competitors';
import { ACCESS_LABEL, type SiteAccessResult } from '@/lib/site-access';
import { getLocale } from '@/lib/i18n';
import { COUNTRIES, VERTICALS, marketByCode } from '@/lib/markets';
import { getOwnProjects, projectPath } from '@/lib/project';
import { normalizeUrl } from '@/lib/projects-admin';
import { startProject } from './actions';
import { Suggestions } from './suggestions';

export const dynamic = 'force-dynamic';

const T = {
  es: {
    title: 'Configura tu primer proyecto',
    subtitle: 'Tu marca y los competidores con los que quieres compararte. En unos minutos empezamos a capturar sus webs.',
    step: (n: number) => `Paso ${n} de 2`,
    brand: 'Tu marca',
    web: 'Tu web',
    country: 'Mercado',
    vertical: 'Sector',
    next: 'Continuar',
    change: 'Cambiar',
    competitors: 'Competidores',
    competitorsHint: (n: number) => `Hasta ${n} con tu plan. Podrás añadir, pausar o cambiar competidores cuando quieras.`,
    suggested: 'Sugeridos para tu web',
    suggestedHint: 'Tiendas que aparecen en Google en las mismas búsquedas que tú en este mercado.',
    shared: (n: number) => `${n.toLocaleString('es-ES')} búsquedas en común`,
    none: 'No hemos encontrado competidores con suficientes búsquedas en común: añádelos a mano.',
    loading: 'Buscando tus competidores en Google…',
    manual: 'Añade otros a mano',
    cName: 'Nombre',
    cUrl: 'Web del competidor',
    submit: 'Crear proyecto y empezar a capturar',
    back: 'Volver a mis proyectos',
    after: 'La primera captura tarda de unos minutos a una hora según el tamaño de cada catálogo. Los cambios de precio y promociones se registran a partir del segundo día.',
    accTitle: 'Algunas webs no se pueden capturar directamente',
    accHint: 'Te recomendamos cambiarlas por competidores marcados como «Accesible» en los sugeridos. Si quieres seguirlas igualmente, vuelve a pulsar el botón: intentaremos seguir sus precios vía Google Shopping.',
  },
  en: {
    title: 'Set up your first project',
    subtitle: 'Your brand and the competitors you want to compare against. We start capturing their sites within minutes.',
    step: (n: number) => `Step ${n} of 2`,
    brand: 'Your brand',
    web: 'Your website',
    country: 'Market',
    vertical: 'Industry',
    next: 'Continue',
    change: 'Change',
    competitors: 'Competitors',
    competitorsHint: (n: number) => `Up to ${n} on your plan. You can add, pause or change competitors at any time.`,
    suggested: 'Suggested for your site',
    suggestedHint: 'Stores that show up on Google for the same searches as you in this market.',
    shared: (n: number) => `${n.toLocaleString('en-GB')} shared searches`,
    none: 'We could not find competitors with enough shared searches: add them manually.',
    loading: 'Looking for your competitors on Google…',
    manual: 'Add others manually',
    cName: 'Name',
    cUrl: 'Competitor website',
    submit: 'Create project and start capturing',
    back: 'Back to my projects',
    after: 'The first capture takes from a few minutes to an hour depending on catalogue size. Price and promotion changes are tracked from day two.',
    accTitle: 'Some sites cannot be captured directly',
    accHint: 'We recommend replacing them with suggested competitors marked «Accessible». To track them anyway, press the button again: we will try to follow their prices via Google Shopping.',
  },
};

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

export default async function Empezar({ searchParams }: { searchParams: Promise<SP> }) {
  const [session, sp, locale, own] = await Promise.all([requireSession('/empezar'), searchParams, getLocale(), getOwnProjects()]);
  const t = T[locale];
  const max = session.isAdmin ? 10 : session.workspace.plan.max_competitors;
  const name = one(sp.name) ?? '';
  const url = one(sp.url) ?? '';
  const country = one(sp.country) ?? (locale === 'en' ? 'GB' : 'ES');
  const vertical = one(sp.vertical) ?? '';
  let error = one(sp.error);

  // Paso 2 solo con una web válida
  let step = one(sp.paso) === '2' ? 2 : 1;
  if (step === 2) {
    try {
      if (!name.trim()) throw new Error(locale === 'en' ? 'Enter your brand name.' : 'Indica el nombre de tu marca.');
      normalizeUrl(url);
    } catch (e) {
      step = 1;
      error = (e as Error).message;
    }
  }
  const back = new URLSearchParams({ name, url, country, vertical });
  // Webs con aviso de accesibilidad (vuelta desde startProject): se explican y, si se reenvía, se aceptan
  const warned = step === 2 ? many(sp.acc) : [];
  const access = warned.length ? await checkCompetitorsAccess(warned) : new Map<string, SiteAccessResult | null>();
  const accepted = [...new Set([...many(sp.acc_ok), ...warned])];
  const restoring = Boolean(one(sp.error)) || warned.length > 0;

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <span className="inline-flex items-center gap-2.5">
          <LogoMark size={28} />
          <span className="text-lg font-semibold tracking-[-0.03em]">compete</span>
        </span>
        {own.length > 0 && (
          <Link href={projectPath(own[0].slug)} className="text-sm text-accent hover:underline">
            {t.back}
          </Link>
        )}
      </div>
      <div className="text-xs font-medium uppercase tracking-[0.06em] text-ink-3">{t.step(step)}</div>
      <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em]">{t.title}</h1>
      <p className="mb-6 mt-1 text-sm text-ink-2">{t.subtitle}</p>
      <Notice error={error} />

      {step === 1 ? (
        <form action="/empezar" method="get" className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6 shadow-card">
          <input type="hidden" name="paso" value="2" />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
              {t.brand}
              <input name="name" required defaultValue={name} className={fieldClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
              {t.web}
              <input name="url" required placeholder="www.tumarca.com" defaultValue={url} className={fieldClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
              {t.country}
              <select name="country" defaultValue={country} className={fieldClass}>
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c[locale]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
              {t.vertical}
              <select name="vertical" defaultValue={vertical} className={fieldClass}>
                <option value="">—</option>
                {VERTICALS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v[locale]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button className={submitClass}>{t.next}</button>
        </form>
      ) : (
        <form action={startProject} className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6 shadow-card">
          {Object.entries({ name, url, country, vertical }).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          {accepted.map((d) => (
            <input key={d} type="hidden" name="acc_ok" value={d} />
          ))}
          {warned.length > 0 && (
            <div className="rounded-md border border-line bg-warn-soft px-3 py-2.5 text-sm text-warn">
              <div className="font-semibold">{t.accTitle}</div>
              <ul className="my-1.5 list-disc pl-5">
                {warned.map((d) => {
                  const r = access.get(d);
                  return (
                    <li key={d}>
                      <strong>{d}</strong>
                      {r ? `: ${ACCESS_LABEL[r.status][locale]}. ${r.reason}` : ''}
                    </li>
                  );
                })}
              </ul>
              <p className="text-xs">{t.accHint}</p>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 rounded-md bg-sunken px-3 py-2 text-sm">
            <span className="min-w-0 truncate">
              <strong>{name}</strong> · {url} · {marketByCode(country)[locale]}
            </span>
            <Link href={`/empezar?${back}`} className="shrink-0 text-accent hover:underline">
              {t.change}
            </Link>
          </div>

          <div>
            <div className="text-sm font-semibold">{t.competitors}</div>
            <p className="mb-3 text-xs text-ink-3">{t.competitorsHint(max)}</p>
            {suggestionsEnabled() && (
              <div className="mb-4">
                <Suspense fallback={<p className="animate-pulse text-sm text-ink-3">{t.loading}</p>}>
                  <Suggestions
                    url={url}
                    country={country}
                    max={max}
                    selected={restoring ? many(sp.sug).map((v) => v.split('|')[0]) : null}
                    locale={locale}
                    t={t}
                  />
                </Suspense>
              </div>
            )}
            <div className="mb-2 text-xs font-medium text-ink-2">{t.manual}</div>
            <div className="flex flex-col gap-2">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="grid grid-cols-[1fr_1.6fr] gap-2">
                  <input name={`c${i}_name`} placeholder={t.cName} defaultValue={one(sp[`c${i}_name`])} className={fieldClass} aria-label={`${t.cName} ${i + 1}`} />
                  <input name={`c${i}_url`} placeholder={t.cUrl} defaultValue={one(sp[`c${i}_url`])} className={fieldClass} aria-label={`${t.cUrl} ${i + 1}`} />
                </div>
              ))}
            </div>
          </div>

          <button className={submitClass}>{t.submit}</button>
          <p className="text-xs text-ink-3">{t.after}</p>
        </form>
      )}
    </main>
  );
}
