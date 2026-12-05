import Link from 'next/link';
import { FEATURE_LABELS } from '@/components/plan-cards';
import { Card, PageHeader, primaryButtonClass } from '@/components/ui';
import type { ModuleAccess } from '@/lib/plan-features';

/**
 * Página de un módulo que el plan no incluye. No muestra datos: la página no llega a consultarlos.
 * F1.4 la sustituirá por una vista previa difuminada con un dato real.
 */
export function ModuleLocked({ title, access }: { title: string; access: ModuleAccess }) {
  const label = FEATURE_LABELS[access.feature]?.es ?? access.feature;
  const { plan, upgrade } = access;
  return (
    <div>
      <PageHeader title={title} />
      <Card>
        <div className="flex flex-col items-start gap-3 py-4">
          <span className="rounded-sm bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent">🔒 No incluido en tu plan</span>
          <p className="max-w-xl text-sm text-ink-2">
            {label} no está incluido en el plan {plan?.name ?? 'actual'}.
            {upgrade && ` Lo tienes a partir del plan ${upgrade.name}${upgrade.monthly_eur ? ` (${upgrade.monthly_eur} €/mes)` : ''}.`}
          </p>
          <Link href="/cuenta" className={primaryButtonClass}>
            {upgrade ? `Mejorar a ${upgrade.name}` : 'Ver planes'}
          </Link>
        </div>
      </Card>
    </div>
  );
}
