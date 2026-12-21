// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  BACTERIA_STARTER_REDOSE_AT,
  STARTER_FILTER_GAIN,
  doseBacteriaStarterInPlace,
} from './bacteria-starter';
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
  BACTERIA_STARTER_SCENARIO,
  STARTER_AMMONIA_OBSERVATION,
  STARTER_DAYS,
  STARTER_POINTS_PER_DAY,
  STARTER_POPULATION,
  STARTER_TARGET_MATURITY,
} from './classroom-scenario-starter';
import { classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { NEW_TANK_FILTER, isFilterCycling } from './filter-maturation';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { COMPOUND_THRESHOLDS } from './water-quality';
import type { MutableWaterState } from './water';
import { cloneWorld, doseWorldBacteriaStarterInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (20 minutes) à la vitesse ×4 que
 * donnent les consignes, soit quatre jours de jeu.
 */
const ALLOWED = BACTERIA_STARTER_SCENARIO.durationMinutes * 60 * 4;

/** Début du dernier jour de jeu de la séance, en secondes simulées depuis le départ. */
const LAST_DAY = ALLOWED - DEFAULT_DAY_LENGTH_SECONDS;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Partie simulée à gros pas : nourrie au début de chaque jour de jeu, compté depuis le départ. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
  elapsed: number;
  /** Ammoniaque la plus haute relevée pendant le dernier jour de la séance, en mg/L. */
  lastDayAmmonia: number;
}

function startRun(): Run {
  const world = scenarioStartWorld(BACTERIA_STARTER_SCENARIO);
  const progress = startScenario(BACTERIA_STARTER_SCENARIO, scenarioFacts(world));
  return { world, progress, elapsed: 0, lastDayAmmonia: 0 };
}

/**
 * Un pas de `run`, puis relevé du scénario. Au début de chaque jour de jeu, le bouton « Nourrir » :
 * à gros pas, les granulés sont mangés d'un coup (`feedAnimalsInPlace`) et leur compteur avance
 * comme au dépôt (`World.nextFoodId`, lu par la consigne « Nourrir »).
 */
function stepRun(run: Run): void {
  if (run.elapsed % DEFAULT_DAY_LENGTH_SECONDS === 0) {
    feedAnimalsInPlace(run.world);
    run.world.nextFoodId += 1;
  }
  advanceEcosystemInPlace(run.world, BIG_STEP);
  run.elapsed += BIG_STEP;
  if (run.elapsed > LAST_DAY) {
    run.lastDayAmmonia = Math.max(run.lastDayAmmonia, run.world.water.ammonia);
  }
  run.progress = advanceScenario(BACTERIA_STARTER_SCENARIO, run.progress, scenarioFacts(run.world));
}

/** `run` avancé jusqu'à `until` secondes depuis le départ (ou la fin du scénario si `stopWhenDone`). */
function runUntil(run: Run, until: number, stopWhenDone = false): void {
  const steps = BACTERIA_STARTER_SCENARIO.steps.length;
  while (run.elapsed < until && !(stopWhenDone && run.progress.done === steps)) {
    stepRun(run);
  }
}

/** Test de l'eau noté maintenant au calendrier de `run`. */
function testWater(run: Run): void {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'waterTest',
    world.time,
  );
  run.progress = advanceScenario(BACTERIA_STARTER_SCENARIO, run.progress, scenarioFacts(world));
}

/** Dose d'amorce versée maintenant par le bouton du panneau (`doseWorldBacteriaStarterInPlace`). */
function dose(run: Run): boolean {
  const ok = doseWorldBacteriaStarterInPlace(run.world).ok;
  run.progress = advanceScenario(BACTERIA_STARTER_SCENARIO, run.progress, scenarioFacts(run.world));
  return ok;
}

