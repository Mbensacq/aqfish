// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { ALGAE_PATCH_COUNT, MAX_LIGHTING_HOURS } from './algae';
import {
  conditionMet,
  NITROGEN_CYCLE_SCENARIO,
  scenarioFacts,
  scenarioStartWorld,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioFacts,
  type ScenarioStartTank,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import type { MutableWaterState } from './water';
import { cloneWorld } from './world';

/**
 * Conditions « éclairage au plus », « algues visibles au plus » et « couverture des algues au
 * plus » (#1145), éclairage et algues au bac de départ.
 */

/** `NITROGEN_CYCLE_SCENARIO` réduit à une consigne `condition`, bac de départ modifié par `start`. */
function single(
  condition: ScenarioCondition,
  start: Partial<ScenarioStartTank> = {},
): ClassroomScenario {
  return {
    ...NITROGEN_CYCLE_SCENARIO,
    start: { ...NITROGEN_CYCLE_SCENARIO.start, lighting: 12, algae: 0.5, ...start },
    steps: [{ ...NITROGEN_CYCLE_SCENARIO.steps[0], condition }],
  };
}

const PROGRESS = { startedAt: 0, foodAtStart: 0 };

/** Instantané du bac de départ de `single`, avec éclairage et algues remplacés. */
function factsWith(lighting: number, algae?: readonly number[]): ScenarioFacts {
  const world = cloneWorld(scenarioStartWorld(single({ kind: 'fed' })));
  const water = world.water as MutableWaterState;
  water.lighting = lighting;
  if (algae === undefined) {
    delete water.algae;
  } else {
    water.algae = algae;
  }
  return scenarioFacts(world);
}

describe('éclairage et algues au bac de départ (#1145)', () => {
  it('appliqués : durée arrondie à l’heure, toutes les plaques à la couverture donnée', () => {
    const facts = scenarioFacts(scenarioStartWorld(single({ kind: 'fed' }, { lighting: 11.6 })));
    expect(facts).toMatchObject({ lighting: 12, algaeVisible: ALGAE_PATCH_COUNT });
    expect(facts.algaeCoverage).toBeCloseTo(0.5, 12);
  });

  it('absents : éclairage par défaut (8 h), aucune algue ; couverture nulle : aucune algue', () => {
    const plain = scenarioStartWorld(NITROGEN_CYCLE_SCENARIO);
    expect(scenarioFacts(plain)).toMatchObject({ lighting: 8, algaeVisible: 0, algaeCoverage: 0 });
    expect(plain.water.lighting).toBeUndefined();
    const bare = scenarioStartWorld(single({ kind: 'fed' }, { algae: 0, lighting: 8 }));
    expect(bare.water.algae).toBeUndefined();
    expect(bare.water.lighting).toBeUndefined();
  });

  it('refuse un éclairage ou une couverture hors bornes, et des algues hors des bacs vitrés', () => {
    const fed: ScenarioCondition = { kind: 'fed' };
    for (const lighting of [0, MAX_LIGHTING_HOURS]) {
      expect(validateScenario(single(fed, { lighting })), String(lighting)).toEqual({ ok: true });
    }
    for (const lighting of [-1, MAX_LIGHTING_HOURS + 1, Number.NaN]) {
      const result = validateScenario(single(fed, { lighting }));
      expect(result.ok ? '' : result.error).toContain('éclairage (h) dans [0, 24] attendu');
    }
    for (const algae of [-0.1, 1.1, Number.POSITIVE_INFINITY]) {
      const result = validateScenario(single(fed, { algae }));
      expect(result.ok ? '' : result.error).toContain('couverture des algues dans [0, 1] attendu');
    }
    expect(validateScenario(single(fed, { algae: 1 }))).toEqual({ ok: true });
    const reef = validateScenario(single(fed, { environment: 'recif' }));
    expect(reef.ok ? '' : reef.error).toContain('algues dans un bac où elles ne poussent pas');
    expect(validateScenario(single(fed, { environment: 'recif', algae: 0 }))).toEqual({
      ok: true,
    });
  });
});

describe('condition « éclairage au plus » (#1145)', () => {
  const condition: ScenarioCondition = { kind: 'lighting-at-most', hours: 10 };

  it('vraie à la borne et en dessous, fausse au-dessus', () => {
    expect(conditionMet(condition, PROGRESS, factsWith(10))).toBe(true);
    expect(conditionMet(condition, PROGRESS, factsWith(4))).toBe(true);
    expect(conditionMet(condition, PROGRESS, factsWith(11))).toBe(false);
  });

  it('seuil dans [0, 24[ : 24 h serait toujours vrai', () => {
    expect(validateScenario(single({ kind: 'lighting-at-most', hours: 0 }))).toEqual({ ok: true });
    expect(
      validateScenario(single({ kind: 'lighting-at-most', hours: 23 }, { lighting: 24 })),
    ).toEqual({ ok: true });
    for (const hours of [-1, MAX_LIGHTING_HOURS, Number.NaN]) {
      const result = validateScenario(single({ kind: 'lighting-at-most', hours }));
      expect(result.ok ? '' : result.error, String(hours)).toContain(
        'éclairage (h) dans [0, 24[ attendu',
      );
    }
  });

  it('déjà vraie sur le bac de départ : refusée', () => {
    const result = validateScenario(single({ kind: 'lighting-at-most', hours: 12 }));
    expect(result.ok ? '' : result.error).toContain('déjà vraie sur le bac de départ');
  });
});

describe('condition « algues visibles au plus » (#1145)', () => {
  const condition: ScenarioCondition = { kind: 'algae-visible-at-most', count: 2 };

  it('compte les plaques d’au moins 5 % ; sans algues : zéro', () => {
    const facts = factsWith(8, [0.5, 0.04, 0.05, 0, 0, 0, 0, 0]);
    expect(facts.algaeVisible).toBe(2);
    expect(conditionMet(condition, PROGRESS, facts)).toBe(true);
    expect(conditionMet(condition, PROGRESS, factsWith(8, [0.5, 0.5, 0.5, 0, 0, 0, 0, 0]))).toBe(
      false,
    );
    expect(factsWith(8).algaeVisible).toBe(0);
    expect(conditionMet(condition, PROGRESS, factsWith(8))).toBe(true);
  });

  it('seuil entier dans [0, 7] : huit plaques serait toujours vrai', () => {
    expect(validateScenario(single({ kind: 'algae-visible-at-most', count: 0 }))).toEqual({
      ok: true,
    });
    for (const count of [-1, 1.5, ALGAE_PATCH_COUNT]) {
      const result = validateScenario(single({ kind: 'algae-visible-at-most', count }));
      expect(result.ok ? '' : result.error, String(count)).toContain(
        'plaques d’algues visibles dans [0, 7] attendu',
      );
    }
  });
});

describe('condition « couverture des algues au plus » (#1145)', () => {
  const condition: ScenarioCondition = { kind: 'algae-coverage-at-most', coverage: 0.25 };

  it('moyenne sur les huit plaques, vraie à la borne', () => {
    const atBound = factsWith(8, [1, 1, 0, 0, 0, 0, 0, 0]);
    expect(atBound.algaeCoverage).toBe(0.25);
    expect(conditionMet(condition, PROGRESS, atBound)).toBe(true);
    expect(conditionMet(condition, PROGRESS, factsWith(8, [1, 1, 0.1, 0, 0, 0, 0, 0]))).toBe(false);
    expect(conditionMet(condition, PROGRESS, factsWith(8))).toBe(true);
  });

  it('seuil dans [0, 1[ : 100 % serait toujours vrai', () => {
    expect(validateScenario(single({ kind: 'algae-coverage-at-most', coverage: 0 }))).toEqual({
      ok: true,
    });
    for (const coverage of [-0.1, 1, Number.NaN]) {
      const result = validateScenario(single({ kind: 'algae-coverage-at-most', coverage }));
      expect(result.ok ? '' : result.error, String(coverage)).toContain(
        'couverture des algues dans [0, 1[ attendu',
      );
    }
  });
});
