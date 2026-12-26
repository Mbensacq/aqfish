import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  DIET_DAYS,
  DIET_PREY_MEALS,
  DIET_RELIEF,
  DIET_RELIEF_PERCENT,
  DIET_SCENARIO,
  DIET_SPECIES,
  DIET_START_COUNT,
  DIET_START_DEFICIENCY,
  DIET_TARGET,
  DIET_TARGET_PERCENT,
  DIET_THRESHOLD_PERCENT,
} from './classroom-scenario-diet';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { DEFICIENCY_STEP, DEFICIENCY_THRESHOLD, isDeficient } from './food-deficiency';
import { dietOf, FOOD_KIND_INFO, FOOD_KINDS, type FoodKind } from './food-kind';
import { setPopulationInPlace } from './population';
import { careUnreachable } from './scenario-care-conditions';
import {
  DEFICIENCY_RELIEVED,
  deficiencyAtMost,
  deficiencyAtStartInPlace,
  deficiencyFacts,
  deficiencyUnreachable,
} from './scenario-deficiency';
import { validateScenario } from './scenario-validation';
import type { SpeciesId } from './species';
import { advanceInPlace, feedInPlace } from './world';
import type { MutableWorld } from './world-types';

/**
 * Délai des tests qui simulent des jours de jeu au pas fin (`docs/PIEGES.md`, tests longs) :
 * 31 à 65 s sur le runner (#1313) pour ~8 s en local, d'où 180 s, nettement au-dessus.
 */
const LONG_TEST_MS = 180_000;

/** Pas fins (`SIM_DT`) d'un tronçon de simulation : une minute de jeu. */
const CHUNK_STEPS = Math.round(60 / SIM_DT);

/** Repas par jour de jeu (matin et soir), et clics sur « Nourrir » à chaque repas. */
const MEALS_PER_DAY = 2;
const CLICKS_PER_MEAL = 2;

/** Durée de la séance à la vitesse ×4, en secondes de jeu (`durationMinutes`). */
const SESSION_GAME_SECONDS = DIET_SCENARIO.durationMinutes * 60 * 4;

const STEPS = DIET_SCENARIO.steps.length;

/** Partie simulée. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(DIET_SCENARIO);
  return { world, progress: startScenario(DIET_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(DIET_SCENARIO, run.progress, scenarioFacts(run.world));
  return run.progress.done;
}

/** Un repas : `CLICKS_PER_MEAL` clics sur « Nourrir » au centre du bac, nourriture `kind`. */
function meal(run: Run, kind: FoodKind): number {
  for (let click = 0; click < CLICKS_PER_MEAL; click++) {
    feedInPlace(run.world, 0, 0, kind);
  }
  return follow(run);
}

/**
 * Nourrit `run` de `kind` matin et soir pendant `days` jours de jeu, au pas fin, en suivant les
 * consignes chaque minute de jeu ; s'arrête au scénario terminé.
 */
function feedDays(run: Run, kind: FoodKind, days: number): void {
  const mealSeconds = DEFAULT_DAY_LENGTH_SECONDS / MEALS_PER_DAY;
  for (let m = 0; m < days * MEALS_PER_DAY && run.progress.done < STEPS; m++) {
    meal(run, kind);
    for (let s = 0; s < mealSeconds && run.progress.done < STEPS; s += 60) {
      advanceInPlace(run.world, CHUNK_STEPS);
      follow(run);
    }
  }
}

/** Carences des animaux de `species` dans `run`, 0 pour un champ absent. */
function deficienciesOf(run: Run, species: SpeciesId): number[] {
  return run.world.entities
    .filter((animal) => animal.species === species)
    .map((animal) => animal.deficiency ?? 0);
}

