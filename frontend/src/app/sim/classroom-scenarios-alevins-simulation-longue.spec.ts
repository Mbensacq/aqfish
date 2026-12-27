// Simulations longues de `classroom-scenarios-alevins.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  FRY_PLANTS_TO_ADD,
  FRY_POPULATION,
  FRY_SCENARIO,
  FRY_START_BROOD,
  FRY_TO_SAVE,
} from './classroom-scenario-fry';
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { addDecorItem, setDecorInPlace } from './decor-edit';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { countPlants } from './scenario-fact-counts';
import { advanceInPlace, changeWorldWaterInPlace, feedInPlace } from './world';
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
});
