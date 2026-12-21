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
  type ScenarioFacts,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  SLUDGE_CLEAN_SPONGE,
  SLUDGE_POPULATION,
  SLUDGE_SCENARIO,
  SLUDGE_START_AMMONIA,
  SLUDGE_START_DEPOSITS,
  SLUDGE_START_SPONGE,
  SLUDGE_TAP_LOSS_PERCENT,
  SLUDGE_TARGET_AMMONIA,
} from './classroom-scenario-sludge';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { environmentWater } from './environment';
import { isFilterCycling } from './filter-maturation';
import { TAP_RINSE_LOSS } from './filter-rinse';
import { FOOD_PER_DROP, isLanded, MAX_FOOD } from './food';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { careUnreachable, isCareCondition } from './scenario-care-conditions';
import { countSludge, SLUDGE_COUNT_BOUNDS } from './scenario-sludge';
import { validateScenario } from './scenario-validation';
import {
  advanceInPlace,
  cloneWorld,
  feedInPlace,
  rinseWorldFilterInPlace,
  siphonWorldInPlace,
} from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = SLUDGE_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Pas fins (`SIM_DT`) pour laisser pourrir les dépôts : 45 secondes de jeu, au-delà des 30 au sol. */
const ROT_STEPS = 60 * 45;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(SLUDGE_SCENARIO);
  return { world, progress: startScenario(SLUDGE_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(SLUDGE_SCENARIO, run.progress, scenarioFacts(run.world));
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
}

/** Rayons verticaux, un au-dessus de chaque granulé : un passage de siphon sur tout le sol. */
function siphonEverything(world: MutableWorld): number {
  const top = environmentWater(world).maxY + 1;
  const rays = world.food.map((pellet) => ({
    origin: [pellet.x, top, pellet.z] as const,
    direction: [0, -1, 0] as const,
  }));
  return siphonWorldInPlace(world, rays).food;
}

/**
 * Fait avancer `run` à gros pas jusqu'à la fin de la consigne `index` ou `limit` secondes, une
 * petite ration au début de chaque jour de jeu ; renvoie le temps écoulé (`limit` si non validée).
 */
function secondsUntilDone(run: Run, index: number, limit: number): number {
  let elapsed = 0;
  while (run.progress.done <= index && elapsed < limit) {
    if (run.world.time % DAY < BIG_STEP) {
      feedAnimalsInPlace(run.world);
    }
    advanceEcosystemInPlace(run.world, BIG_STEP);
    elapsed += BIG_STEP;
    follow(run);
  }
  return elapsed;
}

/** Instantané neutre pour les tests de la condition seule. */
function factsWith(sludge: number): ScenarioFacts {
  return { ...scenarioFacts(scenarioStartWorld(SLUDGE_SCENARIO)), sludge };
}

const CHECK = SLUDGE_SCENARIO.steps.length - 1;

describe('scénario « Le bac qui se bouche, le siphon qui sauve » (#1263)', () => {
  it('valide, proposé quinzième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(SLUDGE_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('bac-bouche')).toBe(SLUDGE_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-15)).toBe(SLUDGE_SCENARIO);
    expect(SLUDGE_SCENARIO.level).toBe('intermediaire');
    expect(SLUDGE_SCENARIO.durationMinutes).toBe(15);
    expect(SLUDGE_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'siphon',
      'rinse',
      'check',
    ]);
    const run = startRun();
    expect(run.progress.done).toBe(0);
    for (const step of SLUDGE_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
    }
  });

  it('bac de départ : huit néons, dépôts posés au fond, éponge encrassée, ammoniaque au seuil', () => {
    const { world } = startRun();
    expect(world.entities).toHaveLength(SLUDGE_POPULATION[0].count);
    expect(world.entities.every((animal) => animal.species === 'neon')).toBe(true);
    expect(SLUDGE_START_DEPOSITS).toBe(8 * FOOD_PER_DROP);
    expect(world.food).toHaveLength(SLUDGE_START_DEPOSITS);
    expect(world.food.every(isLanded)).toBe(true);
    const facts = scenarioFacts(world);
    expect(facts.sludge).toBe(SLUDGE_START_DEPOSITS);
    expect(facts.spongeDirt).toBe(SLUDGE_START_SPONGE);
    expect(world.water.ammonia).toBe(SLUDGE_START_AMMONIA);
    expect(isFilterCycling(world.water)).toBe(false);
    expect(SLUDGE_TAP_LOSS_PERCENT).toBe(Math.round(TAP_RINSE_LOSS * 100));
  });

  it(
    'dans l’ordre : mesure, siphon, rinçage dans l’eau du bac, l’ammoniaque retombe à temps',
    { timeout: LONG_TEST_MS },
    () => {
      const run = startRun();
      expect(follow(run)).toBe(0);

      testWater(run);
      expect(follow(run)).toBe(1);

      expect(siphonEverything(run.world)).toBe(SLUDGE_START_DEPOSITS);
      expect(scenarioFacts(run.world).sludge).toBe(0);
      expect(follow(run)).toBe(2);

      rinseWorldFilterInPlace(run.world, 'bac');
      expect(scenarioFacts(run.world).spongeDirt).toBeLessThanOrEqual(SLUDGE_CLEAN_SPONGE);
      expect(run.world.water.filter).toBe(1);
      expect(run.world.water.ammonia).toBeGreaterThan(SLUDGE_TARGET_AMMONIA);
      expect(follow(run)).toBe(3);

      expect(secondsUntilDone(run, CHECK, ALLOWED)).toBeLessThan(ALLOWED);
      expect(run.progress.done).toBe(SLUDGE_SCENARIO.steps.length);
      expect(run.world.water.ammonia).toBeLessThanOrEqual(SLUDGE_TARGET_AMMONIA);
    },
  );

  it(
    'le mauvais geste : éponge rincée d’abord, au robinet ; la vérification reste fausse',
    { timeout: LONG_TEST_MS },
    () => {
      const run = startRun();
      testWater(run);
      // Pas encore d'eau du bac retirée : l'éponge part au robinet, avant le siphon.
      rinseWorldFilterInPlace(run.world, 'robinet');
      expect(run.world.water.filter).toBeCloseTo(1 - TAP_RINSE_LOSS, 12);
      expect(isFilterCycling(run.world.water)).toBe(true);
      // Le siphon ne vient qu'ensuite : l'ordre des consignes ne coche le rinçage qu'après lui.
      expect(follow(run)).toBe(1);
      siphonEverything(run.world);
      expect(follow(run)).toBe(3);

      expect(secondsUntilDone(run, CHECK, ALLOWED)).toBe(ALLOWED);
      expect(run.progress.done).toBe(CHECK);
      expect(run.world.water.ammonia).toBeGreaterThan(SLUDGE_TARGET_AMMONIA);
    },
  );

  it(
    'sans rinçage : l’éponge reste bouchée, ni le rinçage ni la vérification ne se cochent',
    { timeout: LONG_TEST_MS },
    () => {
      const run = startRun();
      testWater(run);
      siphonEverything(run.world);
      expect(follow(run)).toBe(2);
      secondsUntilDone(run, CHECK, ALLOWED);
      expect(run.progress.done).toBe(2);
      expect(run.world.water.spongeDirt).toBeGreaterThan(SLUDGE_START_SPONGE);
      expect(run.world.water.ammonia).toBeGreaterThan(SLUDGE_TARGET_AMMONIA);
    },
  );

  it(
    'dépôts laissés au fond : ils pourrissent, l’ammoniaque monte et la vérification tarde',
    { timeout: LONG_TEST_MS },
    () => {
      const siphoned = startRun();
      testWater(siphoned);
      siphonEverything(siphoned.world);
      rinseWorldFilterInPlace(siphoned.world, 'bac');
      expect(follow(siphoned)).toBe(3);

      const rotted = startRun();
      testWater(rotted);
      rinseWorldFilterInPlace(rotted.world, 'bac');
      const before = rotted.world.water.ammonia;
      advanceInPlace(rotted.world, ROT_STEPS);
      // Les dépôts ont disparu en pourrissant : la consigne du fond se coche, mais l'eau a payé.
      expect(countSludge(rotted.world.food)).toBe(0);
      expect(rotted.world.water.ammonia).toBeGreaterThan(before + 0.5);
      expect(follow(rotted)).toBe(3);

      const quick = secondsUntilDone(siphoned, CHECK, ALLOWED);
      const late = secondsUntilDone(rotted, CHECK, ALLOWED);
      expect(quick).toBeLessThan(ALLOWED);
      expect(late).toBeGreaterThan(quick);
    },
  );
});

