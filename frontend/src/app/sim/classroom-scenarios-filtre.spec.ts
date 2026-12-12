import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  validateScenario,
  type ClassroomScenario,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  DIRTY_FILTER_POPULATION,
  DIRTY_FILTER_SCENARIO,
  DIRTY_FILTER_START_AMMONIA,
  DIRTY_FILTER_START_NITRITE,
  DIRTY_FILTER_TARGET_AMMONIA,
  DIRTY_FILTER_TARGET_NITRITE,
  classroomScenarioById,
} from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { TAP_RINSE_LOSS } from './filter-rinse';
import { maintenanceDone, initialMaintenance, type MaintenanceState } from './maintenance';
import { COMPOUND_THRESHOLDS } from './water-quality';
import { MAX_CONCENTRATIONS } from './water-units';
import { cloneWorld, rinseWorldFilterInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** `world` avancé de `seconds` secondes simulées à gros pas, en place, nourri chaque jour de jeu. */
function advanceBig(world: MutableWorld, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    if (elapsed % DEFAULT_DAY_LENGTH_SECONDS === 0) {
      feedAnimalsInPlace(world);
    }
    advanceEcosystemInPlace(world, BIG_STEP);
  }
}

/** Calendrier de `world` avec la tâche `task` faite maintenant. */
function done(world: MutableWorld, task: 'waterTest' | 'filter'): MaintenanceState {
  return maintenanceDone(world.maintenance ?? initialMaintenance(0), task, world.time);
}

/** Secondes simulées, par pas de `BIG_STEP`, pour que `scenario` passe la consigne `index`. */
function secondsUntilDone(
  scenario: ClassroomScenario,
  world: MutableWorld,
  progress: ScenarioProgress,
  index: number,
  limit: number,
): number {
  let current = progress;
  let elapsed = 0;
  while (current.done <= index && elapsed < limit) {
    advanceBig(world, BIG_STEP);
    elapsed += BIG_STEP;
    current = advanceScenario(scenario, current, scenarioFacts(world));
  }
  return elapsed;
}

describe('scénario « Le filtre encrassé » (#1149)', () => {
  const start = scenarioStartWorld(DIRTY_FILTER_SCENARIO);
  const progress = startScenario(DIRTY_FILTER_SCENARIO, scenarioFacts(start));

  it('valide, proposé, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(DIRTY_FILTER_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('filtre-encrasse')).toBe(DIRTY_FILTER_SCENARIO);
    expect(DIRTY_FILTER_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'rinse',
      'ammonia',
      'nitrite',
    ]);
    const facts = scenarioFacts(start);
    for (const step of DIRTY_FILTER_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, néons, ammoniaque et nitrites « à surveiller »', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.water.filter).toBe(1);
    expect(start.entities.length).toBe(DIRTY_FILTER_POPULATION[0].count);
    expect(start.water.ammonia).toBe(DIRTY_FILTER_START_AMMONIA);
    expect(start.water.nitrite).toBe(DIRTY_FILTER_START_NITRITE);
    const { ammonia, nitrite } = COMPOUND_THRESHOLDS;
    expect(DIRTY_FILTER_START_AMMONIA).toBeGreaterThan(ammonia.watch);
    expect(DIRTY_FILTER_START_AMMONIA).toBeLessThan(ammonia.bad);
    expect(DIRTY_FILTER_START_NITRITE).toBeGreaterThan(nitrite.watch);
    expect(DIRTY_FILTER_START_NITRITE).toBeLessThan(nitrite.bad);
  });

  it('seuils cités tels quels dans les consignes', () => {
    expect(DIRTY_FILTER_TARGET_AMMONIA).toBe(0.5);
    expect(DIRTY_FILTER_TARGET_NITRITE).toBe(0.1);
    expect(DIRTY_FILTER_SCENARIO.steps[2].action).toContain('0,5 mg/L');
    expect(DIRTY_FILTER_SCENARIO.steps[3].action).toContain('0,1 mg/L');
    expect(DIRTY_FILTER_TARGET_AMMONIA).toBeLessThan(COMPOUND_THRESHOLDS.ammonia.watch);
    expect(DIRTY_FILTER_TARGET_NITRITE).toBeLessThan(COMPOUND_THRESHOLDS.nitrite.watch);
  });

  it('du début à la réussite : test, rinçage dans l’eau du bac, ammoniaque puis nitrites', () => {
    const world = cloneWorld(start);
    let current: ScenarioProgress = progress;
    const next = () => {
      current = advanceScenario(DIRTY_FILTER_SCENARIO, current, scenarioFacts(world));
      return current.done;
    };
    advanceBig(world, 60);
    expect(next()).toBe(0);

    world.maintenance = done(world, 'waterTest');
    expect(next()).toBe(1);

    advanceBig(world, 60);
    rinseWorldFilterInPlace(world, 'bac');
    world.maintenance = done(world, 'filter');
    expect(world.water.filter).toBe(1);
    expect(world.water.ammonia).toBeGreaterThan(DIRTY_FILTER_TARGET_AMMONIA);
    expect(next()).toBe(2);

    advanceBig(world, DEFAULT_DAY_LENGTH_SECONDS);
    expect(world.water.ammonia).toBeLessThanOrEqual(DIRTY_FILTER_TARGET_AMMONIA);
    expect(next()).toBe(3);

    advanceBig(world, 3 * DEFAULT_DAY_LENGTH_SECONDS);
    expect(world.water.nitrite).toBeLessThanOrEqual(DIRTY_FILTER_TARGET_NITRITE);
    expect(next()).toBe(DIRTY_FILTER_SCENARIO.steps.length);
  });

  it('rinçage au robinet : filtre affaibli, l’ammoniaque redescend plus lentement', () => {
    const limit = 6 * DEFAULT_DAY_LENGTH_SECONDS;
    const afterRinse = (rinse: 'bac' | 'robinet'): number => {
      const world = cloneWorld(start);
      world.maintenance = done(world, 'waterTest');
      rinseWorldFilterInPlace(world, rinse);
      world.maintenance = done(world, 'filter');
      const begun = advanceScenario(DIRTY_FILTER_SCENARIO, progress, scenarioFacts(world));
      expect(begun.done).toBe(2);
      if (rinse === 'robinet') {
        expect(world.water.filter).toBeCloseTo(1 - TAP_RINSE_LOSS, 12);
        expect(isFilterCycling(world.water)).toBe(true);
      }
      return secondsUntilDone(DIRTY_FILTER_SCENARIO, world, begun, 2, limit);
    };
    const tank = afterRinse('bac');
    const tap = afterRinse('robinet');
    expect(tank).toBeLessThan(limit);
    expect(tap).toBeGreaterThan(tank);
  });

  it('sans rinçage, les composés ne valident rien : la consigne reste celle du filtre', () => {
    const world = cloneWorld(start);
    world.maintenance = done(world, 'waterTest');
    advanceBig(world, 4 * DEFAULT_DAY_LENGTH_SECONDS);
    expect(world.water.ammonia).toBeLessThanOrEqual(DIRTY_FILTER_TARGET_AMMONIA);
    expect(advanceScenario(DIRTY_FILTER_SCENARIO, progress, scenarioFacts(world)).done).toBe(1);
  });
});

