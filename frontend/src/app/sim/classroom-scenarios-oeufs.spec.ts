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
  NEWT_EGGS_SCENARIO,
  NEWT_HATCH_MINUTES,
  NEWT_SPAWN_HIGH,
  NEWT_SPAWN_LOW,
} from './classroom-scenario-newt-eggs';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { EGG_HATCH_TIME, MAX_EGGS, SPAWN_PERIOD, type Egg } from './eggs';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { scenarioCurveSeries } from './scenario-curve';
import { countPlants } from './scenario-fact-counts';
import { validateScenario } from './scenario-validation';
import { waterQuality } from './water-quality';
import { advanceInPlace, feedInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti : la durée de la séance à la vitesse ×4 que donnent les consignes. */
const ALLOWED = NEWT_EGGS_SCENARIO.durationMinutes * 60 * 4;

/**
 * Relevé de l'avancement toutes les `CHUNK` secondes simulées. La ponte n'a lieu qu'au pas fin
 * (`stepEggsInPlace`), absent du pas d'écosystème à gros pas : la partie suit la simulation
 * complète, par tranches de `CHUNK` secondes.
 */
const CHUNK = 10;

/** Premier repas : le temps de mesurer l'eau, au milieu de la première période de ponte. */
const FIRST_MEAL = 300;

/** Délai des tests qui simulent la séance au pas fin (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

/** Partie simulée au pas fin, relevée par tranches. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
  elapsed: number;
  /** Secondes avant le premier œuf ; `null` : aucun. */
  firstEggAt: number | null;
  /** Secondes avant que le premier œuf ait disparu (éclos) ; `null` : jamais. */
  hatchedAt: number | null;
  /** Œufs vus en même temps, au plus. */
  mostEggs: number;
  /** Secondes avant que toutes les consignes soient cochées ; `null` : jamais. */
  doneAt: number | null;
}

const newtEggs = (world: MutableWorld): readonly Egg[] =>
  (world.eggs ?? []).filter((egg) => egg.species === 'triton');

function startRun(): Run {
  const world = scenarioStartWorld(NEWT_EGGS_SCENARIO);
  const progress = startScenario(NEWT_EGGS_SCENARIO, scenarioFacts(world));
  return {
    world,
    progress,
    elapsed: 0,
    firstEggAt: null,
    hatchedAt: null,
    mostEggs: 0,
    doneAt: null,
  };
}

function follow(run: Run): void {
  run.progress = advanceScenario(NEWT_EGGS_SCENARIO, run.progress, scenarioFacts(run.world));
}

/** Test de l'eau noté maintenant au calendrier (bouton « Fait »). */
function noteWaterTest(run: Run): void {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(world.time),
    'waterTest',
    world.time,
  );
  follow(run);
}

/** Un clic sur l'eau à côté de chaque triton, comme le dit la consigne. */
function feedEachNewt(world: MutableWorld): void {
  for (const newt of world.entities) {
    feedInPlace(world, newt.x, newt.z);
  }
}

/**
 * Avance `run` jusqu'à `until` secondes ; `meals` : un repas par triton chaque jour de jeu, à
 * `mealAt` secondes dans la journée (multiple de `CHUNK`).
 */
function runFor(run: Run, until: number, meals: boolean, mealAt = FIRST_MEAL): void {
  const steps = Math.round(CHUNK / SIM_DT);
  while (run.elapsed < until) {
    if (meals && run.elapsed % DAY === mealAt) {
      feedEachNewt(run.world);
    }
    advanceInPlace(run.world, steps);
    run.elapsed += CHUNK;
    const eggs = newtEggs(run.world).length;
    run.mostEggs = Math.max(run.mostEggs, eggs);
    if (run.firstEggAt === null && eggs > 0) {
      run.firstEggAt = run.elapsed;
    }
    if (run.firstEggAt !== null && run.hatchedAt === null && eggs === 0) {
      run.hatchedAt = run.elapsed;
    }
    follow(run);
    if (run.doneAt === null && run.progress.done === NEWT_EGGS_SCENARIO.steps.length) {
      run.doneAt = run.elapsed;
    }
  }
}

