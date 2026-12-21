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
  FUNGUS_CHANGE_PERCENT,
  FUNGUS_POPULATION,
  FUNGUS_SCENARIO,
  FUNGUS_START_NITRITE,
  FUNGUS_START_SICK,
  FUNGUS_TARGET_NITRITE,
} from './classroom-scenario-fungus';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { FIN_ROT_NITRITE, finRotCauses } from './fin-rot';
import { isFilterCycling } from './filter-maturation';
import {
  FUNGUS_ADVANCED_AT,
  FUNGUS_CURE_DAYS,
  FUNGUS_MAX,
  FUNGUS_VISIBLE_AT,
  type FungusSubject,
} from './fungus';
import { initialMaintenance, maintenanceDone, type MaintenanceTask } from './maintenance';
import { cottonAtStartInPlace, countFungusVisible } from './scenario-fungus';
import { invalidStart } from './scenario-start-check';
import { validateScenario } from './scenario-validation';
import { medicationProtects } from './treatment';
import { WATER_CHANGE_SHARE } from './water';
import { changeWorldWaterInPlace, cloneWorld, treatWorldInPlace } from './world';
import { stepDiseasesInPlace } from './world-step-life';
import type { MutableWorld, World } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins par seconde (`SIM_DT` = 1/60 s) : le compteur `tick` avance comme en jeu. */
const TICKS_PER_SECOND = 60;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (20 minutes) à la vitesse ×4 que
 * donnent les consignes, soit quatre jours de jeu.
 */
const ALLOWED = FUNGUS_SCENARIO.durationMinutes * 60 * 4;

/**
 * `world` avancé de `seconds` secondes simulées **à gros pas**, en place : l'écosystème puis les
 * maladies et le traitement (`stepDiseasesInPlace`, que l'avance à gros pas ne fait pas), avec le
 * compteur de pas fins avancé comme en jeu. Nourri au début de chaque jour de jeu.
 */
function advanceBig(world: MutableWorld, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    if (world.time % DEFAULT_DAY_LENGTH_SECONDS < BIG_STEP) {
      feedAnimalsInPlace(world);
    }
    advanceEcosystemInPlace(world, BIG_STEP);
    world.tick += BIG_STEP * TICKS_PER_SECOND;
    stepDiseasesInPlace(world, BIG_STEP);
  }
}

/** Tâche `task` notée au journal d'entretien de `world`, maintenant. */
function note(world: MutableWorld, task: MaintenanceTask): void {
  world.maintenance = maintenanceDone(world.maintenance ?? initialMaintenance(0), task, world.time);
}

/** Changement d'eau fait et noté, comme le bouton « Changer l'eau ». */
function changeWater(world: MutableWorld): void {
  changeWorldWaterInPlace(world);
  note(world, 'waterChange');
}

/** Une dose de médicament si le geste est accepté maintenant (pas de surdosage) ; vrai si donnée. */
function redose(world: MutableWorld): boolean {
  return treatWorldInPlace(world, 'medicament', 1).ok;
}

/**
 * Relevé du scénario après `seconds` secondes simulées, relevé à chaque gros pas. Avec `keepDosing`,
 * le médicament est redonné dès que le geste l'accepte, comme un élève qui suit l'indice.
 */
function run(
  world: MutableWorld,
  progress: ScenarioProgress,
  seconds: number,
  keepDosing = false,
): ScenarioProgress {
  let current = progress;
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    if (keepDosing && countFungusVisible(world.entities) > 0) {
      redose(world);
    }
    advanceBig(world, BIG_STEP);
    current = advanceScenario(FUNGUS_SCENARIO, current, scenarioFacts(world));
  }
  return current;
}

/** Copie du bac de départ, eau testée, avec son avancement commencé. */
function tested(): { world: MutableWorld; progress: ScenarioProgress } {
  const world = cloneWorld(scenarioStartWorld(FUNGUS_SCENARIO));
  const progress = startScenario(FUNGUS_SCENARIO, scenarioFacts(world));
  note(world, 'waterTest');
  return { world, progress };
}

