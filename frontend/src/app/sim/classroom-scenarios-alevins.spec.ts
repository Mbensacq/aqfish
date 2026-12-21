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
  FRY_BROOD_MINUTES,
  FRY_PLANTS_TO_ADD,
  FRY_POPULATION,
  FRY_SAVED_MINUTES,
  FRY_SCENARIO,
  FRY_START_BROOD,
  FRY_TO_SAVE,
} from './classroom-scenario-fry';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH, SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { addDecorItem, setDecorInPlace } from './decor-edit';
import { isFilterCycling } from './filter-maturation';
import { BROOD_PERIOD, FRY_GROWTH_TIME, isFemale, isFry } from './fry';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { countPlants } from './scenario-fact-counts';
import { broodAtStartInPlace, countFrySaved, FRY_SAVED_AGE } from './scenario-fry';
import { validateScenario } from './scenario-validation';
import type { SpeciesId } from './species';
import { waterQuality } from './water-quality';
import { advanceInPlace, changeWorldWaterInPlace, cloneWorld, feedInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Délai des tests qui font nager les poissons à pas fins (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

/** Intervalle entre deux relevés du scénario, en secondes simulées. */
const READ_EVERY = 30;

/** Pas fins par relevé : la prédation des alevins n'a lieu qu'au pas de nage complet. */
const STEPS_PER_READ = Math.round(READ_EVERY / SIM_DT);

/**
 * Durée simulée des parties, en secondes : un jour de jeu et quart (25 minutes de jeu), soit
 * quatre portées après le départ. Plus court que la séance (×4) pour tenir le délai sur la CI ; le
 * relevé du cycle 478 sur la séance entière (4 800 s) donne le même verdict.
 */
const RUN_SECONDS = 1500;

/** Emplacements des salvinias posées : réparties sur la longueur du bac, au milieu. */
const FLOATING_SPOTS: readonly (readonly [number, number])[] = [
  [-0.3, 0],
  [-0.1, 0.05],
  [0.1, -0.05],
  [0.3, 0],
];

/** Partie à pas fins : le bac, l'avancement et le plus grand nombre d'alevins sauvés vu. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
  bestSaved: number;
}

function startRun(): Run {
  const world = scenarioStartWorld(FRY_SCENARIO);
  return {
    world,
    progress: startScenario(FRY_SCENARIO, scenarioFacts(world)),
    bestSaved: 0,
  };
}

function observe(run: Run): void {
  const facts = scenarioFacts(run.world);
  run.bestSaved = Math.max(run.bestSaved, facts.fryAlive);
  run.progress = advanceScenario(FRY_SCENARIO, run.progress, facts);
}

/** « Fait » sur « Test de l'eau » au calendrier. */
function testWater(run: Run): void {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'waterTest',
    world.time,
  );
  observe(run);
}

/** Bouton « Nourrir » : quelques granulés au milieu du bac, mangés au fil des pas. */
function feed(run: Run): void {
  feedInPlace(run.world, 0, 0);
  observe(run);
}

/** Salvinias posées à l'éditeur de décor, aux `FLOATING_SPOTS`. */
function plantFloating(run: Run): void {
  const { world } = run;
  let decor = world.decor;
  for (const [x, z] of FLOATING_SPOTS) {
    const next = addDecorItem(decor, 'floating', { x, z }, world.seed, world.environment);
    if (next === null) {
      throw new Error(`pose refusée : salvinia en (${x}, ${z})`);
    }
    decor = next;
  }
  setDecorInPlace(world, decor);
  observe(run);
}

/**
 * Avance la partie jusqu'à `until` secondes de jeu, à pas fins, relevé toutes les `READ_EVERY`
 * secondes ; `each` est appelé avant chaque relevé (gestes de l'élève).
 */
function runUntil(run: Run, until: number, each: (time: number) => void = () => undefined): void {
  while (run.world.time < until) {
    each(run.world.time);
    advanceInPlace(run.world, STEPS_PER_READ);
    observe(run);
  }
}

/** Vrai si `time` (secondes) tombe au début d'un jour de jeu. */
function dayStart(time: number): boolean {
  return Math.round(time) % DEFAULT_DAY_LENGTH_SECONDS === 0;
}

describe('scénario « Les alevins cachés » (#1244)', () => {
  const start = scenarioStartWorld(FRY_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(FRY_SCENARIO, facts);

  it('valide, proposé vingt-deuxième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(FRY_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('alevins')).toBe(FRY_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-22)).toBe(FRY_SCENARIO);
    expect(FRY_SCENARIO.level).toBe('decouverte');
    expect(FRY_SCENARIO.durationMinutes).toBe(20);
    expect(FRY_SCENARIO.steps.map((step) => step.id)).toEqual([
      'observe',
      'plant',
      'feed',
      'check',
    ]);
    for (const step of FRY_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, eau bonne, sans plante, six guppys et une portée de huit alevins', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(waterQuality(start.water, start.environment)).toBe('bonne');
    expect(countPlants(start)).toBe(0);
    const adults = start.entities.filter((fish) => !isFry(fish));
    const fry = start.entities.filter(isFry);
    expect(adults.map((fish) => fish.species)).toEqual(
      Array<SpeciesId>(FRY_POPULATION[0].count).fill('guppy'),
    );
    expect(adults.filter((fish) => isFemale(fish, start.seed)).length).toBeGreaterThan(0);
    expect(fry).toHaveLength(FRY_START_BROOD);
    expect(fry.every((fish) => fish.species === 'guppy' && fish.growth === 0)).toBe(true);
    expect(facts.fryAlive).toBe(0);
  });

  it('textes : chiffres tirés des constantes du modèle', () => {
    expect(FRY_BROOD_MINUTES).toBe(BROOD_PERIOD / 60);
    expect(FRY_SAVED_AGE).toBe(FRY_GROWTH_TIME / 3);
    expect(FRY_SAVED_MINUTES).toBe(7);
    const [, plant, , check] = FRY_SCENARIO.steps;
    expect(plant.action).toContain(`au moins ${FRY_PLANTS_TO_ADD} salvinias`);
    expect(check.action).toContain(`au moins ${FRY_TO_SAVE} alevins`);
  });

  it(
    'mauvais geste : sans plantes, nourrir chaque jour et changer l’eau ne sauve aucun alevin',
    () => {
      const run = startRun();
      testWater(run);
      runUntil(run, RUN_SECONDS, (time) => {
        if (dayStart(time)) {
          feed(run);
        }
        if (Math.round(time) === 600) {
          changeWorldWaterInPlace(run.world);
        }
      });
      // Des portées sont nées (le bac en a vu, puis les adultes les ont mangées)…
      expect(run.world.nextFishId).toBeGreaterThan(FRY_POPULATION[0].count + FRY_START_BROOD);
      // … mais aucun alevin n'est devenu juvénile : la dernière consigne reste hors d'atteinte.
      expect(run.bestSaved).toBe(0);
      expect(run.progress.done).toBe(1);
    },
    LONG_TEST_MS,
  );

  it(
    'bon geste : tester l’eau, poser quatre salvinias, nourrir, puis trois alevins juvéniles',
    () => {
      const run = startRun();
      testWater(run);
      expect(run.progress.done).toBe(1);
      runUntil(run, 60);
      plantFloating(run);
      expect(countPlants(run.world)).toBe(FRY_PLANTS_TO_ADD);
      expect(run.progress.done).toBe(2);
      feed(run);
      expect(run.progress.done).toBe(3);
      runUntil(run, RUN_SECONDS, (time) => {
        if (dayStart(time)) {
          feed(run);
        }
      });
      expect(run.bestSaved).toBeGreaterThanOrEqual(FRY_TO_SAVE);
      expect(run.progress.done).toBe(FRY_SCENARIO.steps.length);
    },
    LONG_TEST_MS,
  );

  it('trois salvinias seulement : la consigne « planter » reste ouverte', () => {
    const run = startRun();
    testWater(run);
    const world = cloneWorld(run.world);
    let decor = world.decor;
    for (const [x, z] of FLOATING_SPOTS.slice(0, FRY_PLANTS_TO_ADD - 1)) {
      decor = addDecorItem(decor, 'floating', { x, z }, world.seed, world.environment) ?? decor;
    }
    setDecorInPlace(world, decor);
    const planted = advanceScenario(FRY_SCENARIO, run.progress, scenarioFacts(world));
    expect(countPlants(world)).toBe(FRY_PLANTS_TO_ADD - 1);
    expect(planted.done).toBe(1);
  });
});

describe('alevins sauvés et portée de départ (#1244)', () => {
  const fish = (growth: number | undefined, species: SpeciesId = 'guppy') => ({ species, growth });

  it('countFrySaved : juvéniles seulement, bornes comprises, ni adultes ni jeunes crevettes', () => {
    expect(countFrySaved([])).toBe(0);
    expect(countFrySaved([fish(undefined), fish(0), fish(FRY_SAVED_AGE - 0.001)])).toBe(0);
    expect(countFrySaved([fish(FRY_SAVED_AGE), fish(FRY_GROWTH_TIME - 1)])).toBe(2);
    expect(countFrySaved([fish(FRY_SAVED_AGE, 'cerise')])).toBe(0);
    expect(countFrySaved([fish(FRY_SAVED_AGE, 'platy'), fish(FRY_SAVED_AGE, 'molly')])).toBe(2);
    expect(countFrySaved([fish(Number.NaN), fish(Number.NEGATIVE_INFINITY)])).toBe(0);
  });

  it('broodAtStartInPlace : nombre nul, négatif ou non fini, aucun alevin', () => {
    for (const count of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
      const world = scenarioStartWorld({
        ...FRY_SCENARIO,
        start: { ...FRY_SCENARIO.start, fry: 0 },
      });
      const before = world.entities.length;
      expect(broodAtStartInPlace(world, count), String(count)).toBe(0);
      expect(world.entities).toHaveLength(before);
    }
  });

  it('broodAtStartInPlace : sans femelle vivipare, aucun alevin ; plafond du bac respecté', () => {
    const neons = scenarioStartWorld({
      ...FRY_SCENARIO,
      start: { ...FRY_SCENARIO.start, population: [{ species: 'neon', count: 6 }] },
    });
    expect(neons.entities.filter(isFry)).toHaveLength(0);
    expect(broodAtStartInPlace(neons, 5)).toBe(0);
    const crowded = scenarioStartWorld({
      ...FRY_SCENARIO,
      start: { ...FRY_SCENARIO.start, fry: MAX_TOTAL_FISH },
    });
    expect(crowded.entities.length).toBeLessThanOrEqual(MAX_TOTAL_FISH);
    expect(crowded.entities.filter(isFry).length).toBeLessThan(MAX_TOTAL_FISH);
    expect(validateScenario(FRY_SCENARIO)).toEqual({ ok: true });
  });

  it('même bac de départ à chaque lancement (aucun tirage ajouté)', () => {
    expect(scenarioStartWorld(FRY_SCENARIO)).toEqual(scenarioStartWorld(FRY_SCENARIO));
  });
});

describe('condition « fry-alive-at-least » (#1244)', () => {
  const start = scenarioStartWorld(FRY_SCENARIO);
  const base: ScenarioFacts = scenarioFacts(start);
  const progress = startScenario(FRY_SCENARIO, base);
  const at = (count: number): ScenarioCondition => ({ kind: 'fry-alive-at-least', count });

  it('vraie à partir du seuil, fausse en dessous', () => {
    expect(conditionMet(at(3), progress, { ...base, fryAlive: 2 })).toBe(false);
    expect(conditionMet(at(3), progress, { ...base, fryAlive: 3 })).toBe(true);
    expect(conditionMet(at(1), progress, { ...base, fryAlive: 0 })).toBe(false);
    expect(conditionMet(at(1), progress, { ...base, fryAlive: MAX_TOTAL_FISH })).toBe(true);
  });

  it('seuil entier dans [1, MAX_TOTAL_FISH], sinon inatteignable', () => {
    expect(unreachable(at(1))).toBeNull();
    expect(unreachable(at(MAX_TOTAL_FISH))).toBeNull();
    for (const count of [
      0,
      -1,
      2.5,
      MAX_TOTAL_FISH + 1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(unreachable(at(count)), String(count)).not.toBeNull();
    }
  });
});