describe('condition « sludge-at-most » (#1263)', () => {
  it('compte les granulés posés au fond, pas ceux qui flottent ou coulent encore', () => {
    const world = scenarioStartWorld(SLUDGE_SCENARIO);
    expect(countSludge(world.food)).toBe(SLUDGE_START_DEPOSITS);
    expect(countSludge([])).toBe(0);
    const fresh = cloneWorld(world);
    fresh.food = [];
    feedInPlace(fresh, 0, 0);
    expect(fresh.food.length).toBeGreaterThan(0);
    expect(countSludge(fresh.food)).toBe(0);
    expect(scenarioFacts(fresh).sludge).toBe(0);
    expect(scenarioFacts(fresh).leftoverFood).toBe(fresh.food.length);
  });

  it('au plus `count` : bornes incluses, fausse au-dessus', () => {
    const at = (count: number, sludge: number) =>
      conditionMet({ kind: 'sludge-at-most', count }, startRun().progress, factsWith(sludge));
    expect(at(0, 0)).toBe(true);
    expect(at(0, 1)).toBe(false);
    expect(at(3, 3)).toBe(true);
    expect(at(3, 4)).toBe(false);
    expect(at(MAX_FOOD - 1, MAX_FOOD - 1)).toBe(true);
    expect(at(MAX_FOOD - 1, MAX_FOOD)).toBe(false);
  });

  it('un relevé non fini ne la rend jamais vraie', () => {
    const condition: ScenarioCondition = { kind: 'sludge-at-most', count: MAX_FOOD - 1 };
    for (const sludge of [Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(conditionMet(condition, startRun().progress, factsWith(sludge)), String(sludge)).toBe(
        false,
      );
    }
  });

  it('seuil entier dans [0, MAX_FOOD − 1] ; hors bornes, non entier ou non fini : inatteignable', () => {
    expect(SLUDGE_COUNT_BOUNDS).toEqual([0, MAX_FOOD - 1]);
    for (const count of [0, 1, MAX_FOOD - 1]) {
      const condition: ScenarioCondition = { kind: 'sludge-at-most', count };
      expect(isCareCondition(condition)).toBe(true);
      expect(unreachable(condition), String(count)).toBeNull();
    }
    for (const count of [-1, 0.5, MAX_FOOD, Number.NaN, Number.POSITIVE_INFINITY]) {
      const condition = { kind: 'sludge-at-most', count } as const;
      expect(careUnreachable(condition), String(count)).not.toBeNull();
      expect(unreachable(condition), String(count)).not.toBeNull();
    }
  });
});
