// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ClassroomScenario,
  type ScenarioProgress,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import {
  DIRTY_FILTER_CLEAN_SPONGE,
  DIRTY_FILTER_POPULATION,
  DIRTY_FILTER_SCENARIO,
  DIRTY_FILTER_START_AMMONIA,
  DIRTY_FILTER_START_NITRITE,
  DIRTY_FILTER_START_SPONGE,
  DIRTY_FILTER_TARGET_AMMONIA,
  DIRTY_FILTER_TARGET_NITRITE,
  classroomScenarioById,
} from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { TAP_RINSE_LOSS } from './filter-rinse';
import { maintenanceDone, initialMaintenance, type MaintenanceState } from './maintenance';
import { SPONGE_CLOGGED_ALERT, cloggingFactor } from './sponge-clogging';
import { COMPOUND_THRESHOLDS } from './water-quality';
import { MAX_CONCENTRATIONS } from './water-units';
import { cloneWorld, rinseWorldFilterInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (20 minutes) à la vitesse ×4 que
 * donnent les consignes, soit quatre jours de jeu.
 */
const ALLOWED = DIRTY_FILTER_SCENARIO.durationMinutes * 60 * 4;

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

  it('bac de départ : tropical mûr, néons, éponge encrassée, composés « à surveiller »', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.water.filter).toBe(1);
    expect(start.water.spongeDirt).toBe(DIRTY_FILTER_START_SPONGE);
    expect(DIRTY_FILTER_START_SPONGE).toBeGreaterThan(SPONGE_CLOGGED_ALERT);
    expect(DIRTY_FILTER_CLEAN_SPONGE).toBeLessThan(SPONGE_CLOGGED_ALERT);
    expect(cloggingFactor(DIRTY_FILTER_START_SPONGE)).toBeCloseTo(0.325, 12);
    expect(scenarioFacts(start).spongeDirt).toBe(DIRTY_FILTER_START_SPONGE);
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
    expect(DIRTY_FILTER_SCENARIO.steps[0].why).toContain('encrassée à 90 %');
    expect(DIRTY_FILTER_SCENARIO.steps[1].condition).toEqual({
      kind: 'sponge-dirt-at-most',
      dirt: DIRTY_FILTER_CLEAN_SPONGE,
    });
  });

  it('les textes ne disent plus que l’éponge bouchée n’est pas simulée (#1165)', () => {
    const texts = [
      DIRTY_FILTER_SCENARIO.goal,
      DIRTY_FILTER_SCENARIO.conclusion,
      ...DIRTY_FILTER_SCENARIO.steps.flatMap((step) => [step.title, step.action, step.why]),
    ];
    for (const text of texts) {
      expect(text).not.toContain('ne simule pas');
    }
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

  it('avec rinçage dans l’eau du bac : toutes les consignes dans le temps imparti', () => {
    const world = cloneWorld(start);
    world.maintenance = done(world, 'waterTest');
    rinseWorldFilterInPlace(world, 'bac');
    world.maintenance = done(world, 'filter');
    const begun = advanceScenario(DIRTY_FILTER_SCENARIO, progress, scenarioFacts(world));
    expect(begun.done).toBe(2);
    const last = DIRTY_FILTER_SCENARIO.steps.length - 1;
    expect(secondsUntilDone(DIRTY_FILTER_SCENARIO, world, begun, last, ALLOWED)).toBeLessThan(
      ALLOWED,
    );
    expect(world.water.nitrite).toBeLessThanOrEqual(DIRTY_FILTER_TARGET_NITRITE);
  });

  it('sans rinçage, rien n’est validé dans le temps imparti : l’éponge reste bouchée', () => {
    const world = cloneWorld(start);
    world.maintenance = done(world, 'waterTest');
    let current = advanceScenario(DIRTY_FILTER_SCENARIO, progress, scenarioFacts(world));
    expect(current.done).toBe(1);
    for (let elapsed = 0; elapsed < ALLOWED; elapsed += BIG_STEP) {
      advanceBig(world, BIG_STEP);
      current = advanceScenario(DIRTY_FILTER_SCENARIO, current, scenarioFacts(world));
    }
    expect(current.done).toBe(1);
    // Éponge toujours au-delà de l'alerte, nitrites loin du seuil même hors de l'ordre des consignes.
    expect(world.water.spongeDirt).toBeGreaterThan(DIRTY_FILTER_START_SPONGE);
    expect(world.water.nitrite).toBeGreaterThan(3 * DIRTY_FILTER_TARGET_NITRITE);
  });

  it('« Fait » au calendrier sans rincer : la consigne « filtre propre » reste à faire', () => {
    const world = cloneWorld(start);
    world.maintenance = done(world, 'waterTest');
    world.maintenance = done(world, 'filter');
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

describe('bac de départ : éponge encrassée et condition « filtre propre » (#1165)', () => {
  const withSponge = (spongeDirt?: number): ClassroomScenario => ({
    ...DIRTY_FILTER_SCENARIO,
    start: { ...DIRTY_FILTER_SCENARIO.start, spongeDirt },
  });
  const withClean = (dirt: number): ClassroomScenario => ({
    ...DIRTY_FILTER_SCENARIO,
    steps: DIRTY_FILTER_SCENARIO.steps.map((step) =>
      step.id === 'rinse' ? { ...step, condition: { kind: 'sponge-dirt-at-most', dirt } } : step,
    ),
  });

  it('appliquée à l’eau ; absente ou nulle : éponge propre, champ absent', () => {
    expect(scenarioStartWorld(withSponge(1)).water.spongeDirt).toBe(1);
    expect(scenarioStartWorld(withSponge(0.6)).water.spongeDirt).toBe(0.6);
    for (const value of [undefined, 0]) {
      const water = scenarioStartWorld(withSponge(value)).water;
      expect('spongeDirt' in water, String(value)).toBe(false);
    }
  });

  it('bornes du départ : 0 et 1 acceptés pour l’option, au-delà refusés', () => {
    expect(validateScenario(withSponge(1))).toEqual({ ok: true });
    expect(validateScenario(withSponge(DIRTY_FILTER_START_SPONGE))).toEqual({ ok: true });
    // À 0, la condition « filtre propre » serait déjà vraie : refusée pour cette raison-là.
    expect(validateScenario(withSponge(0))).toEqual({
      ok: false,
      error: 'filtre-encrasse, rinse : déjà vraie sur le bac de départ',
    });
    for (const value of [-0.01, 1.01, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = validateScenario(withSponge(value));
      expect(result.ok, String(value)).toBe(false);
      expect(result.ok ? '' : result.error).toContain(
        'bac de départ invalide, encrassement de l’éponge dans [0, 1]',
      );
    }
  });

  it('condition « filtre propre » : vraie au seuil, fausse au-dessus', () => {
    const condition = { kind: 'sponge-dirt-at-most', dirt: 0.1 } as const;
    const facts = scenarioFacts(start());
    expect(conditionMet(condition, progressOf(), { ...facts, spongeDirt: 0.1 })).toBe(true);
    expect(conditionMet(condition, progressOf(), { ...facts, spongeDirt: 0 })).toBe(true);
    expect(conditionMet(condition, progressOf(), { ...facts, spongeDirt: 0.1001 })).toBe(false);
  });

  it('bornes de la condition : [0, 1[ accepté, 1 (toujours vrai) et hors bornes refusés', () => {
    expect(validateScenario(withClean(0))).toEqual({ ok: true });
    expect(validateScenario(withClean(0.5))).toEqual({ ok: true });
    for (const dirt of [1, -0.01, 1.5, Number.NaN]) {
      const result = validateScenario(withClean(dirt));
      expect(result.ok, String(dirt)).toBe(false);
      expect(result.ok ? '' : result.error).toContain(
        'rinse : impossible à atteindre, encrassement de l’éponge dans [0, 1[',
      );
    }
    // Seuil au-dessus de l'éponge de départ : déjà vraie.
    expect(validateScenario(withClean(0.95))).toEqual({
      ok: false,
      error: 'filtre-encrasse, rinse : déjà vraie sur le bac de départ',
    });
  });

  function start(): MutableWorld {
    return scenarioStartWorld(DIRTY_FILTER_SCENARIO);
  }

  function progressOf(): ScenarioProgress {
    return startScenario(DIRTY_FILTER_SCENARIO, scenarioFacts(start()));
  }
});