describe('bac de départ : ammoniaque et nitrites (#1149)', () => {
  const withStart = (ammonia?: number, nitrite?: number): ClassroomScenario => ({
    ...DIRTY_FILTER_SCENARIO,
    start: { ...DIRTY_FILTER_SCENARIO.start, ammonia, nitrite },
  });

  it('appliqués à l’eau, absents : ceux du bac par défaut', () => {
    const world = scenarioStartWorld(withStart(0, 0.2));
    expect(world.water.ammonia).toBe(0);
    expect(world.water.nitrite).toBe(0.2);
    const plain = scenarioStartWorld(withStart(undefined, undefined));
    const reference = scenarioStartWorld({
      ...DIRTY_FILTER_SCENARIO,
      start: { environment: 'tropical', newFilter: false },
    });
    expect(plain.water.ammonia).toBe(reference.water.ammonia);
    expect(plain.water.nitrite).toBe(reference.water.nitrite);
  });

  it('bornes : 0 et le maximum acceptés, au-delà refusés', () => {
    const { ammonia, nitrite } = MAX_CONCENTRATIONS;
    expect(validateScenario(withStart(ammonia, nitrite))).toEqual({ ok: true });
    const lowest = validateScenario(withStart(0, 0));
    // À 0, la consigne « ammoniaque au plus » serait déjà vraie : refusée pour cette raison-là.
    expect(lowest).toEqual({
      ok: false,
      error: 'filtre-encrasse, ammonia : déjà vraie sur le bac de départ',
    });
    for (const [a, n, what] of [
      [-0.01, 0.5, 'ammoniaque'],
      [ammonia + 0.01, 0.5, 'ammoniaque'],
      [Number.NaN, 0.5, 'ammoniaque'],
      [1.5, -0.01, 'nitrites'],
      [1.5, nitrite + 0.01, 'nitrites'],
      [1.5, Number.POSITIVE_INFINITY, 'nitrites'],
    ] as const) {
      const result = validateScenario(withStart(a, n));
      expect(result.ok, `${a}, ${n}`).toBe(false);
      expect(result.ok ? '' : result.error).toContain(`bac de départ invalide, ${what} (mg/L)`);
    }
  });
});
