'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { checkCompetitorsAccess, problems } from '@/lib/access';
import { getSession } from '@/lib/auth';
import { bareDomain } from '@/lib/competitor-ranking';
import { createProjectFor } from '@/lib/projects-admin';
import { projectPath } from '@/lib/project';

const field = (form: FormData, name: string) => String(form.get(name) ?? '').trim();

export async function startProject(form: FormData) {
  const session = await getSession();
  if (!session) redirect('/login?next=/empezar');
  // Sugeridos marcados ("dominio|nombre") y los añadidos a mano
  const suggested = form
    .getAll('sug')
    .map(String)
    .map((v) => {
      const [domain, name] = v.split('|');
      return { name: name ?? '', url: domain ?? '' };
    });
  const manual = Array.from({ length: 15 }, (_, i) => ({ name: field(form, `c${i}_name`), url: field(form, `c${i}_url`) })).filter((c) => c.url);
  const competitors = [...suggested, ...manual];

  // F2.1/F2.2: si alguna web no se puede capturar, se vuelve al paso 2 con el aviso. Las ya avisadas
  // (acc_ok) no se vuelven a frenar: el usuario ha decidido seguirlas igualmente.
  const accepted = new Set(form.getAll('acc_ok').map(String));
  const pending = competitors.filter((c) => !accepted.has(bareDomain(c.url)));
  const warn = pending.length ? problems(await checkCompetitorsAccess(pending.map((c) => c.url))) : [];
  if (warn.length) {
    const keep = new URLSearchParams({ paso: '2' });
    for (const [k, v] of form.entries()) if (typeof v === 'string' && !k.startsWith('$') && k !== 'paso' && k !== 'acc' && k !== 'error') keep.append(k, v);
    for (const [d] of warn) keep.append('acc', d);
    redirect(`/empezar?${keep}`);
  }

  const res =
    competitors.length === 0
      ? { error: 'Elige o añade al menos un competidor.' }
      : await createProjectFor(session, {
          name: field(form, 'name'),
          url: field(form, 'url'),
          country: field(form, 'country'),
          vertical: field(form, 'vertical'),
          competitors,
        });
  if ('error' in res) {
    const keep = new URLSearchParams({ paso: '2' });
    for (const [k, v] of form.entries()) if (typeof v === 'string' && !k.startsWith('$') && k !== 'paso') keep.append(k, v);
    keep.set('error', res.error);
    redirect(`/empezar?${keep}`);
  }
  revalidatePath('/', 'layout');
  redirect(`${projectPath(res.slug)}?bienvenida=1`);
}
