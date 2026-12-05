/**
 * Reglas de los planes: qué módulos incluye cada uno y cuántos proyectos y competidores permite.
 * Sin dependencias (ni Next ni Supabase) para poder usarlo en servidor y cliente, y probarlo con
 * `npm test`. Las páginas lo usan a través de `moduleAccess` (lib/project.ts).
 */

/** Features de `plans.features`. Las de catálogo y promociones van en todos los planes. */
export type Feature = 'catalog' | 'promos' | 'reviews' | 'ads' | 'seo' | 'alerts';

/** Módulos del panel que dependen de una feature del plan (ruta dentro del proyecto → feature). */
export const MODULE_FEATURES = {
  '/resenas': 'reviews',
  '/publicidad': 'ads',
  '/trafico': 'seo',
} as const satisfies Record<string, Feature>;

export type GatedModule = keyof typeof MODULE_FEATURES;

/** Lo mínimo de un plan que hace falta para decidir (encaja con `Plan` de lib/auth.ts). */
export interface PlanRules {
  id: string;
  name: string;
  max_projects: number;
  max_competitors: number;
  features: string[];
  monthly_eur?: number | null;
  public?: boolean;
  sort?: number;
}

/** ¿Incluye el plan esta feature? El admin lo ve todo. */
export function hasFeature(plan: Pick<PlanRules, 'features'> | null | undefined, feature: Feature, opts: { isAdmin?: boolean } = {}): boolean {
  if (opts.isAdmin) return true;
  return !!plan && plan.features.includes(feature);
}

/** Feature que exige una ruta del proyecto ('/resenas' → 'reviews'), o null si es libre. */
export function featureForPath(href: string): Feature | null {
  return (MODULE_FEATURES as Record<string, Feature>)[href] ?? null;
}

/**
 * Plan público más barato que incluye la feature y es superior al actual (para el botón de mejorar
 * plan y, en F1.4, el enlace al checkout). null si ninguno la incluye.
 */
export function upgradePlanFor<P extends PlanRules>(plans: P[], feature: Feature, current?: Pick<PlanRules, 'sort'> | null): P | null {
  const candidates = plans
    .filter((p) => p.public !== false && p.features.includes(feature) && (p.sort ?? 0) > (current?.sort ?? -1))
    .sort((a, b) => (a.monthly_eur ?? Infinity) - (b.monthly_eur ?? Infinity) || (a.sort ?? 0) - (b.sort ?? 0));
  return candidates[0] ?? null;
}

export interface ModuleAccess {
  feature: Feature;
  allowed: boolean;
  /** Plan del workspace (null si el admin mira un proyecto ajeno). */
  plan: PlanRules | null;
  /** Plan al que mejorar para ver el módulo (solo si no está permitido). */
  upgrade: PlanRules | null;
}

/** Decide si se ve un módulo del panel. Base de las páginas bloqueadas (F1.3) y de su vista previa (F1.4). */
export function checkModule<P extends PlanRules>(module: GatedModule, plan: P | null, plans: P[], opts: { isAdmin?: boolean } = {}): ModuleAccess {
  const feature = MODULE_FEATURES[module];
  const allowed = hasFeature(plan, feature, opts);
  return { feature, allowed, plan, upgrade: allowed ? null : upgradePlanFor(plans, feature, plan) };
}

/** ¿Puede crear otro proyecto con `current` proyectos ya creados? */
export function canAddProject(plan: Pick<PlanRules, 'max_projects'>, current: number, opts: { isAdmin?: boolean } = {}): boolean {
  return !!opts.isAdmin || current < plan.max_projects;
}

/** ¿Puede activar otro competidor con `active` competidores sin pausar en el proyecto? */
export function canAddCompetitor(plan: Pick<PlanRules, 'max_competitors'>, active: number, opts: { isAdmin?: boolean } = {}): boolean {
  return !!opts.isAdmin || active < plan.max_competitors;
}

/** Rutas del proyecto que el plan no incluye (para marcarlas con un candado en el menú). */
export function lockedPaths(plan: Pick<PlanRules, 'features'> | null, opts: { isAdmin?: boolean } = {}): string[] {
  return (Object.keys(MODULE_FEATURES) as GatedModule[]).filter((m) => !hasFeature(plan, MODULE_FEATURES[m], opts));
}
