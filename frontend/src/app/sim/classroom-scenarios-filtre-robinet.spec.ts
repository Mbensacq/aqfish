// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ScenarioCondition,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  TAP_RINSE_CLEAN_SPONGE,
  TAP_RINSE_KEPT_MATURITY,
  TAP_RINSE_POPULATION,
  TAP_RINSE_SCENARIO,
  TAP_RINSE_START_SPONGE,
  TAP_RINSE_WAIT_DAYS,
} from './classroom-scenario-tap-rinse';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { TAP_RINSE_LOSS, spongeDirt } from './filter-rinse';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { careUnreachable, isCareCondition } from './scenario-care-conditions';
import { spongeRinsedGently, spongeRinseUnreachable } from './scenario-sponge-rinse';
import { validateScenario } from './scenario-validation';
import { SPONGE_CLOGGED_ALERT } from './sponge-clogging';
import { changeWaterInPlace, type MutableWaterState } from './water';
import { rinseWorldFilterInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = TAP_RINSE_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

const STEPS = TAP_RINSE_SCENARIO.steps.length;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(TAP_RINSE_SCENARIO);
  return { world, progress: startScenario(TAP_RINSE_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(TAP_RINSE_SCENARIO, run.progress, scenarioFacts(run.world));
  return run.progress.done;
}

/** « Fait » sur « Test de l'eau » du panneau Entretien. */
function testWater(run: Run): void {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'waterTest',
    world.time,
  );
  follow(run);
}

/**
 * Fait avancer `run` à gros pas pendant `limit` secondes au plus, ou jusqu'à la fin du scénario,
 * une petite ration au début de chaque jour de jeu ; renvoie le temps écoulé.
 */
function runFor(run: Run, limit: number): number {
  let elapsed = 0;
  while (run.progress.done < STEPS && elapsed < limit) {
    if (run.world.time % DAY < BIG_STEP) {
      feedAnimalsInPlace(run.world);
    }
    advanceEcosystemInPlace(run.world, BIG_STEP);
    elapsed += BIG_STEP;
    follow(run);
  }
  return elapsed;
}

/** Faits lus par la condition, pour `world`. */
function rinseFacts(world: MutableWorld) {
  const facts = scenarioFacts(world);
  return { spongeDirt: facts.spongeDirt, filterMaturity: facts.filterMaturity };
}

describe('scénario « Le filtre qu’on ne rince pas au robinet » (#1287)', () => {
  it('valide, proposé neuvième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(TAP_RINSE_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('filtre-robinet')).toBe(TAP_RINSE_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-9)).toBe(TAP_RINSE_SCENARIO);
    expect(TAP_RINSE_SCENARIO.level).toBe('decouverte');
    expect(TAP_RINSE_SCENARIO.durationMinutes).toBe(15);
    expect(TAP_RINSE_SCENARIO.steps.map((step) => step.id)).toEqual([
      'read',
      'rinse',
      'wait',
      'check',
    ]);
    const world = scenarioStartWorld(TAP_RINSE_SCENARIO);
    const facts = scenarioFacts(world);
    const progress = startScenario(TAP_RINSE_SCENARIO, facts);
    for (const step of TAP_RINSE_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
      expect(unreachable(step.condition), step.id).toBeNull();
    }
    expect(advanceScenario(TAP_RINSE_SCENARIO, progress, facts).done).toBe(0);
  });

  it('part d’un bac tropical mûr, huit néons, l’éponge encrassée au-dessus de l’alerte', () => {
    const world = scenarioStartWorld(TAP_RINSE_SCENARIO);
    expect(world.environment).toBe('tropical');
    expect(world.entities.filter((animal) => animal.species === 'neon')).toHaveLength(
      TAP_RINSE_POPULATION[0].count,
    );
    expect(world.entities).toHaveLength(8);
    expect(spongeDirt(world.water)).toBe(TAP_RINSE_START_SPONGE);
    expect(TAP_RINSE_START_SPONGE).toBeGreaterThan(SPONGE_CLOGGED_ALERT);
    expect(world.water.filter).toBe(1);
    expect(isFilterCycling(world.water)).toBe(false);
    expect(rinseFacts(world)).toEqual({ spongeDirt: TAP_RINSE_START_SPONGE, filterMaturity: 1 });
  });

  it('les consignes « rincer » et « vérifier » portent la nouvelle condition', () => {
    const [, rinse, wait, check] = TAP_RINSE_SCENARIO.steps;
    const expected: ScenarioCondition = {
      kind: 'sponge-clean-bacteria-kept',
      dirt: TAP_RINSE_CLEAN_SPONGE,
      maturity: TAP_RINSE_KEPT_MATURITY,
    };
    expect(rinse.condition).toEqual(expected);
    expect(check.condition).toEqual(expected);
    expect(wait.condition).toEqual({ kind: 'days-elapsed-at-least', days: TAP_RINSE_WAIT_DAYS });
    expect(isCareCondition(expected)).toBe(true);
  });

  it(
    'bon geste : test, rinçage dans l’eau du bac, un jour de jeu : terminé dans le temps imparti',
    () => {
      const run = startRun();
      testWater(run);
      expect(run.progress.done).toBe(1);
      rinseWorldFilterInPlace(run.world, 'bac');
      expect(follow(run)).toBe(2);
      expect(rinseFacts(run.world)).toEqual({ spongeDirt: 0, filterMaturity: 1 });
      const elapsed = runFor(run, ALLOWED);
      expect(run.progress.done).toBe(STEPS);
      expect(elapsed).toBeGreaterThanOrEqual(TAP_RINSE_WAIT_DAYS * DAY - BIG_STEP);
      expect(elapsed).toBeLessThan(ALLOWED);
      const facts = rinseFacts(run.world);
      expect(facts.spongeDirt).toBeGreaterThan(0);
      expect(facts.spongeDirt).toBeLessThanOrEqual(TAP_RINSE_CLEAN_SPONGE);
      expect(facts.filterMaturity).toBe(1);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : rinçage au robinet, éponge propre mais bactéries perdues : jamais terminé',
    () => {
      const run = startRun();
      testWater(run);
      rinseWorldFilterInPlace(run.world, 'robinet');
      expect(follow(run)).toBe(1);
      expect(spongeDirt(run.world.water)).toBe(0);
      expect(run.world.water.filter).toBeCloseTo(1 - TAP_RINSE_LOSS, 10);
      expect(isFilterCycling(run.world.water)).toBe(true);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(1);
      expect(rinseFacts(run.world).filterMaturity).toBeLessThan(TAP_RINSE_KEPT_MATURITY);
      // Un second rinçage, cette fois dans l'eau du bac, ne rend pas les bactéries tuées.
      rinseWorldFilterInPlace(run.world, 'bac');
      expect(follow(run)).toBe(1);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : toute l’eau changée au robinet, éponge laissée : jamais terminé',
    () => {
      const run = startRun();
      testWater(run);
      changeWaterInPlace(run.world.water as MutableWaterState, run.world.environment, 1);
      expect(follow(run)).toBe(1);
      expect(spongeDirt(run.world.water)).toBeGreaterThan(TAP_RINSE_CLEAN_SPONGE);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(1);
    },
    LONG_TEST_MS,
  );

  it(
    'ne rien faire : l’éponge reste encrassée, jamais terminé',
    () => {
      const run = startRun();
      testWater(run);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(1);
      expect(spongeDirt(run.world.water)).toBeGreaterThanOrEqual(TAP_RINSE_START_SPONGE);
    },
    LONG_TEST_MS,
  );

  it('rincer avant de tester : le rinçage n’est compté qu’une fois le test fait', () => {
    const run = startRun();
    rinseWorldFilterInPlace(run.world, 'bac');
    expect(follow(run)).toBe(0);
    testWater(run);
    expect(run.progress.done).toBe(2);
  });
});

describe('condition « sponge-clean-bacteria-kept » (#1287)', () => {
  const condition = { dirt: 0.1, maturity: 0.9 };

  it('vraie aux bornes, fausse juste au-delà', () => {
    expect(spongeRinsedGently(condition, { spongeDirt: 0.1, filterMaturity: 0.9 })).toBe(true);
    expect(spongeRinsedGently(condition, { spongeDirt: 0, filterMaturity: 1 })).toBe(true);
    expect(spongeRinsedGently(condition, { spongeDirt: 0.1001, filterMaturity: 1 })).toBe(false);
    expect(spongeRinsedGently(condition, { spongeDirt: 0, filterMaturity: 0.8999 })).toBe(false);
  });

  it('un relevé non fini ne la rend jamais vraie', () => {
    for (const bad of [Number.NaN, Infinity, -Infinity]) {
      expect(spongeRinsedGently(condition, { spongeDirt: bad, filterMaturity: 1 })).toBe(false);
      expect(spongeRinsedGently(condition, { spongeDirt: 0, filterMaturity: bad })).toBe(false);
    }
  });

  it('bornes : encrassement dans [0, 1[, maturité dans ]0, 1]', () => {
    for (const ok of [
      { dirt: 0, maturity: 1 },
      { dirt: 0.99, maturity: 0.01 },
      { dirt: 0.1, maturity: 0.9 },
    ]) {
      expect(spongeRinseUnreachable(ok), JSON.stringify(ok)).toBeNull();
    }
    for (const bad of [
      { dirt: 1, maturity: 0.9 },
      { dirt: -0.1, maturity: 0.9 },
      { dirt: Number.NaN, maturity: 0.9 },
      { dirt: 0.1, maturity: 0 },
      { dirt: 0.1, maturity: 1.1 },
      { dirt: 0.1, maturity: Infinity },
    ]) {
      expect(spongeRinseUnreachable(bad), JSON.stringify(bad)).toMatch(/attendu \(reçu : /);
      expect(careUnreachable({ kind: 'sponge-clean-bacteria-kept', ...bad })).toBe(
        spongeRinseUnreachable(bad),
      );
    }
  });
});