/** Le reste de la séance avec `keepDosing` ; relevé toutes les 600 s : coton toujours visible. */
function expectCottonStays(
  world: MutableWorld,
  progress: ScenarioProgress,
  keepDosing: boolean,
): ScenarioProgress {
  let current = progress;
  while (world.time < ALLOWED) {
    current = run(world, current, Math.min(600, ALLOWED - world.time), keepDosing);
    expect(scenarioFacts(world).fungusVisible, `t = ${world.time}`).toBeGreaterThanOrEqual(
      FUNGUS_START_SICK,
    );
  }
  // Aucun poisson perdu : la condition « au plus 0 » ne peut pas se remplir par des morts.
  expect(world.entities).toHaveLength(FUNGUS_POPULATION[0].count);
  return current;
}

describe('scénario « Le coton blanc » (#1227)', () => {
  const start: World = scenarioStartWorld(FUNGUS_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(FUNGUS_SCENARIO, facts);

  it('valide, proposé vingt-septième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(FUNGUS_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('coton-blanc')).toBe(FUNGUS_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-27)).toBe(FUNGUS_SCENARIO);
    expect(FUNGUS_SCENARIO.level).toBe('intermediaire');
    expect(FUNGUS_SCENARIO.durationMinutes).toBe(20);
    expect(FUNGUS_SCENARIO.steps.map((step) => step.id)).toEqual([
      'observe',
      'change',
      'nitrite',
      'treat',
    ]);
    for (const step of FUNGUS_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    expect(FUNGUS_SCENARIO.steps[3].condition).toEqual({
      kind: 'fungus-visible-at-most',
      count: 0,
    });
  });

  it('bac de départ : tropical au filtre neuf, eau chargée, huit néons dont trois au coton', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(true);
    expect(start.entities).toHaveLength(FUNGUS_POPULATION[0].count);
    expect(start.entities.every((animal) => animal.species === 'neon')).toBe(true);
    expect(facts.fungusVisible).toBe(FUNGUS_START_SICK);
    const sick = start.entities.filter((animal) => animal.fungus !== undefined);
    expect(sick.map((animal) => animal.fungus)).toEqual([
      FUNGUS_VISIBLE_AT,
      FUNGUS_VISIBLE_AT,
      FUNGUS_VISIBLE_AT,
    ]);
    // Aucune autre maladie au départ : le coton est le seul signe.
    expect(facts.ichInfected).toBe(0);
    expect(facts.finRotVisible).toBe(0);
    expect(facts.velvetVisible).toBe(0);
    // Eau chargée : le coton ne peut pas reculer, même sous médicament.
    expect(start.water.nitrite).toBe(FUNGUS_START_NITRITE);
    expect(FUNGUS_START_NITRITE).toBeGreaterThan(FIN_ROT_NITRITE);
    expect(finRotCauses(start.water)).toBeGreaterThan(0);
    expect(start.water.medication).toBeUndefined();
  });

  it('les valeurs des consignes sont celles des constantes', () => {
    const [observe, change, nitrite] = FUNGUS_SCENARIO.steps;
    expect(FUNGUS_CHANGE_PERCENT).toBe(Math.round(WATER_CHANGE_SHARE * 100));
    expect(observe.why).toContain('à 1 mg/L');
    expect(observe.why).toContain('(0,625 mg/L)');
    expect(change.why).toContain('30 % des nitrites');
    expect(nitrite.title).toBe('Faire passer les nitrites sous 0,5 mg/L');
    expect(FUNGUS_TARGET_NITRITE).toBeLessThan(FIN_ROT_NITRITE);
    // Un seul changement ne suffit pas, deux si.
    expect(FUNGUS_START_NITRITE * (1 - WATER_CHANGE_SHARE)).toBeGreaterThan(FUNGUS_TARGET_NITRITE);
    expect(FUNGUS_START_NITRITE * (1 - WATER_CHANGE_SHARE) ** 2).toBeLessThan(
      FUNGUS_TARGET_NITRITE,
    );
  });

  it('du début à la réussite : test, deux changements d’eau, médicament, coton parti', () => {
    const { world, progress: begun } = tested();
    let current = run(world, begun, 60);
    expect(current.done).toBe(1);
    changeWater(world);
    current = run(world, current, 60);
    expect(current.done).toBe(2);
    expect(world.water.nitrite).toBeGreaterThan(FUNGUS_TARGET_NITRITE);
    changeWater(world);
    current = run(world, current, 60);
    expect(current.done).toBe(3);
    expect(world.water.nitrite).toBeLessThanOrEqual(FUNGUS_TARGET_NITRITE);
    expect(redose(world)).toBe(true);
    const dosedAt = world.time;
    while (current.done < 4 && world.time < ALLOWED) {
      current = run(world, current, 60, true);
    }
    expect(current.done).toBe(FUNGUS_SCENARIO.steps.length);
    // Le coton part en au plus deux jours de jeu après la dose, dans le temps imparti.
    expect(world.time - dosedAt).toBeLessThanOrEqual(FUNGUS_CURE_DAYS * DEFAULT_DAY_LENGTH_SECONDS);
    expect(world.time).toBeLessThanOrEqual(ALLOWED);
    expect(scenarioFacts(world).fungusVisible).toBe(0);
    expect(world.entities).toHaveLength(FUNGUS_POPULATION[0].count);
  });

  it('médicament donné d’abord, eau corrigée ensuite : réussite aussi, l’ordre des gestes importe peu', () => {
    const { world, progress: begun } = tested();
    expect(redose(world)).toBe(true);
    let current = run(world, begun, 600, true);
    // Eau chargée : le coton n'a pas reculé.
    expect(scenarioFacts(world).fungusVisible).toBeGreaterThanOrEqual(FUNGUS_START_SICK);
    changeWater(world);
    changeWater(world);
    while (current.done < 4 && world.time < ALLOWED) {
      current = run(world, current, 60, true);
    }
    expect(current.done).toBe(FUNGUS_SCENARIO.steps.length);
    expect(world.entities).toHaveLength(FUNGUS_POPULATION[0].count);
  });

  it('le mauvais geste, le médicament seul, ne termine pas : le coton reste toute la séance', () => {
    const { world, progress: begun } = tested();
    expect(redose(world)).toBe(true);
    const current = expectCottonStays(world, begun, true);
    expect(current.done).toBe(1);
    // Le médicament agissait bien : seule l'eau chargée empêche le coton de reculer.
    expect(medicationProtects(world.water)).toBe(true);
    expect(finRotCauses(world.water)).toBeGreaterThan(0);
  });

  it('l’eau corrigée sans médicament ne termine pas non plus : le coton progresse', () => {
    const { world, progress: begun } = tested();
    changeWater(world);
    changeWater(world);
    const current = expectCottonStays(world, begun, false);
    expect(current.done).toBe(3);
    expect(world.water.medication).toBeUndefined();
    const advanced = world.entities.filter((animal) => (animal.fungus ?? 0) >= FUNGUS_ADVANCED_AT);
    expect(advanced.length).toBeGreaterThanOrEqual(FUNGUS_START_SICK);
  });
});