describe('scénario « Les œufs du triton » (#1210)', () => {
  const start = scenarioStartWorld(NEWT_EGGS_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(NEWT_EGGS_SCENARIO, facts);

  it('valide, proposé trente et unième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(NEWT_EGGS_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('oeufs-triton')).toBe(NEWT_EGGS_SCENARIO);
    // Proposé juste avant « La canicule au bassin » (#1211) et « La nageoire qui s’effiloche »
    // (#1225), puis « Le velours n’est pas des points blancs » (#1226), ajoutés après lui.
    expect(CLASSROOM_SCENARIOS.at(-31)).toBe(NEWT_EGGS_SCENARIO);
    expect(NEWT_EGGS_SCENARIO.level).toBe('decouverte');
    expect(NEWT_EGGS_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'feed',
      'egg',
      'hatch',
    ]);
    for (const step of NEWT_EGGS_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    // La ponte dépend de la température : c'est elle que la courbe suit.
    expect(scenarioCurveSeries(NEWT_EGGS_SCENARIO)).toBe('temperature');
  });

  it('bac de départ : paludarium planté, un couple de tritons, filtre mûr, eau de ponte, sans œuf', () => {
    expect(start.environment).toBe('paludarium');
    expect(start.water.filter).toBe(1);
    expect(start.entities.map((animal) => animal.species)).toEqual(['triton', 'triton']);
    expect(countPlants(start)).toBeGreaterThan(0);
    expect(start.water.temperature).toBeGreaterThanOrEqual(NEWT_SPAWN_LOW);
    expect(start.water.temperature).toBeLessThanOrEqual(NEWT_SPAWN_HIGH);
    expect(waterQuality(start.water, start.environment)).toBe('bonne');
    expect(start.eggs).toBeUndefined();
    expect(facts.eggs).toBe(0);
  });

  it('textes : plage de ponte, incubation et durée tirées des constantes de la simulation', () => {
    expect([NEWT_SPAWN_LOW, NEWT_SPAWN_HIGH]).toEqual([15, 23]);
    expect(NEWT_HATCH_MINUTES).toBe(EGG_HATCH_TIME / 60);
    expect(NEWT_EGGS_SCENARIO.steps[0].why).toContain(
      `entre ${NEWT_SPAWN_LOW} et ${NEWT_SPAWN_HIGH} °C`,
    );
    expect(NEWT_EGGS_SCENARIO.steps[3].why).toContain(`${NEWT_HATCH_MINUTES} minutes`);
    expect(NEWT_EGGS_SCENARIO.steps[3].condition).toEqual({ kind: 'egg-hatched' });
    // Plus de durée en dur dans la consigne : l'éclosion se suit à toute heure (#1220).
    expect(NEWT_EGGS_SCENARIO.steps[3].action).not.toMatch(/jour|\d/);
  });
});

