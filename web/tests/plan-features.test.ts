// Tests de las reglas de los planes (F1.3). Se lanzan con `npm test` (node --test, sin dependencias).
// Los planes reproducen la tabla `plans` de supabase/migrations/20261128090000_accounts_billing.sql.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canAddCompetitor, canAddProject, checkModule, featureForPath, hasFeature, lockedPaths, upgradePlanFor, type PlanRules } from '../lib/plan-features.ts';

const PLANS: PlanRules[] = [
  { id: 'trial', name: 'Prueba', max_projects: 1, max_competitors: 3, features: ['catalog', 'promos', 'reviews', 'ads', 'seo'], monthly_eur: null, public: false, sort: 0 },
  { id: 'basic', name: 'Esencial', max_projects: 1, max_competitors: 3, features: ['catalog', 'promos'], monthly_eur: 9, public: true, sort: 1 },
  { id: 'plus', name: 'Crecimiento', max_projects: 2, max_competitors: 6, features: ['catalog', 'promos', 'reviews', 'ads'], monthly_eur: 49, public: true, sort: 2 },
  { id: 'pro', name: 'Pro', max_projects: 5, max_competitors: 15, features: ['catalog', 'promos', 'reviews', 'ads', 'seo', 'alerts'], monthly_eur: 99, public: true, sort: 3 },
  { id: 'internal', name: 'Interno', max_projects: 100, max_competitors: 100, features: ['catalog', 'promos', 'reviews', 'ads', 'seo', 'alerts'], monthly_eur: null, public: false, sort: 9 },
];
const plan = (id: string) => PLANS.find((p) => p.id === id)!;

describe('límites de proyectos y competidores', () => {
  it('Esencial no puede crear un 2.º proyecto', () => {
    assert.equal(canAddProject(plan('basic'), 0), true);
    assert.equal(canAddProject(plan('basic'), 1), false);
  });
  it('Esencial no puede activar un 4.º competidor', () => {
    assert.equal(canAddCompetitor(plan('basic'), 2), true);
    assert.equal(canAddCompetitor(plan('basic'), 3), false);
  });
  it('Crecimiento permite 2 proyectos y 6 competidores', () => {
    assert.equal(canAddProject(plan('plus'), 1), true);
    assert.equal(canAddProject(plan('plus'), 2), false);
    assert.equal(canAddCompetitor(plan('plus'), 5), true);
    assert.equal(canAddCompetitor(plan('plus'), 6), false);
  });
  it('el admin no tiene límites', () => {
    assert.equal(canAddProject(plan('basic'), 7, { isAdmin: true }), true);
    assert.equal(canAddCompetitor(plan('basic'), 30, { isAdmin: true }), true);
  });
});

describe('módulos según el plan', () => {
  it('Esencial no ve reseñas, publicidad ni tráfico', () => {
    for (const m of ['/resenas', '/publicidad', '/trafico'] as const) assert.equal(checkModule(m, plan('basic'), PLANS).allowed, false, m);
    assert.deepEqual(lockedPaths(plan('basic')), ['/resenas', '/publicidad', '/trafico']);
  });
  it('Crecimiento ve reseñas y publicidad, pero no tráfico', () => {
    assert.equal(checkModule('/resenas', plan('plus'), PLANS).allowed, true);
    assert.equal(checkModule('/publicidad', plan('plus'), PLANS).allowed, true);
    assert.equal(checkModule('/trafico', plan('plus'), PLANS).allowed, false);
  });
  it('la prueba, Pro e Interno lo ven todo', () => {
    for (const id of ['trial', 'pro', 'internal']) assert.deepEqual(lockedPaths(plan(id)), [], id);
  });
  it('el admin lo ve todo, aunque el proyecto no tenga plan', () => {
    assert.equal(checkModule('/trafico', null, PLANS, { isAdmin: true }).allowed, true);
    assert.equal(hasFeature(plan('basic'), 'ads', { isAdmin: true }), true);
  });
  it('sin plan no se ve nada de pago', () => {
    assert.equal(hasFeature(null, 'reviews'), false);
  });
  it('las rutas libres no exigen feature', () => {
    assert.equal(featureForPath('/promociones'), null);
    assert.equal(featureForPath('/resenas'), 'reviews');
  });
});

describe('plan al que mejorar', () => {
  it('desde Esencial, reseñas y anuncios llevan a Crecimiento y tráfico a Pro', () => {
    assert.equal(checkModule('/resenas', plan('basic'), PLANS).upgrade?.id, 'plus');
    assert.equal(checkModule('/publicidad', plan('basic'), PLANS).upgrade?.id, 'plus');
    assert.equal(checkModule('/trafico', plan('basic'), PLANS).upgrade?.id, 'pro');
  });
  it('desde Crecimiento, tráfico lleva a Pro', () => {
    assert.equal(upgradePlanFor(PLANS, 'seo', plan('plus'))?.id, 'pro');
  });
  it('si el módulo está permitido no hay mejora', () => {
    assert.equal(checkModule('/resenas', plan('plus'), PLANS).upgrade, null);
  });
  it('nunca propone planes no públicos', () => {
    assert.equal(upgradePlanFor(PLANS, 'alerts', plan('pro')), null);
  });
});
