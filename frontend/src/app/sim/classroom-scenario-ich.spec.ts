// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  conditionMet,
  NITROGEN_CYCLE_SCENARIO,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioFacts,
  type ScenarioStartTank,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import { MAX_TOTAL_FISH } from './constants';
import { ICH_AGGRAVATED_AT } from './disease';
import type { MutableWaterState } from './water';
import { cloneWorld } from './world';
import type { Entity, Mutable } from './world-types';

/**
 * Conditions « traitement en cours » et « malades au plus » (#1133) et porteurs des points
 * blancs au bac de départ.
 */

/** `NITROGEN_CYCLE_SCENARIO` réduit à une consigne `condition`, bac de départ modifié par `start`. */
function single(
  condition: ScenarioCondition,
  start: Partial<ScenarioStartTank> = {},
): ClassroomScenario {
  return {
    ...NITROGEN_CYCLE_SCENARIO,
    start: {
      ...NITROGEN_CYCLE_SCENARIO.start,
      population: [{ species: 'guppy', count: 3 }],
      ...start,
    },
    steps: [{ ...NITROGEN_CYCLE_SCENARIO.steps[0], condition }],
  };
}

describe('porteurs des points blancs au départ (#1133)', () => {
  it('les premiers poissons qui peuvent les attraper, en incubation ; absents : aucun', () => {
    const healthy = scenarioStartWorld(single({ kind: 'fed' }));
    expect(scenarioFacts(healthy).ichInfected).toBe(0);
    const sick = scenarioStartWorld(single({ kind: 'fed' }, { ichInfected: 2 }));
    expect(sick.entities.map((animal) => animal.ich)).toEqual([0, 0, undefined]);
    expect(scenarioFacts(sick)).toMatchObject({ ichInfected: 2, ichVisible: 0 });
  });

  it('ignore les animaux qui ne les attrapent pas ; plus de porteurs que de poissons : tous', () => {
    const world = scenarioStartWorld(
      single(
        { kind: 'fed' },
        {
          population: [
            { species: 'axolotl', count: 1 },
            { species: 'guppy', count: 2 },
          ],
          environment: 'paludarium',
          ichInfected: 5,
        },
      ),
    );
    const axolotl = world.entities.find((animal) => animal.species === 'axolotl');
    expect(axolotl?.ich).toBeUndefined();
    expect(scenarioFacts(world).ichInfected).toBe(
      world.entities.filter((animal) => animal.species !== 'axolotl').length,
    );
  });

  it('bac de départ : refuse un nombre de porteurs négatif, fractionnaire, trop grand ou non fini', () => {
    const fed: ScenarioCondition = { kind: 'fed' };
    expect(validateScenario(single(fed, { ichInfected: 0 }))).toEqual({ ok: true });
    expect(validateScenario(single(fed, { ichInfected: MAX_TOTAL_FISH }))).toEqual({ ok: true });
    for (const count of [-1, 1.5, MAX_TOTAL_FISH + 1, Number.NaN]) {
      const result = validateScenario(single(fed, { ichInfected: count }));
      expect(result.ok, String(count)).toBe(false);
      expect(result.ok ? '' : result.error).toContain(
        `porteurs des points blancs dans [0, ${MAX_TOTAL_FISH}] attendu`,
      );
    }
  });
});

describe('condition « traitement en cours » (#1133)', () => {
  const start = scenarioStartWorld(single({ kind: 'fed' }, { ichInfected: 1 }));
  const progress = startScenario(NITROGEN_CYCLE_SCENARIO, scenarioFacts(start));
  const condition: ScenarioCondition = { kind: 'ich-treatment-active' };

  it('vraie tant que la cure avance, de son début (0) à sa fin exclue', () => {
    const world = cloneWorld(start);
    expect(conditionMet(condition, progress, scenarioFacts(world))).toBe(false);
    const water = world.water as MutableWaterState;
    water.ichCure = 0;
    expect(conditionMet(condition, progress, scenarioFacts(world))).toBe(true);
    water.ichCure = 0.999;
    expect(conditionMet(condition, progress, scenarioFacts(world))).toBe(true);
    delete water.ichCure;
    expect(conditionMet(condition, progress, scenarioFacts(world))).toBe(false);
  });

  it('relevé sans changer le bac', () => {
    const before = JSON.stringify(start);
    scenarioFacts(start);
    expect(JSON.stringify(start)).toBe(before);
  });

  it('toujours atteignable ; vraie dès que le relevé montre une cure', () => {
    expect(validateScenario(single(condition))).toEqual({ ok: true });
    const facts: ScenarioFacts = { ...scenarioFacts(start), ichTreatment: true };
    expect(conditionMet(condition, progress, facts)).toBe(true);
  });
});

describe('condition « malades au plus » (#1133)', () => {
  const start = scenarioStartWorld(single({ kind: 'fed' }, { ichInfected: 2 }));
  const progress = startScenario(NITROGEN_CYCLE_SCENARIO, scenarioFacts(start));
  const facts = (ichInfected: number): ScenarioFacts => ({ ...scenarioFacts(start), ichInfected });

  it('compte l’incubation et l’aggravation, pas un âge invalide', () => {
    const world = cloneWorld(start);
    const animals = world.entities as Mutable<Entity>[];
    animals[0].ich = ICH_AGGRAVATED_AT;
    animals[1].ich = 0;
    animals[2].ich = Number.NaN;
    expect(scenarioFacts(world)).toMatchObject({ ichInfected: 2, ichVisible: 1 });
  });

  it('vraie au seuil et en dessous, fausse juste au-dessus', () => {
    const cured: ScenarioCondition = { kind: 'ich-infected-at-most', count: 0 };
    expect(conditionMet(cured, progress, facts(0))).toBe(true);
    expect(conditionMet(cured, progress, facts(1))).toBe(false);
    const few: ScenarioCondition = { kind: 'ich-infected-at-most', count: 1 };
    expect(conditionMet(few, progress, facts(1))).toBe(true);
    expect(conditionMet(few, progress, facts(2))).toBe(false);
    expect(conditionMet(few, progress, facts(Number.NaN))).toBe(false);
  });

  it('bornes : de 0 à l’effectif maximal, entier', () => {
    const ok = (count: number) =>
      validateScenario(single({ kind: 'ich-infected-at-most', count }, { ichInfected: 2 }));
    expect(ok(0)).toEqual({ ok: true });
    expect(ok(1)).toEqual({ ok: true });
    for (const count of [-1, 0.5, MAX_TOTAL_FISH + 1, Number.NaN]) {
      const result = ok(count);
      expect(result.ok, String(count)).toBe(false);
      expect(result.ok ? '' : result.error).toContain('impossible à atteindre');
    }
  });

  it('bac sans maladie : la guérison serait déjà vraie, le scénario est refusé', () => {
    expect(validateScenario(single({ kind: 'ich-infected-at-most', count: 0 }))).toEqual({
      ok: false,
      error: 'cycle-azote, add-fish : déjà vraie sur le bac de départ',
    });
  });
});