describe('scénario « Chacun son régime » (#1304)', () => {
  it('valide, proposé deuxième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(DIET_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('chacun-son-regime')).toBe(DIET_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-2)).toBe(DIET_SCENARIO);
    expect(DIET_SCENARIO.level).toBe('decouverte');
    expect(DIET_SCENARIO.durationMinutes).toBe(20);
    expect(DIET_SCENARIO.steps.map((step) => step.id)).toEqual(['read', 'relief', 'keep', 'check']);
    expect(DIET_SCENARIO.steps.map((step) => step.condition)).toEqual([
      { kind: 'fed' },
      { kind: 'deficiency-at-most', deficiency: DIET_RELIEF },
      { kind: 'days-elapsed-at-least', days: DIET_DAYS },
      { kind: 'deficiency-at-most', deficiency: DIET_TARGET },
    ]);
    const run = startRun();
    for (const step of DIET_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
      expect(unreachable(step.condition), step.id).toBeNull();
    }
  });

  it('seuils dérivés des constantes de la carence : 45 % puis 30 % visés, souffrance dès 50 %', () => {
    expect(DIET_RELIEF).toBeCloseTo(0.45, 12);
    expect(DIET_RELIEF).toBeLessThan(DEFICIENCY_THRESHOLD);
    expect(DIET_RELIEF).toBeGreaterThan(DIET_START_DEFICIENCY - DEFICIENCY_STEP);
    expect(DIET_RELIEF_PERCENT).toBe(45);
    expect(DIET_TARGET).toBe(DEFICIENCY_RELIEVED);
    expect(DEFICIENCY_RELIEVED).toBe(DEFICIENCY_THRESHOLD - DEFICIENCY_STEP);
    expect(DIET_TARGET_PERCENT).toBe(30);
    expect(DIET_THRESHOLD_PERCENT).toBe(50);
    expect(DIET_START_DEFICIENCY).toBeCloseTo(DIET_PREY_MEALS * DEFICIENCY_STEP, 12);
    expect(isDeficient(DIET_START_DEFICIENCY)).toBe(true);
    expect(isDeficient(DIET_TARGET)).toBe(false);
  });

  it('part d’un bac tropical mûr : six otocinclus herbivores, tous carencés, seuls', () => {
    const world = scenarioStartWorld(DIET_SCENARIO);
    expect(world.environment).toBe('tropical');
    expect(dietOf(DIET_SPECIES)).toBe('herbivore');
    expect(DIET_START_COUNT).toBe(6);
    expect(world.entities).toHaveLength(DIET_START_COUNT);
    for (const animal of world.entities) {
      expect(animal.species).toBe(DIET_SPECIES);
      expect(animal.deficiency).toBe(DIET_START_DEFICIENCY);
      expect(animal.deficiency).toBeGreaterThan(DEFICIENCY_THRESHOLD);
    }
    expect(scenarioFacts(world)).toMatchObject({
      herbivores: DIET_START_COUNT,
      worstDeficiency: DIET_START_DEFICIENCY,
    });
  });

  it(
    'pastilles végétales matin et soir, mangées au pas fin : terminé dans le temps de la séance',
    () => {
      const run = startRun();
      expect(meal(run, 'pastilles')).toBe(1);
      feedDays(run, 'pastilles', 4);
      expect(run.progress.done).toBe(STEPS);
      expect(run.world.time).toBeGreaterThanOrEqual(DIET_DAYS * DEFAULT_DAY_LENGTH_SECONDS);
      expect(run.world.time).toBeLessThanOrEqual(SESSION_GAME_SECONDS);
      const deficiencies = deficienciesOf(run, DIET_SPECIES);
      expect(deficiencies).toHaveLength(DIET_START_COUNT);
      for (const deficiency of deficiencies) {
        expect(deficiency).toBeLessThanOrEqual(DIET_TARGET);
      }
    },
    LONG_TEST_MS,
  );

  it(
    'proies congelées matin et soir : la carence monte, le scénario reste à la deuxième consigne',
    () => {
      expect(FOOD_KIND_INFO.proies.nutrition).toBe('animale');
      const run = startRun();
      expect(meal(run, 'proies')).toBe(1);
      feedDays(run, 'proies', DIET_DAYS + 1);
      expect(run.progress.done).toBe(1);
      const worst = scenarioFacts(run.world).worstDeficiency;
      expect(worst).toBeGreaterThan(DIET_START_DEFICIENCY);
      for (const deficiency of deficienciesOf(run, DIET_SPECIES)) {
        expect(deficiency).toBeGreaterThanOrEqual(DIET_START_DEFICIENCY);
      }
    },
    LONG_TEST_MS,
  );

  it('retirer les otocinclus ne remplit pas le relevé : aucun herbivore', () => {
    const run = startRun();
    const check = DIET_SCENARIO.steps[3].condition;
    setPopulationInPlace(run.world, DIET_SPECIES, 0);
    expect(scenarioFacts(run.world)).toMatchObject({ herbivores: 0, worstDeficiency: 0 });
    expect(conditionMet(check, run.progress, scenarioFacts(run.world))).toBe(false);
  });

  it('un herbivore sain ajouté à côté des carencés ne remplit pas le relevé', () => {
    for (const [species, count] of [
      [DIET_SPECIES, DIET_START_COUNT + 1],
      ['neritine', 1],
    ] as const) {
      const run = startRun();
      const check = DIET_SCENARIO.steps[3].condition;
      setPopulationInPlace(run.world, species, count);
      const healthy = run.world.entities.filter((animal) => animal.deficiency === undefined);
      expect(healthy, species).toHaveLength(1);
      expect(dietOf(healthy[0].species)).toBe('herbivore');
      expect(scenarioFacts(run.world).worstDeficiency).toBe(DIET_START_DEFICIENCY);
      expect(conditionMet(check, run.progress, scenarioFacts(run.world)), species).toBe(false);
    }
  });

  it('aucun titre de consigne ne nomme une nourriture : le titre ne souffle pas la réponse', () => {
    for (const step of DIET_SCENARIO.steps) {
      for (const word of ['pastille', 'proie', 'paillette', 'spiruline', 'légume']) {
        expect(step.title.toLowerCase(), step.id).not.toContain(word);
      }
    }
  });

  it('les textes ne donnent jamais les paillettes ni les flocons comme cause de carence', () => {
    const texts = [
      DIET_SCENARIO.goal,
      DIET_SCENARIO.conclusion,
      ...DIET_SCENARIO.steps.flatMap((step) => [step.action, step.why, step.hint ?? '']),
    ];
    for (const text of texts) {
      expect(text).not.toMatch(/(paillettes|flocons)[^.]*donnent/i);
    }
    expect(DIET_SCENARIO.steps[0].why).toContain('Seule la nourriture animale');
  });

  it('première consigne : n’importe quel repas la coche, et le texte le dit (#1316)', () => {
    for (const kind of FOOD_KINDS) {
      expect(meal(startRun(), kind), kind).toBe(1);
    }
    expect(DIET_SCENARIO.steps[0].action).toContain('Tout repas coche cette consigne');
  });

  it(
    'paillettes matin et soir : la carence se résorbe, mais au-delà de la séance (#1316)',
    () => {
      const run = startRun();
      feedDays(run, 'paillettes', 8);
      expect(run.progress.done).toBe(STEPS);
      expect(run.world.time).toBeGreaterThan(SESSION_GAME_SECONDS);
      expect(DIET_SCENARIO.steps[1].hint).toContain('plus lentement');
    },
    LONG_TEST_MS,
  );
});