describe('scénario « Un coup de pouce aux bactéries » (#1172)', () => {
  const start = scenarioStartWorld(BACTERIA_STARTER_SCENARIO);
  const progress = startScenario(BACTERIA_STARTER_SCENARIO, scenarioFacts(start));

  it('valide, proposé, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(BACTERIA_STARTER_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('amorce-bacteries')).toBe(BACTERIA_STARTER_SCENARIO);
    expect(BACTERIA_STARTER_SCENARIO.level).toBe('decouverte');
    expect(BACTERIA_STARTER_SCENARIO.durationMinutes).toBe(20);
    expect(BACTERIA_STARTER_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'dose',
      'feed',
      'maturity',
    ]);
    const facts = scenarioFacts(start);
    for (const step of BACTERIA_STARTER_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical neuf, filtre neuf, néons, aucune amorce ; il accepte la dose', () => {
    expect(start.environment).toBe('tropical');
    expect(BACTERIA_STARTER_SCENARIO.start.newFilter).toBe(true);
    expect(isFilterCycling(start.water)).toBe(true);
    expect(start.water.filter).toBe(NEW_TANK_FILTER);
    expect(start.water.bacteriaStarter).toBeUndefined();
    expect(start.entities.length).toBe(STARTER_POPULATION[0].count);
    expect(start.entities.every((entity) => entity.species === 'neon')).toBe(true);
    const facts = scenarioFacts(start);
    expect(facts.filterMaturity).toBe(0.05);
    expect(facts.bacteriaStarter).toBe(false);
    const world = cloneWorld(start);
    expect(doseWorldBacteriaStarterInPlace(world).ok).toBe(true);
    expect(world.water.bacteriaStarter).toBe(1);
    expect(scenarioFacts(world).bacteriaStarter).toBe(true);
  });

  it('seuils nommés, cités tels quels dans les consignes', () => {
    expect(STARTER_TARGET_MATURITY).toBe(0.3);
    expect(STARTER_AMMONIA_OBSERVATION).toBe(0.2);
    expect(STARTER_AMMONIA_OBSERVATION).toBeLessThan(COMPOUND_THRESHOLDS.ammonia.watch);
    expect(STARTER_DAYS).toBe(7);
    expect(STARTER_POINTS_PER_DAY).toBe(Math.round((STARTER_FILTER_GAIN * 100) / 7));
    const [test, doseStep, , maturity] = BACTERIA_STARTER_SCENARIO.steps;
    expect(test.why).toContain('que 5 % des bactéries');
    expect(test.why).toContain('8 semaines de jeu');
    expect(doseStep.why).toContain('pendant 7 jours de jeu');
    expect(doseStep.condition).toEqual({ kind: 'bacteria-starter-active' });
    expect(maturity.action).toContain('30 % de ses bactéries');
    expect(maturity.why).toContain('environ 7 points par jour');
    expect(maturity.why).toContain('0,2 mg/L');
    expect(maturity.condition).toEqual({
      kind: 'filter-maturity-at-least',
      maturity: STARTER_TARGET_MATURITY,
    });
  });

  it(
    'avec l’amorce : toutes les consignes dans le temps imparti, ammoniaque sous le seuil',
    () => {
      const run = startRun();
      runUntil(run, 60);
      expect(run.progress.done).toBe(0);
      testWater(run);
      expect(run.progress.done).toBe(1);
      expect(dose(run)).toBe(true);
      // Nourri au départ : la consigne « Nourrir » se coche au relevé suivant.
      expect(run.progress.done).toBe(3);
      runUntil(run, ALLOWED, true);
      expect(run.progress.done).toBe(BACTERIA_STARTER_SCENARIO.steps.length);
      expect(run.elapsed).toBeLessThan(ALLOWED);
      expect(scenarioFacts(run.world).filterMaturity).toBeGreaterThanOrEqual(
        STARTER_TARGET_MATURITY,
      );
      runUntil(run, ALLOWED);
      expect(run.lastDayAmmonia).toBeGreaterThan(0);
      expect(run.lastDayAmmonia).toBeLessThan(STARTER_AMMONIA_OBSERVATION);
    },
    LONG_TEST_MS,
  );

  it(
    'amorce versée à la fin du premier jour : réussite encore dans le temps imparti',
    () => {
      const run = startRun();
      testWater(run);
      runUntil(run, DEFAULT_DAY_LENGTH_SECONDS);
      expect(run.progress.done).toBe(1);
      expect(dose(run)).toBe(true);
      runUntil(run, ALLOWED);
      expect(run.progress.done).toBe(BACTERIA_STARTER_SCENARIO.steps.length);
      expect(run.lastDayAmmonia).toBeLessThan(STARTER_AMMONIA_OBSERVATION);
    },
    LONG_TEST_MS,
  );

  it(
    'sans l’amorce : maturité cible jamais atteinte, l’ammoniaque dépasse le seuil d’observation',
    () => {
      const run = startRun();
      testWater(run);
      runUntil(run, ALLOWED);
      expect(run.progress.done).toBe(1);
      const facts = scenarioFacts(run.world);
      expect(facts.bacteriaStarter).toBe(false);
      // Même hors de l'ordre des consignes, le filtre reste loin de la cible (8 % environ).
      expect(facts.filterMaturity).toBeLessThan(STARTER_TARGET_MATURITY / 2);
      expect(facts.filterMaturity).toBeCloseTo(0.08, 2);
      expect(run.lastDayAmmonia).toBeGreaterThan(STARTER_AMMONIA_OBSERVATION);
    },
    LONG_TEST_MS,
  );

  it('le temps seul ne valide pas « Verser l’amorce » ; une deuxième dose est refusée', () => {
    const run = startRun();
    testWater(run);
    runUntil(run, DEFAULT_DAY_LENGTH_SECONDS / 2);
    expect(run.progress.done).toBe(1);
    expect(dose(run)).toBe(true);
    expect(run.progress.done).toBe(3);
    // Réserve encore au-dessus du seuil de redosage : refusée, sans rien changer.
    const water = run.world.water as MutableWaterState;
    expect(water.bacteriaStarter).toBeGreaterThan(BACTERIA_STARTER_REDOSE_AT);
    const before = water.bacteriaStarter;
    expect(doseBacteriaStarterInPlace(water, 1)).toMatchObject({ ok: false, reason: 'surdosage' });
    expect(water.bacteriaStarter).toBe(before);
  });
});

