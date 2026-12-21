// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { FEEDER_CAPACITY, hasFeeder, rationsDue, takeRationsInPlace } from './auto-feeder';
import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ClassroomScenario,
  type ScenarioProgress,
} from './classroom-scenario';
import { MAX_SCENARIO_DAYS } from './scenario-bounds';
import { validateScenario } from './scenario-validation';
import {
  VACATION_DAYS,
  VACATION_FEEDER_HOUR,
  VACATION_HUNGER_OBSERVATION,
  VACATION_HUNGER_PERCENT,
  VACATION_POPULATION,
  VACATION_SCENARIO,
} from './classroom-scenario-vacation';
import { classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_CLOCK, DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { scenarioCurveSeries } from './scenario-curve';
import { changeWaterInPlace, type MutableWaterState } from './water';
import { COMPOUND_THRESHOLDS } from './water-quality';
import { cloneWorld, refillWorldFeederInPlace, setWorldFeederInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Durée de l'absence, en secondes simulées. */
const ABSENCE = VACATION_DAYS * DEFAULT_DAY_LENGTH_SECONDS;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (40 minutes) à la vitesse ×4 que
 * donnent les consignes, soit huit jours de jeu.
 */
const ALLOWED = VACATION_SCENARIO.durationMinutes * 60 * 4;

/** Début du dernier jour de l'absence, en secondes simulées depuis le départ. */
const LAST_DAY = ABSENCE - DEFAULT_DAY_LENGTH_SECONDS;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Partie simulée à gros pas, sans nourrissage à la main. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
  elapsed: number;
  /** Faim moyenne la plus haute relevée pendant le dernier jour de l'absence, dans [0, 1]. */
  lastDayHunger: number;
  /** Ammoniaque la plus haute relevée pendant toute l'absence, en mg/L. */
  maxAmmonia: number;
}

function startRun(): Run {
  const world = scenarioStartWorld(VACATION_SCENARIO);
  const progress = startScenario(VACATION_SCENARIO, scenarioFacts(world));
  return { world, progress, elapsed: 0, lastDayHunger: 0, maxAmmonia: 0 };
}

function averageHunger(world: MutableWorld): number {
  const total = world.entities.reduce((sum, entity) => sum + entity.hunger, 0);
  return total / world.entities.length;
}

/**
 * Rations du distributeur dues pendant le pas, sur l'horloge par défaut (`rationsDue`, comme le
 * pas fin) : à gros pas, chacune est mangée d'un coup (`feedAnimalsInPlace`) et le compteur de
 * granulés avance comme au dépôt.
 */
function dropRations(world: MutableWorld, from: number, to: number): void {
  if (world.feeder === undefined) {
    return;
  }
  const due = rationsDue(DEFAULT_DAY_CLOCK, from, to, world.feeder.hours);
  const taken = takeRationsInPlace(world.feeder, due);
  for (let n = 0; n < taken; n++) {
    feedAnimalsInPlace(world);
    world.nextFoodId += 1;
  }
}

function stepRun(run: Run): void {
  const from = run.world.time;
  advanceEcosystemInPlace(run.world, BIG_STEP);
  dropRations(run.world, from, run.world.time);
  run.elapsed += BIG_STEP;
  if (run.elapsed > LAST_DAY && run.elapsed <= ABSENCE) {
    run.lastDayHunger = Math.max(run.lastDayHunger, averageHunger(run.world));
  }
  if (run.elapsed <= ABSENCE) {
    run.maxAmmonia = Math.max(run.maxAmmonia, run.world.water.ammonia);
  }
  run.progress = advanceScenario(VACATION_SCENARIO, run.progress, scenarioFacts(run.world));
}

function runUntil(run: Run, until: number): void {
  while (run.elapsed < until) {
    stepRun(run);
  }
}

/** Distributeur posé maintenant par le bouton du calendrier (une ration par jour). */
function installFeeder(run: Run): boolean {
  const ok = setWorldFeederInPlace(run.world, [VACATION_FEEDER_HOUR]);
  run.progress = advanceScenario(VACATION_SCENARIO, run.progress, scenarioFacts(run.world));
  return ok;
}

/** Tâche `task` notée maintenant au calendrier de `run`. */
function noteTask(run: Run, task: 'waterChange' | 'waterTest'): void {
  const { world } = run;
  world.maintenance = maintenanceDone(world.maintenance ?? initialMaintenance(0), task, world.time);
  run.progress = advanceScenario(VACATION_SCENARIO, run.progress, scenarioFacts(world));
}

/** Changement d'eau du bouton « Changer l'eau » (`changeWaterInPlace`), noté au calendrier. */
function changeWater(run: Run): void {
  changeWaterInPlace(run.world.water as MutableWaterState, run.world.environment);
  noteTask(run, 'waterChange');
}

describe('scénario « Partir en vacances » (#1176)', () => {
  const start = scenarioStartWorld(VACATION_SCENARIO);
  const progress = startScenario(VACATION_SCENARIO, scenarioFacts(start));

  it('valide, proposé, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(VACATION_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('partir-en-vacances')).toBe(VACATION_SCENARIO);
    expect(VACATION_SCENARIO.level).toBe('decouverte');
    expect(VACATION_SCENARIO.durationMinutes).toBe(40);
    expect(VACATION_SCENARIO.goal).not.toBe('');
    expect(VACATION_SCENARIO.steps.map((step) => step.id)).toEqual([
      'change',
      'feeder',
      'away',
      'test',
    ]);
    const facts = scenarioFacts(start);
    for (const step of VACATION_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, néons et guppys, sans distributeur, qui peut en recevoir un', () => {
    expect(start.environment).toBe('tropical');
    expect(hasFeeder(start.environment)).toBe(true);
    expect(VACATION_SCENARIO.start.newFilter).toBe(false);
    expect(start.feeder).toBeUndefined();
    expect(scenarioFacts(start).feederFilled).toBe(false);
    for (const { species, count } of VACATION_POPULATION) {
      expect(start.entities.filter((entity) => entity.species === species).length, species).toBe(
        count,
      );
    }
    expect(start.entities.length).toBe(12);
  });

  it('seuils nommés, cités tels quels dans les consignes', () => {
    expect(VACATION_DAYS).toBe(7);
    expect(VACATION_FEEDER_HOUR).toBe(9);
    expect(VACATION_HUNGER_OBSERVATION).toBe(0.8);
    expect(VACATION_HUNGER_PERCENT).toBe(80);
    const [change, feeder, away, test] = VACATION_SCENARIO.steps;
    expect(change.condition).toEqual({ kind: 'maintenance-done', task: 'waterChange' });
    expect(feeder.condition).toEqual({ kind: 'feeder-installed-and-filled' });
    expect(feeder.action).toContain('une ration par jour à 09:00');
    expect(feeder.why).toContain(`${FEEDER_CAPACITY} rations`);
    expect(away.condition).toEqual({ kind: 'days-elapsed-at-least', days: VACATION_DAYS });
    expect(away.action).toContain('après 7 jours de jeu');
    expect(away.why).toContain('dépasserait 80 %');
    expect(test.condition).toEqual({ kind: 'maintenance-done', task: 'waterTest' });
    expect(test.why).toContain(`sous ${COMPOUND_THRESHOLDS.ammonia.watch} mg/L`);
  });
});

describe('condition « distributeur posé et rempli » (#1176)', () => {
  const condition = { kind: 'feeder-installed-and-filled' } as const;

  it(
    'jamais vraie par le temps : une semaine sans distributeur la laisse fausse',
    () => {
      const run = startRun();
      changeWater(run);
      runUntil(run, ABSENCE);
      expect(run.world.feeder).toBeUndefined();
      expect(conditionMet(condition, run.progress, scenarioFacts(run.world))).toBe(false);
      // Consigne « Changer l'eau » faite, « Poser le distributeur » jamais.
      expect(run.progress.done).toBe(1);
    },
    LONG_TEST_MS,
  );

  it('vraie dès la pose (distributeur plein), fausse une fois vide, de nouveau vraie au remplissage', () => {
    const world = cloneWorld(scenarioStartWorld(VACATION_SCENARIO));
    const begun = startScenario(VACATION_SCENARIO, scenarioFacts(world));
    expect(setWorldFeederInPlace(world, [VACATION_FEEDER_HOUR])).toBe(true);
    expect(world.feeder?.stock).toBe(FEEDER_CAPACITY);
    expect(conditionMet(condition, begun, scenarioFacts(world))).toBe(true);
    takeRationsInPlace(world.feeder!, FEEDER_CAPACITY - 1);
    expect(conditionMet(condition, begun, scenarioFacts(world))).toBe(true);
    takeRationsInPlace(world.feeder!, 1);
    expect(conditionMet(condition, begun, scenarioFacts(world))).toBe(false);
    expect(refillWorldFeederInPlace(world)).toBe(true);
    expect(conditionMet(condition, begun, scenarioFacts(world))).toBe(true);
    expect(setWorldFeederInPlace(world, null)).toBe(true);
    expect(conditionMet(condition, begun, scenarioFacts(world))).toBe(false);
  });

  it('pose refusée dans un bac sans distributeur possible : la condition reste fausse', () => {
    const pond: ClassroomScenario = {
      ...VACATION_SCENARIO,
      start: { environment: 'bassin', newFilter: false },
    };
    const world = scenarioStartWorld(pond);
    expect(hasFeeder(world.environment)).toBe(false);
    expect(setWorldFeederInPlace(world, [VACATION_FEEDER_HOUR])).toBe(false);
    const begun = startScenario(pond, scenarioFacts(world));
    expect(conditionMet(condition, begun, scenarioFacts(world))).toBe(false);
  });
});

describe('condition « jours de jeu écoulés » (#1176)', () => {
  const begun = { startedAt: 600, foodAtStart: 0 };
  const condition = { kind: 'days-elapsed-at-least', days: 2 } as const;
  const at = (time: number) => ({
    ...scenarioFacts(scenarioStartWorld(VACATION_SCENARIO)),
    time,
  });

  it('compte depuis le début du scénario, à la durée de journée par défaut, borne comprise', () => {
    const end = 600 + 2 * DEFAULT_DAY_LENGTH_SECONDS;
    expect(conditionMet(condition, begun, at(600))).toBe(false);
    expect(conditionMet(condition, begun, at(end - 0.001))).toBe(false);
    expect(conditionMet(condition, begun, at(end))).toBe(true);
    expect(conditionMet(condition, begun, at(end * 10))).toBe(true);
  });

  it('validateScenario refuse un nombre de jours nul, fractionnaire, non fini ou trop grand', () => {
    for (const days of [0, -1, 1.5, Number.NaN, Infinity, MAX_SCENARIO_DAYS + 1]) {
      const bad: ClassroomScenario = {
        ...VACATION_SCENARIO,
        steps: [
          { ...VACATION_SCENARIO.steps[2], condition: { kind: 'days-elapsed-at-least', days } },
        ],
      };
      expect(validateScenario(bad), String(days)).toEqual({
        ok: false,
        error: `partir-en-vacances, away : impossible à atteindre, jours de jeu dans [1, ${MAX_SCENARIO_DAYS}] attendu (reçu : ${days})`,
      });
    }
    for (const days of [1, MAX_SCENARIO_DAYS]) {
      const good: ClassroomScenario = {
        ...VACATION_SCENARIO,
        steps: [
          { ...VACATION_SCENARIO.steps[2], condition: { kind: 'days-elapsed-at-least', days } },
        ],
      };
      expect(validateScenario(good), String(days)).toEqual({ ok: true });
    }
  });
});

describe('une semaine d’absence à gros pas (#1176)', () => {
  it(
    'avec le distributeur : consignes faites, faim sous le seuil le dernier jour, eau saine',
    () => {
      const run = startRun();
      runUntil(run, 60);
      expect(run.progress.done).toBe(0);
      changeWater(run);
      expect(run.progress.done).toBe(1);
      expect(installFeeder(run)).toBe(true);
      expect(run.progress.done).toBe(2);
      runUntil(run, ABSENCE - BIG_STEP);
      expect(run.progress.done).toBe(2);
      // La consigne « Partir une semaine » se coche au relevé de la fin de l'absence.
      runUntil(run, ABSENCE);
      expect(run.progress.done).toBe(3);
      noteTask(run, 'waterTest');
      expect(run.progress.done).toBe(VACATION_SCENARIO.steps.length);
      expect(run.elapsed).toBeLessThan(ALLOWED);
      expect(run.lastDayHunger).toBeGreaterThan(0.3);
      expect(run.lastDayHunger).toBeLessThan(VACATION_HUNGER_OBSERVATION);
      expect(run.maxAmmonia).toBeGreaterThan(0);
      expect(run.maxAmmonia).toBeLessThan(COMPOUND_THRESHOLDS.ammonia.watch);
      // Une ration par jour : la moitié de la réserve reste à la fin de la semaine.
      expect(run.world.feeder?.stock).toBe(FEEDER_CAPACITY - VACATION_DAYS);
      expect(run.world.entities.length).toBe(12);
    },
    LONG_TEST_MS,
  );

  it(
    'sans distributeur : la faim moyenne dépasse le seuil le dernier jour',
    () => {
      const run = startRun();
      changeWater(run);
      runUntil(run, ABSENCE);
      expect(run.lastDayHunger).toBeGreaterThan(VACATION_HUNGER_OBSERVATION);
      expect(run.progress.done).toBe(1);
    },
    LONG_TEST_MS,
  );

  it('la courbe du bilan suit l’ammoniaque, que les rations font monter', () => {
    expect(scenarioCurveSeries(VACATION_SCENARIO)).toBe('ammonia');
  });
});