describe('condition « fungus-visible-at-most » (#1227)', () => {
  const facts = scenarioFacts(scenarioStartWorld(FUNGUS_SCENARIO));
  const progress = startScenario(FUNGUS_SCENARIO, facts);

  function met(count: number, visible: number): boolean {
    const seen: ScenarioFacts = { ...facts, fungusVisible: visible };
    return conditionMet({ kind: 'fungus-visible-at-most', count }, progress, seen);
  }

  it('vraie au plus `count` animaux au coton, fausse au-delà', () => {
    expect(met(0, 0)).toBe(true);
    expect(met(0, 1)).toBe(false);
    expect(met(2, 2)).toBe(true);
    expect(met(2, 3)).toBe(false);
    expect(met(MAX_TOTAL_FISH - 1, MAX_TOTAL_FISH - 1)).toBe(true);
    expect(met(MAX_TOTAL_FISH - 1, MAX_TOTAL_FISH)).toBe(false);
  });

  it('ne lit que le coton des champignons, pas les autres maladies', () => {
    const others: ScenarioFacts = {
      ...facts,
      fungusVisible: 0,
      finRotVisible: 5,
      velvetVisible: 5,
      ichVisible: 5,
    };
    expect(conditionMet({ kind: 'fungus-visible-at-most', count: 0 }, progress, others)).toBe(true);
  });

  it('bornes : entier dans [0, MAX_TOTAL_FISH − 1], valeurs non finies refusées', () => {
    const condition = (count: number): ScenarioCondition => ({
      kind: 'fungus-visible-at-most',
      count,
    });
    expect(unreachable(condition(0))).toBeNull();
    expect(unreachable(condition(MAX_TOTAL_FISH - 1))).toBeNull();
    for (const count of [-1, 0.5, MAX_TOTAL_FISH, Number.NaN, Infinity, -Infinity]) {
      expect(unreachable(condition(count)), String(count)).toContain('coton des champignons');
    }
  });

  it('countFungusVisible : stades coton et avancé seulement, valeurs invalides ignorées', () => {
    const animals: Pick<FungusSubject, 'fungus'>[] = [
      {},
      { fungus: 0 },
      { fungus: FUNGUS_VISIBLE_AT - 1 },
      { fungus: FUNGUS_VISIBLE_AT },
      { fungus: FUNGUS_ADVANCED_AT },
      { fungus: FUNGUS_MAX },
      { fungus: FUNGUS_MAX + 1 },
      { fungus: -1 },
      { fungus: Number.NaN },
      { fungus: Infinity },
    ];
    expect(countFungusVisible(animals)).toBe(3);
    expect(countFungusVisible([])).toBe(0);
  });

  it('cottonAtStartInPlace : les premiers qui peuvent l’attraper, sans dépasser le compte', () => {
    const subjects = (): FungusSubject[] => [
      { id: 1, species: 'triton', health: 1 },
      { id: 2, species: 'neon', health: 1 },
      { id: 3, species: 'neon', health: 1 },
      { id: 4, species: 'neon', health: 1 },
    ];
    const two = subjects();
    cottonAtStartInPlace(two, 'tropical', 2);
    expect(two.map((animal) => animal.fungus)).toEqual([
      undefined,
      FUNGUS_VISIBLE_AT,
      FUNGUS_VISIBLE_AT,
      undefined,
    ]);
    const all = subjects();
    cottonAtStartInPlace(all, 'tropical', 10);
    expect(countFungusVisible(all)).toBe(3);
    expect(all[0].fungus).toBeUndefined();
    for (const count of [0, -2, Number.NaN, Infinity]) {
      const none = subjects();
      cottonAtStartInPlace(none, 'tropical', count);
      expect(countFungusVisible(none), String(count)).toBe(0);
    }
    const reef = subjects();
    cottonAtStartInPlace(reef, 'recif', 4);
    expect(countFungusVisible(reef)).toBe(0);
  });

  it('bac de départ : malades bornés à [0, MAX_TOTAL_FISH], entiers', () => {
    const base = FUNGUS_SCENARIO.start;
    expect(invalidStart(base)).toBeNull();
    expect(invalidStart({ ...base, fungusVisible: 0 })).toBeNull();
    expect(invalidStart({ ...base, fungusVisible: MAX_TOTAL_FISH })).toBeNull();
    for (const count of [-1, 1.5, MAX_TOTAL_FISH + 1, Number.NaN, Infinity]) {
      expect(invalidStart({ ...base, fungusVisible: count }), String(count)).toContain(
        'coton des champignons au départ',
      );
    }
    // Le voile du velours reste contrôlé avant (#1226).
    expect(invalidStart({ ...base, velvetVisible: -1, fungusVisible: -1 })).toContain(
      'voile du velours',
    );
  });
});