describe('conditions « maturité du filtre » et « amorce active » (#1172)', () => {
  const withMaturity = (maturity: number): ClassroomScenario => ({
    ...BACTERIA_STARTER_SCENARIO,
    steps: BACTERIA_STARTER_SCENARIO.steps.map((step) =>
      step.id === 'maturity'
        ? { ...step, condition: { kind: 'filter-maturity-at-least', maturity } }
        : step,
    ),
  });
  const start = scenarioStartWorld(BACTERIA_STARTER_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(BACTERIA_STARTER_SCENARIO, facts);

  it('maturité : vraie au seuil, fausse en dessous', () => {
    const condition = { kind: 'filter-maturity-at-least', maturity: 0.3 } as const;
    expect(conditionMet(condition, progress, { ...facts, filterMaturity: 0.3 })).toBe(true);
    expect(conditionMet(condition, progress, { ...facts, filterMaturity: 1 })).toBe(true);
    expect(conditionMet(condition, progress, { ...facts, filterMaturity: 0.29 })).toBe(false);
  });

  it('maturité lue au pour cent affiché près (`filterMaturityPercent`)', () => {
    const world = cloneWorld(start);
    const water = world.water as MutableWaterState;
    water.filter = 0.2999;
    expect(scenarioFacts(world).filterMaturity).toBe(0.29);
    water.filter = 0.3;
    expect(scenarioFacts(world).filterMaturity).toBe(0.3);
    water.filter = Number.NaN;
    expect(scenarioFacts(world).filterMaturity).toBe(0);
  });

  it('bornes : ]0, 1[ accepté, 0, 1, hors bornes et non fini refusés', () => {
    expect(validateScenario(withMaturity(0.5))).toEqual({ ok: true });
    expect(validateScenario(withMaturity(0.99))).toEqual({ ok: true });
    for (const maturity of [0, 1, -0.1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = validateScenario(withMaturity(maturity));
      expect(result.ok, String(maturity)).toBe(false);
      expect(result.ok ? '' : result.error).toContain(
        'maturity : impossible à atteindre, maturité du filtre dans ]0, 1[',
      );
    }
    // Seuil sous la maturité du filtre neuf (5 %) : déjà vraie.
    expect(validateScenario(withMaturity(0.04))).toEqual({
      ok: false,
      error: 'amorce-bacteries, maturity : déjà vraie sur le bac de départ',
    });
  });

  it('amorce active : lue sur la réserve, fausse sans elle', () => {
    const condition = { kind: 'bacteria-starter-active' } as const;
    expect(conditionMet(condition, progress, facts)).toBe(false);
    expect(conditionMet(condition, progress, { ...facts, bacteriaStarter: true })).toBe(true);
    const world = cloneWorld(start);
    (world.water as MutableWaterState).bacteriaStarter = 0.02;
    expect(scenarioFacts(world).bacteriaStarter).toBe(true);
  });

  it('un bac de départ déjà amorcé rendrait la consigne vraie : refusé par la validation', () => {
    const mature: ClassroomScenario = {
      ...BACTERIA_STARTER_SCENARIO,
      start: { ...BACTERIA_STARTER_SCENARIO.start, newFilter: false },
    };
    // Filtre mûr (1) : la maturité cible est déjà atteinte.
    expect(validateScenario(mature)).toEqual({
      ok: false,
      error: 'amorce-bacteries, maturity : déjà vraie sur le bac de départ',
    });
  });
});