describe('condition « eggs-at-least » (#1210)', () => {
  const start = scenarioStartWorld(NEWT_EGGS_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(NEWT_EGGS_SCENARIO, facts);
  const withEggs = (eggs: number) => ({ ...facts, eggs });
  const atLeast = (count: number): ScenarioCondition => ({ kind: 'eggs-at-least', count });

  it('fausse juste en dessous du seuil, vraie dès qu’il est atteint', () => {
    expect(conditionMet(atLeast(1), progress, withEggs(0))).toBe(false);
    expect(conditionMet(atLeast(1), progress, withEggs(1))).toBe(true);
    expect(conditionMet(atLeast(3), progress, withEggs(2))).toBe(false);
    expect(conditionMet(atLeast(3), progress, withEggs(3))).toBe(true);
    expect(conditionMet(atLeast(MAX_EGGS), progress, withEggs(MAX_EGGS - 1))).toBe(false);
    expect(conditionMet(atLeast(MAX_EGGS), progress, withEggs(MAX_EGGS))).toBe(true);
  });

  it('atteignable aux bornes : un entier dans [1, MAX_EGGS], sinon refusée avec sa raison', () => {
    expect(unreachable(atLeast(1))).toBeNull();
    expect(unreachable(atLeast(MAX_EGGS))).toBeNull();
    for (const count of [0, -1, MAX_EGGS + 1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(unreachable(atLeast(count)), String(count)).toContain('nombre d’œufs');
    }
  });

  it('le relevé compte les œufs du bac, toutes espèces', () => {
    const world = scenarioStartWorld(NEWT_EGGS_SCENARIO);
    const egg: Egg = { species: 'triton', x: 0.3, y: 0.1, z: 0, age: 0, surface: 'plante' };
    world.eggs = [egg, { ...egg, species: 'corydora', surface: 'vitre' }];
    expect(scenarioFacts(world).eggs).toBe(2);
    world.eggs = [];
    expect(scenarioFacts(world).eggs).toBe(0);
  });
});

describe('condition « egg-hatched » (#1220)', () => {
  const start = scenarioStartWorld(NEWT_EGGS_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(NEWT_EGGS_SCENARIO, facts);
  const hatched: ScenarioCondition = { kind: 'egg-hatched' };
  const withEggs = (eggs: number) => ({ ...facts, eggs });

  it('fausse au départ, même des jours plus tard sans aucun œuf vu', () => {
    expect(progress.eggsSeen).toBeUndefined();
    expect(conditionMet(hatched, progress, facts)).toBe(false);
    const later = { ...facts, time: facts.time + 10 * DAY };
    expect(conditionMet(hatched, progress, later)).toBe(false);
  });

  it('fausse tant qu’un œuf est là, vraie quand il n’y en a plus après en avoir vu un', () => {
    const seen = { ...progress, eggsSeen: true };
    expect(conditionMet(hatched, seen, withEggs(1))).toBe(false);
    expect(conditionMet(hatched, seen, withEggs(MAX_EGGS))).toBe(false);
    expect(conditionMet(hatched, seen, withEggs(0))).toBe(true);
  });

  it('toujours atteignable, sans paramètre', () => {
    expect(unreachable(hatched)).toBeNull();
  });

  it('l’avancement note le premier œuf vu, sans nouvel objet quand rien ne change', () => {
    expect(advanceScenario(NEWT_EGGS_SCENARIO, progress, facts)).toBe(progress);
    const withEgg = advanceScenario(NEWT_EGGS_SCENARIO, progress, withEggs(1));
    expect(withEgg).not.toBe(progress);
    expect(withEgg.eggsSeen).toBe(true);
    expect(withEgg.done).toBe(0);
    expect(advanceScenario(NEWT_EGGS_SCENARIO, withEgg, withEggs(1))).toBe(withEgg);
    // Le souvenir reste quand l'œuf a éclos.
    expect(advanceScenario(NEWT_EGGS_SCENARIO, withEgg, facts).eggsSeen).toBe(true);
    // Un bac revenu en arrière repart de zéro, sans souvenir d'œuf.
    const back = { ...facts, time: facts.time - 1 };
    expect(advanceScenario(NEWT_EGGS_SCENARIO, withEgg, back).eggsSeen).toBeUndefined();
  });

  it('consigne de l’œuf et de l’éclosion jamais cochées au même relevé', () => {
    const atEgg = { ...progress, done: 2 };
    const found = advanceScenario(NEWT_EGGS_SCENARIO, atEgg, withEggs(1));
    expect(found.done).toBe(3);
    const gone = advanceScenario(NEWT_EGGS_SCENARIO, found, facts);
    expect(gone.done).toBe(NEWT_EGGS_SCENARIO.steps.length);
  });
});

describe('« Les œufs du triton » au pas fin : le repas fait pondre (#1210)', () => {
  it(
    'nourri près de chaque triton : un œuf dans une feuille, puis éclos sans larve, toutes les consignes cochées',
    () => {
      const run = startRun();
      noteWaterTest(run);
      runFor(run, ALLOWED, true);
      expect(run.firstEggAt).not.toBeNull();
      // Première ponte à la fin de la période du premier repas : large marge sur la séance.
      expect(run.firstEggAt!).toBeLessThanOrEqual(2 * SPAWN_PERIOD);
      expect(run.firstEggAt!).toBeLessThan(ALLOWED / 2);
      // L'œuf éclôt avant la ponte suivante : jamais deux à la fois, comme le dit le texte.
      expect(run.hatchedAt).not.toBeNull();
      expect(run.hatchedAt! - run.firstEggAt!).toBeLessThanOrEqual(EGG_HATCH_TIME + CHUNK);
      expect(run.mostEggs).toBe(1);
      expect(run.world.entities).toHaveLength(2);
      expect(run.progress.done).toBe(NEWT_EGGS_SCENARIO.steps.length);
    },
    LONG_TEST_MS,
  );

  it(
    'ponte tardive, après le premier jour : la dernière consigne attend l’éclosion (#1220)',
    () => {
      const run = startRun();
      noteWaterTest(run);
      // Premier repas en début de deuxième jour : œuf pondu bien après 1 jour de jeu.
      const lateMeal = FIRST_MEAL;
      runFor(run, DAY + lateMeal, false);
      expect(run.firstEggAt).toBeNull();
      runFor(run, ALLOWED, true, lateMeal);
      expect(run.firstEggAt).not.toBeNull();
      expect(run.firstEggAt!).toBeGreaterThan(DAY);
      expect(run.hatchedAt).not.toBeNull();
      expect(run.doneAt).not.toBeNull();
      // Cochée à l'éclosion, pas à la découverte de l'œuf.
      expect(run.doneAt!).toBeGreaterThan(run.firstEggAt!);
      expect(run.doneAt!).toBe(run.hatchedAt!);
    },
    LONG_TEST_MS,
  );

  it(
    'sans repas : aucun œuf de toute la séance, la consigne de l’œuf et la dernière ne se cochent pas',
    () => {
      const run = startRun();
      noteWaterTest(run);
      runFor(run, ALLOWED, false);
      expect(run.firstEggAt).toBeNull();
      expect(run.mostEggs).toBe(0);
      const egg = NEWT_EGGS_SCENARIO.steps[2].condition;
      expect(conditionMet(egg, run.progress, scenarioFacts(run.world))).toBe(false);
      expect(run.progress.done).toBe(1);
      expect(run.progress.done).toBeLessThan(NEWT_EGGS_SCENARIO.steps.length);
    },
    LONG_TEST_MS,
  );
});
