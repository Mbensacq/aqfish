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
  SHRIMP_CLUTCH_DAYS,
  SHRIMP_COLONY_FEMALES,
  SHRIMP_COLONY_MIN_BROOD,
  SHRIMP_COLONY_PLANTS,
  SHRIMP_COLONY_POPULATION,
  SHRIMP_COLONY_SCENARIO,
  SHRIMP_COLONY_START,
  SHRIMP_COLONY_TARGET,
} from './classroom-scenario-shrimp-colony';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { addDecorItem, setDecorInPlace } from './decor-edit';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { environmentWater } from './environment';
import { isFilterCycling } from './filter-maturation';
import { careUnreachable, isCareCondition } from './scenario-care-conditions';
import { countColonyShrimp, SHRIMP_COUNT_BOUNDS } from './scenario-shrimp-colony';
import { validateScenario } from './scenario-validation';
import {
  CLUTCH_PERIOD_SECONDS,
  isShrimpFemale,
  MAX_CLUTCH,
  MIN_CLUTCH,
  shrimpPlace,
} from './shrimp-colony';
import { waterLiters } from './water';
import { waterQuality } from './water-quality';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = SHRIMP_COLONY_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent un jour de jeu ou plus (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Emplacements des plantes posées : réparties sur la longueur du bac, au milieu. */
const PLANT_SPOTS: readonly (readonly [number, number])[] = [
  [-0.25, 0],
  [0, 0.05],
  [0.25, -0.05],
];

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(SHRIMP_COLONY_SCENARIO);
  return { world, progress: startScenario(SHRIMP_COLONY_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): void {
  run.progress = advanceScenario(SHRIMP_COLONY_SCENARIO, run.progress, scenarioFacts(run.world));
}

/** Plantes posées à l'éditeur de décor, aux `PLANT_SPOTS`. */
function plant(run: Run): void {
  const { world } = run;
  let decor = world.decor;
  for (const [x, z] of PLANT_SPOTS) {
    const next = addDecorItem(decor, 'tuft', { x, z }, world.seed, world.environment);
    if (next === null) {
      throw new Error(`pose refusée : plante en (${x}, ${z})`);
    }
    decor = next;
  }
  setDecorInPlace(world, decor);
  follow(run);
}

/** Repas du bouton « Nourrir » : le compteur de granulés avance (`docs/PIEGES.md`, cycle 445). */
function feed(run: Run): void {
  feedAnimalsInPlace(run.world);
  run.world.nextFoodId += 1;
  follow(run);
}

/**
 * Fait avancer `run` jusqu'à `until` secondes simulées par gros pas, relevé à chaque pas ; nourri
 * au début de chaque jour de jeu si `daily`.
 */
function runUntil(run: Run, until: number, daily: boolean): void {
  while (run.world.time < until) {
    if (daily && run.world.time > 0 && run.world.time % DAY < BIG_STEP) {
      feed(run);
    }
    advanceEcosystemInPlace(run.world, BIG_STEP);
    follow(run);
  }
}

/** Instantané neutre pour les tests de la condition seule. */
function factsWith(shrimp: number): ScenarioFacts {
  return { ...scenarioFacts(scenarioStartWorld(SHRIMP_COLONY_SCENARIO)), shrimp };
}

describe('scénario « La colonie de crevettes cerises » (#1262)', () => {
  const start = scenarioStartWorld(SHRIMP_COLONY_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(SHRIMP_COLONY_SCENARIO, facts);

  it('valide, proposé seizième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(SHRIMP_COLONY_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('colonie-crevettes')).toBe(SHRIMP_COLONY_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-16)).toBe(SHRIMP_COLONY_SCENARIO);
    expect(SHRIMP_COLONY_SCENARIO.level).toBe('decouverte');
    expect(SHRIMP_COLONY_SCENARIO.durationMinutes).toBe(15);
    expect(SHRIMP_COLONY_SCENARIO.steps.map((step) => step.id)).toEqual([
      'shelter',
      'feed',
      'hatch',
      'count',
    ]);
    for (const step of SHRIMP_COLONY_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    expect(SHRIMP_COLONY_SCENARIO.steps.map((step) => step.condition)).toEqual([
      { kind: 'plants-at-least', count: SHRIMP_COLONY_PLANTS },
      { kind: 'fed' },
      { kind: 'shrimp-count-at-least', count: SHRIMP_COLONY_START + 1 },
      { kind: 'shrimp-count-at-least', count: SHRIMP_COLONY_TARGET },
    ]);
  });

  it('bac de départ : tropical mûr à l’eau bonne, sans plantes, six crevettes adultes dont trois femelles', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(waterQuality(start.water, start.environment)).toBe('bonne');
    expect(facts.plants).toBe(0);
    expect(start.entities).toHaveLength(SHRIMP_COLONY_POPULATION[0].count);
    expect(start.entities.every((animal) => animal.species === 'cerise')).toBe(true);
    expect(start.entities.every((animal) => animal.growth === undefined)).toBe(true);
    expect(start.entities.filter(isShrimpFemale)).toHaveLength(SHRIMP_COLONY_FEMALES);
    expect(facts.shrimp).toBe(SHRIMP_COLONY_START);
    // Le bac a la place de la colonie visée : la place ne bloque pas les couvées.
    expect(shrimpPlace(waterLiters(environmentWater(start)))).toBeGreaterThanOrEqual(
      SHRIMP_COLONY_TARGET + SHRIMP_COLONY_FEMALES * MAX_CLUTCH,
    );
  });

  it('les valeurs des consignes sont celles des constantes', () => {
    const [shelter, , hatch, count] = SHRIMP_COLONY_SCENARIO.steps;
    expect(SHRIMP_COLONY_MIN_BROOD).toBe(SHRIMP_COLONY_FEMALES * MIN_CLUTCH);
    expect(SHRIMP_COLONY_TARGET).toBe(18);
    expect(SHRIMP_CLUTCH_DAYS).toBe(CLUTCH_PERIOD_SECONDS / DAY);
    expect(shelter.action).toContain(`au moins ${SHRIMP_COLONY_PLANTS} plantes`);
    expect(hatch.action).toContain(`plus de ${SHRIMP_COLONY_START}`);
    expect(hatch.why).toContain(`de ${MIN_CLUTCH} à ${MAX_CLUTCH} jeunes`);
    expect(count.title).toBe('Voir la colonie atteindre 18 crevettes');
    // Aucun chiffre dans les indices (règle de #1180).
    for (const step of SHRIMP_COLONY_SCENARIO.steps) {
      expect(step.hint, step.id).not.toMatch(/\d/);
    }
  });

  it(
    'bon geste : planter, nourrir chaque jour ; première couvée à la fin du jour, scénario fini dans la séance',
    () => {
      const run = startRun();
      plant(run);
      expect(run.progress.done).toBe(1);
      feed(run);
      expect(run.progress.done).toBe(2);
      runUntil(run, CLUTCH_PERIOD_SECONDS - BIG_STEP, true);
      // Avant la fin de la couvée, aucun jeune.
      expect(scenarioFacts(run.world).shrimp).toBe(SHRIMP_COLONY_START);
      expect(run.progress.done).toBe(2);
      runUntil(run, CLUTCH_PERIOD_SECONDS + BIG_STEP, true);
      expect(scenarioFacts(run.world).shrimp).toBeGreaterThanOrEqual(
        SHRIMP_COLONY_START + SHRIMP_COLONY_MIN_BROOD,
      );
      expect(run.progress.done).toBe(3);
      runUntil(run, ALLOWED, true);
      expect(run.progress.done).toBe(SHRIMP_COLONY_SCENARIO.steps.length);
      expect(scenarioFacts(run.world).shrimp).toBeGreaterThanOrEqual(SHRIMP_COLONY_TARGET);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : planter sans jamais nourrir ; aucune couvée, le scénario ne se termine pas',
    () => {
      const run = startRun();
      plant(run);
      runUntil(run, ALLOWED, false);
      const end = scenarioFacts(run.world);
      expect(end.shrimp).toBe(SHRIMP_COLONY_START);
      expect(run.progress.done).toBe(1);
      // Même la consigne de la première couvée resterait fausse : la colonie n'a pas grandi.
      const [, , hatch, count] = SHRIMP_COLONY_SCENARIO.steps;
      expect(conditionMet(hatch.condition, run.progress, end)).toBe(false);
      expect(conditionMet(count.condition, run.progress, end)).toBe(false);
    },
    LONG_TEST_MS,
  );

  it(
    'une seule couvée ne suffit pas : l’effectif visé demande la deuxième',
    () => {
      const run = startRun();
      plant(run);
      feed(run);
      runUntil(run, CLUTCH_PERIOD_SECONDS + BIG_STEP, false);
      const afterOne = scenarioFacts(run.world).shrimp;
      expect(afterOne).toBeGreaterThan(SHRIMP_COLONY_START);
      expect(afterOne).toBeLessThanOrEqual(
        SHRIMP_COLONY_START + SHRIMP_COLONY_FEMALES * MAX_CLUTCH,
      );
      expect(afterOne).toBeLessThan(SHRIMP_COLONY_TARGET);
      expect(run.progress.done).toBe(3);
    },
    LONG_TEST_MS,
  );
});

describe('condition « shrimp-count-at-least » (#1262)', () => {
  const progress = startScenario(SHRIMP_COLONY_SCENARIO, factsWith(0));

  it('compte les crevettes en colonie, adultes et jeunes, et elles seules', () => {
    expect(countColonyShrimp([])).toBe(0);
    expect(
      countColonyShrimp([
        { species: 'cerise' },
        { species: 'neon' },
        { species: 'cerise' },
        { species: 'neritine' },
        { species: 'otocinclus' },
      ]),
    ).toBe(2);
    const world = scenarioStartWorld(SHRIMP_COLONY_SCENARIO);
    const young = { ...world.entities[0], id: 999, growth: 0 };
    world.entities = [...world.entities, young];
    expect(scenarioFacts(world).shrimp).toBe(SHRIMP_COLONY_START + 1);
  });

  it('vraie au seuil et au-dessus, fausse en dessous', () => {
    const condition: ScenarioCondition = { kind: 'shrimp-count-at-least', count: 7 };
    expect(isCareCondition(condition)).toBe(true);
    expect(conditionMet(condition, progress, factsWith(6))).toBe(false);
    expect(conditionMet(condition, progress, factsWith(7))).toBe(true);
    expect(conditionMet(condition, progress, factsWith(MAX_TOTAL_FISH))).toBe(true);
    expect(conditionMet(condition, progress, factsWith(0))).toBe(false);
  });

  it('effectif non fini dans le relevé : jamais vraie', () => {
    const condition: ScenarioCondition = { kind: 'shrimp-count-at-least', count: 1 };
    for (const shrimp of [Number.NaN, Number.NEGATIVE_INFINITY]) {
      expect(conditionMet(condition, progress, factsWith(shrimp)), String(shrimp)).toBe(false);
    }
  });

  it('bornes : entier dans [1, MAX_TOTAL_FISH] ; 0, négatif, non entier, au-delà ou non fini refusés', () => {
    expect(SHRIMP_COUNT_BOUNDS).toEqual([1, MAX_TOTAL_FISH]);
    for (const count of [1, 18, MAX_TOTAL_FISH]) {
      expect(unreachable({ kind: 'shrimp-count-at-least', count }), String(count)).toBeNull();
    }
    for (const count of [
      0,
      -1,
      2.5,
      MAX_TOTAL_FISH + 1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      const reason = careUnreachable({ kind: 'shrimp-count-at-least', count });
      expect(reason, String(count)).toContain('crevettes de la colonie');
    }
  });
});
