// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  FEEDER_CAPACITY,
  FEEDER_DEFAULT_HOURS,
  FEEDER_MAX_RATIONS_PER_DAY,
  createFeeder,
  rationsDue,
  takeRationsInPlace,
} from './auto-feeder';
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
  WEEKEND_FEEDER_DAYS,
  WEEKEND_FEEDER_MAX_RATIONS,
  WEEKEND_FEEDER_OVERDOSE_DAYS,
  WEEKEND_FEEDER_OVERDOSE_RATIONS,
  WEEKEND_FEEDER_POPULATION,
  WEEKEND_FEEDER_RESERVE,
  WEEKEND_FEEDER_SCENARIO,
} from './classroom-scenario-weekend-feeder';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_CLOCK, DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace } from './ecosystem-step';
import { careUnreachable } from './scenario-care-conditions';
import {
  feederRationsFacts,
  feederRationsMet,
  feederRationsUnreachable,
} from './scenario-feeder-rations';
import { validateScenario } from './scenario-validation';
import { advanceInPlace, refillWorldFeederInPlace, setWorldFeederInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = WEEKEND_FEEDER_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

/**
 * Délai du test qui simule deux jours de jeu au pas fin (~6 s en local) : au moins dix fois la
 * durée locale (`docs/PIEGES.md`, tests longs) ; 60 s ont été dépassées sur la CI (#1298).
 */
const FINE_STEP_TEST_MS = 120_000;

const STEPS = WEEKEND_FEEDER_SCENARIO.steps.length;
const CHECK = STEPS - 1;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(WEEKEND_FEEDER_SCENARIO);
  return { world, progress: startScenario(WEEKEND_FEEDER_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(WEEKEND_FEEDER_SCENARIO, run.progress, scenarioFacts(run.world));
  return run.progress.done;
}

/** « Poser un distributeur » du panneau Entretien : plein, une ration par jour à 9 h. */
function installFeeder(run: Run): number {
  expect(setWorldFeederInPlace(run.world, FEEDER_DEFAULT_HOURS[1])).toBe(true);
  return follow(run);
}

/** Réglage « Par jour » du distributeur : les heures proposées pour `count` rations. */
function setRations(run: Run, count: 1 | 2 | 3 | 4): number {
  expect(setWorldFeederInPlace(run.world, FEEDER_DEFAULT_HOURS[count])).toBe(true);
  return follow(run);
}

/**
 * Fait avancer `run` à gros pas pendant `limit` secondes au plus, ou jusqu'à la fin du scénario,
 * sans nourrir à la main : le distributeur lâche les rations dues sur l'horloge par défaut
 * (`rationsDue`, comme le pas fin), qui sortent de sa réserve. Renvoie le temps écoulé.
 */
function runFor(run: Run, limit: number): number {
  let elapsed = 0;
  while (run.progress.done < STEPS && elapsed < limit) {
    const from = run.world.time;
    advanceEcosystemInPlace(run.world, BIG_STEP);
    const feeder = run.world.feeder;
    if (feeder !== undefined) {
      const taken = takeRationsInPlace(
        feeder,
        rationsDue(DEFAULT_DAY_CLOCK, from, run.world.time, feeder.hours),
      );
      run.world.nextFoodId += taken;
    }
    elapsed += BIG_STEP;
    follow(run);
  }
  return elapsed;
}

describe('scénario « Le distributeur qui part en week-end » (#1289)', () => {
  it('valide, proposé septième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(WEEKEND_FEEDER_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('distributeur-week-end')).toBe(WEEKEND_FEEDER_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-7)).toBe(WEEKEND_FEEDER_SCENARIO);
    expect(WEEKEND_FEEDER_SCENARIO.level).toBe('decouverte');
    expect(WEEKEND_FEEDER_SCENARIO.durationMinutes).toBe(20);
    expect(WEEKEND_FEEDER_SCENARIO.steps.map((step) => step.id)).toEqual([
      'feeder',
      'rations',
      'away',
      'check',
    ]);
    const facts = scenarioFacts(scenarioStartWorld(WEEKEND_FEEDER_SCENARIO));
    const progress = startScenario(WEEKEND_FEEDER_SCENARIO, facts);
    for (const step of WEEKEND_FEEDER_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('ne double pas « Partir en vacances » : autre durée, autre consigne finale', () => {
    const vacation = classroomScenarioById('partir-en-vacances');
    expect(vacation).toBeDefined();
    const kinds = (steps: readonly { condition: ScenarioCondition }[]) =>
      steps.map((step) => step.condition.kind);
    expect(kinds(vacation!.steps)).not.toContain('feeder-rations-at-most');
    expect(kinds(WEEKEND_FEEDER_SCENARIO.steps)).toEqual([
      'feeder-installed-and-filled',
      'feeder-rations-at-most',
      'days-elapsed-at-least',
      'feeder-rations-at-most',
    ]);
  });

  it('bac de départ : tropical mûr, huit néons et quatre platys, aucun distributeur', () => {
    const world = scenarioStartWorld(WEEKEND_FEEDER_SCENARIO);
    expect(world.environment).toBe('tropical');
    expect(world.feeder).toBeUndefined();
    for (const { species, count } of WEEKEND_FEEDER_POPULATION) {
      expect(world.entities.filter((animal) => animal.species === species)).toHaveLength(count);
    }
    expect(world.entities).toHaveLength(12);
    const facts = scenarioFacts(world);
    expect(facts.feederRations).toBe(0);
    expect(facts.feederStock).toBe(0);
    expect(facts.feederFilled).toBe(false);
  });

  it('valeurs des consignes : deux rations au plus, six en réserve, quatre vident en 3,5 jours', () => {
    expect(WEEKEND_FEEDER_DAYS).toBe(3);
    expect(WEEKEND_FEEDER_MAX_RATIONS).toBe(2);
    expect(WEEKEND_FEEDER_OVERDOSE_RATIONS).toBe(FEEDER_MAX_RATIONS_PER_DAY);
    expect(WEEKEND_FEEDER_RESERVE).toBe(6);
    expect(WEEKEND_FEEDER_OVERDOSE_DAYS).toBe(3.5);
    for (const step of WEEKEND_FEEDER_SCENARIO.steps) {
      expect(unreachable(step.condition), step.id).toBeNull();
    }
  });

  it(
    'bon geste : distributeur posé, une puis deux rations, trois jours, réserve gardée',
    () => {
      const run = startRun();
      expect(installFeeder(run)).toBe(2);
      expect(setRations(run, 2)).toBe(2);
      const elapsed = runFor(run, ALLOWED);
      expect(run.progress.done).toBe(STEPS);
      expect(elapsed).toBeGreaterThanOrEqual(WEEKEND_FEEDER_DAYS * DAY);
      expect(elapsed).toBeLessThan(ALLOWED);
      const stock = run.world.feeder!.stock;
      expect(stock).toBeGreaterThanOrEqual(7);
      expect(stock).toBeLessThanOrEqual(8);
    },
    LONG_TEST_MS,
  );

  it(
    'une seule ration par jour termine aussi le scénario',
    () => {
      const run = startRun();
      expect(installFeeder(run)).toBe(2);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(STEPS);
      expect(run.world.feeder!.stock).toBeGreaterThanOrEqual(FEEDER_CAPACITY - 4);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : posé, puis réglé sur quatre rations par jour, la vérification reste fausse',
    () => {
      const run = startRun();
      // Posé à une ration par jour, le distributeur coche les deux premières consignes.
      expect(installFeeder(run)).toBe(2);
      expect(setRations(run, 4)).toBe(2);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(CHECK);
      expect(run.world.feeder!.stock).toBeLessThanOrEqual(2);
    },
    LONG_TEST_MS,
  );

  it('réglé sur quatre rations dès la pose : la consigne de réglage reste fausse', () => {
    const run = startRun();
    expect(setWorldFeederInPlace(run.world, FEEDER_DEFAULT_HOURS[4])).toBe(true);
    expect(follow(run)).toBe(1);
  });

  it(
    'deux rations puis quatre : la vérification reste fausse',
    () => {
      const run = startRun();
      installFeeder(run);
      expect(setRations(run, 2)).toBe(2);
      expect(setRations(run, 4)).toBe(2);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(CHECK);
      expect(run.world.feeder!.stock).toBeLessThan(WEEKEND_FEEDER_RESERVE);
    },
    LONG_TEST_MS,
  );

  it(
    'trois rations par jour : au-dessus du réglage conseillé, réserve sous le seuil',
    () => {
      const run = startRun();
      installFeeder(run);
      expect(setRations(run, 3)).toBe(2);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(CHECK);
      expect(run.world.feeder!.stock).toBeLessThan(WEEKEND_FEEDER_RESERVE);
    },
    LONG_TEST_MS,
  );

  it(
    'les granulés en trop pourrissent : plus d’ammoniaque à quatre rations qu’à deux (pas fin)',
    () => {
      const ammoniaAfterOneDay = (count: 2 | 4): number => {
        const world = scenarioStartWorld(WEEKEND_FEEDER_SCENARIO);
        expect(setWorldFeederInPlace(world, FEEDER_DEFAULT_HOURS[count])).toBe(true);
        advanceInPlace(world, DAY * 60, DEFAULT_DAY_CLOCK);
        expect(world.feeder!.stock).toBe(FEEDER_CAPACITY - count);
        return world.water.ammonia;
      };
      expect(ammoniaAfterOneDay(4)).toBeGreaterThan(ammoniaAfterOneDay(2));
    },
    FINE_STEP_TEST_MS,
  );
});

describe('condition « feeder-rations-at-most » (#1289)', () => {
  const condition = { rations: 2, stock: 6 };

  it('faits : aucun distributeur, 0 et 0 ; sinon heures et réserve', () => {
    expect(feederRationsFacts(undefined)).toEqual({ feederRations: 0, feederStock: 0 });
    expect(feederRationsFacts(createFeeder([8, 20]))).toEqual({
      feederRations: 2,
      feederStock: FEEDER_CAPACITY,
    });
    expect(feederRationsFacts({ hours: [9], stock: 0 })).toEqual({
      feederRations: 1,
      feederStock: 0,
    });
  });

  it('vraie aux bornes exactes, fausse juste au-delà', () => {
    expect(feederRationsMet(condition, { feederRations: 2, feederStock: 6 })).toBe(true);
    expect(feederRationsMet(condition, { feederRations: 1, feederStock: 6 })).toBe(true);
    expect(feederRationsMet(condition, { feederRations: 3, feederStock: 6 })).toBe(false);
    expect(feederRationsMet(condition, { feederRations: 2, feederStock: 5 })).toBe(false);
    expect(feederRationsMet(condition, { feederRations: 0, feederStock: 14 })).toBe(false);
  });

  it('relevé non fini : jamais vraie', () => {
    for (const value of [Number.NaN, Infinity, -Infinity]) {
      expect(feederRationsMet(condition, { feederRations: value, feederStock: 6 })).toBe(false);
      expect(feederRationsMet(condition, { feederRations: 1, feederStock: value })).toBe(false);
    }
  });

  it('distributeur vide : fausse même au seuil de réserve le plus bas', () => {
    expect(feederRationsMet({ rations: 2, stock: 1 }, { feederRations: 1, feederStock: 0 })).toBe(
      false,
    );
  });

  it('bornes : rations entières dans [1, 3], réserve entière dans [1, 14]', () => {
    for (const ok of [
      { rations: 1, stock: 1 },
      { rations: 3, stock: FEEDER_CAPACITY },
    ]) {
      expect(feederRationsUnreachable(ok), JSON.stringify(ok)).toBeNull();
    }
    for (const bad of [
      { rations: 0, stock: 6 },
      { rations: FEEDER_MAX_RATIONS_PER_DAY, stock: 6 },
      { rations: 1.5, stock: 6 },
      { rations: Number.NaN, stock: 6 },
      { rations: 2, stock: 0 },
      { rations: 2, stock: FEEDER_CAPACITY + 1 },
      { rations: 2, stock: 2.5 },
      { rations: 2, stock: Infinity },
    ]) {
      expect(feederRationsUnreachable(bad), JSON.stringify(bad)).not.toBeNull();
      expect(
        careUnreachable({ kind: 'feeder-rations-at-most', ...bad }),
        JSON.stringify(bad),
      ).not.toBeNull();
    }
  });

  it('remplir le distributeur rend la réserve, pas le bon réglage', () => {
    const world = scenarioStartWorld(WEEKEND_FEEDER_SCENARIO);
    setWorldFeederInPlace(world, FEEDER_DEFAULT_HOURS[4]);
    (world.feeder as { stock: number }).stock = 1;
    expect(refillWorldFeederInPlace(world)).toBe(true);
    const facts = scenarioFacts(world);
    expect(facts.feederStock).toBe(FEEDER_CAPACITY);
    expect(feederRationsMet(condition, facts)).toBe(false);
  });
});