describe('carence des herbivores : faits et condition (#1304)', () => {
  it('aucun animal ou aucun herbivore : zéro herbivore, carence 0', () => {
    expect(deficiencyFacts([])).toEqual({ herbivores: 0, worstDeficiency: 0 });
    expect(
      deficiencyFacts([{ species: 'neon', deficiency: 0.9 }, { species: 'otocinclus' }]),
    ).toEqual({ herbivores: 1, worstDeficiency: 0 });
  });

  it('retient la carence la plus forte ; un champ non fini reste le relevé', () => {
    expect(
      deficiencyFacts([
        { species: 'otocinclus', deficiency: 0.2 },
        { species: 'otocinclus', deficiency: 0.8 },
        { species: 'neritine', deficiency: 0.4 },
      ]),
    ).toEqual({ herbivores: 3, worstDeficiency: 0.8 });
    const nan = deficiencyFacts([
      { species: 'otocinclus', deficiency: Number.NaN },
      { species: 'otocinclus', deficiency: 0.4 },
    ]);
    expect(nan.herbivores).toBe(2);
    expect(nan.worstDeficiency).toBeNaN();
    expect(deficiencyAtMost(1, nan)).toBe(false);
    const infinite = deficiencyFacts([{ species: 'otocinclus', deficiency: Infinity }]);
    expect(infinite.worstDeficiency).toBe(Infinity);
    expect(deficiencyAtMost(0.99, infinite)).toBe(false);
  });

  it('condition : au moins un herbivore et la carence la plus forte au seuil au plus', () => {
    expect(deficiencyAtMost(0.3, { herbivores: 1, worstDeficiency: 0.3 })).toBe(true);
    expect(deficiencyAtMost(0, { herbivores: 2, worstDeficiency: 0 })).toBe(true);
    expect(deficiencyAtMost(0.3, { herbivores: 1, worstDeficiency: 0.30001 })).toBe(false);
    expect(deficiencyAtMost(0.3, { herbivores: 0, worstDeficiency: 0 })).toBe(false);
    expect(deficiencyAtMost(0.3, { herbivores: Number.NaN, worstDeficiency: 0 })).toBe(false);
  });

  it('seuil dans [0, 1[, sinon inatteignable ou toujours vrai', () => {
    for (const deficiency of [0, DEFICIENCY_RELIEVED, 0.999]) {
      expect(deficiencyUnreachable({ deficiency }), String(deficiency)).toBeNull();
      expect(careUnreachable({ kind: 'deficiency-at-most', deficiency })).toBeNull();
    }
    for (const deficiency of [-0.01, 1, 2, Number.NaN, Infinity, -Infinity]) {
      expect(deficiencyUnreachable({ deficiency }), String(deficiency)).not.toBeNull();
      expect(careUnreachable({ kind: 'deficiency-at-most', deficiency })).not.toBeNull();
    }
  });

  it('carence de départ : seulement les herbivores ; absente ou nulle, rien ne change', () => {
    const animals: { species: SpeciesId; deficiency?: number }[] = [
      { species: 'otocinclus' },
      { species: 'neon' },
      { species: 'neritine' },
    ];
    deficiencyAtStartInPlace(animals, undefined);
    deficiencyAtStartInPlace(animals, 0);
    expect(animals.every((animal) => !('deficiency' in animal))).toBe(true);
    deficiencyAtStartInPlace(animals, 0.6);
    expect(animals.map((animal) => animal.deficiency)).toEqual([0.6, undefined, 0.6]);
  });
});
