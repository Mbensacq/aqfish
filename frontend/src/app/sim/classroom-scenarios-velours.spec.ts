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
  VELVET_POPULATION,
  VELVET_SALT_DOSE,
  VELVET_SCENARIO,
  VELVET_START_SICK,
  VELVET_WATCH_DAYS,
} from './classroom-scenario-velvet';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { initialMaintenance, maintenanceDone, type MaintenanceTask } from './maintenance';
import { countVelvetVisible, veilAtStartInPlace } from './scenario-velvet';
import { invalidStart } from './scenario-start-check';
import { validateScenario } from './scenario-validation';
import { ICH_SALT_DOSE, saltProtects } from './treatment';
import { VELVET_ADVANCED_AT, VELVET_MAX, VELVET_VISIBLE_AT, type VelvetSubject } from './velvet';
import { MAX_SALT } from './water';
import { COMPOUND_THRESHOLDS } from './water-quality';
import { cloneWorld, treatWorldInPlace } from './world';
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
const ALLOWED = VELVET_SCENARIO.durationMinutes * 60 * 4;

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

/** Relevé du scénario après `seconds` secondes simulées, relevé à chaque gros pas. */
function run(world: MutableWorld, progress: ScenarioProgress, seconds: number): ScenarioProgress {
  let current = progress;
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    advanceBig(world, BIG_STEP);
    current = advanceScenario(VELVET_SCENARIO, current, scenarioFacts(world));
  }
  return current;
}

/** Copie du bac de départ, eau testée, avec son avancement commencé. */
function tested(): { world: MutableWorld; progress: ScenarioProgress } {
  const world = cloneWorld(scenarioStartWorld(VELVET_SCENARIO));
  const progress = startScenario(VELVET_SCENARIO, scenarioFacts(world));
  note(world, 'waterTest');
  return { world, progress };
}

/**
 * Le mauvais geste suivi toute la séance : jamais plus d'une consigne faite, le voile toujours
 * visible sur au moins les malades de départ, aucun poisson perdu.
 */
function expectVeilStays(world: MutableWorld, progress: ScenarioProgress): void {
  let current = progress;
  for (let elapsed = 0; elapsed < ALLOWED; elapsed += 600) {
    current = run(world, current, 600);
    expect(scenarioFacts(world).velvetVisible, `t = ${world.time}`).toBeGreaterThanOrEqual(
      VELVET_START_SICK,
    );
  }
  expect(world.entities).toHaveLength(VELVET_POPULATION[0].count);
  expect(current.done).toBe(1);
}

describe('scénario « Le velours n’est pas des points blancs » (#1226)', () => {
  const start: World = scenarioStartWorld(VELVET_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(VELVET_SCENARIO, facts);

  it('valide, proposé vingt-huitième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(VELVET_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('velours-dore')).toBe(VELVET_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-28)).toBe(VELVET_SCENARIO);
    expect(VELVET_SCENARIO.level).toBe('intermediaire');
    expect(VELVET_SCENARIO.durationMinutes).toBe(20);
    expect(VELVET_SCENARIO.steps.map((step) => step.id)).toEqual([
      'observe',
      'treat',
      'watch',
      'check',
    ]);
    for (const step of VELVET_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    expect(VELVET_SCENARIO.steps[1].condition).toEqual({
      kind: 'velvet-visible-at-most',
      count: 0,
    });
    expect(VELVET_SCENARIO.steps[2].condition).toEqual({
      kind: 'days-elapsed-at-least',
      days: VELVET_WATCH_DAYS,
    });
    // Vérification : la même condition, relue après la surveillance.
    expect(VELVET_SCENARIO.steps[3].condition).toEqual(VELVET_SCENARIO.steps[1].condition);
  });

  it('bac de départ : tropical mûr, eau saine, huit néons dont trois au voile doré', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.entities).toHaveLength(VELVET_POPULATION[0].count);
    expect(start.entities.every((animal) => animal.species === 'neon')).toBe(true);
    expect(facts.velvetVisible).toBe(VELVET_START_SICK);
    const sick = start.entities.filter((animal) => animal.velvet !== undefined);
    expect(sick.map((animal) => animal.velvet)).toEqual([
      VELVET_VISIBLE_AT,
      VELVET_VISIBLE_AT,
      VELVET_VISIBLE_AT,
    ]);
    // Aucune autre maladie : le voile est le seul signe à reconnaître.
    expect(facts.ichInfected).toBe(0);
    expect(facts.finRotVisible).toBe(0);
    // Eau saine : rien à corriger dans l'eau (contrairement à « La nageoire qui s'effiloche »).
    expect(start.water.ammonia).toBeLessThan(COMPOUND_THRESHOLDS.ammonia.watch);
    expect(start.water.nitrite).toBeLessThan(COMPOUND_THRESHOLDS.nitrite.watch);
  });

  it('les valeurs des consignes sont celles des constantes', () => {
    const [, treat, watch] = VELVET_SCENARIO.steps;
    expect(VELVET_SALT_DOSE).toBe(ICH_SALT_DOSE);
    expect(treat.why).toContain('Le sel (5 g/L)');
    expect(watch.title).toBe('Garder le traitement 3 jours de jeu');
    expect(watch.action).toContain('jusqu’à 3 jours de jeu');
  });

  it('du début à la réussite : test, une dose de médicament, voile parti, surveillance, vérification', () => {
    const { world, progress: begun } = tested();
    let current = run(world, begun, 60);
    expect(current.done).toBe(1);
    expect(treatWorldInPlace(world, 'medicament', 1).ok).toBe(true);
    let elapsed = 0;
    while (current.done < 2 && elapsed < ALLOWED) {
      current = run(world, current, 60);
      elapsed += 60;
    }
    expect(current.done).toBe(2);
    // Le voile part en moins d'une demi-journée de jeu après la dose.
    expect(elapsed).toBeLessThanOrEqual(DEFAULT_DAY_LENGTH_SECONDS / 2);
    expect(scenarioFacts(world).velvetVisible).toBe(0);
    current = run(world, current, VELVET_WATCH_DAYS * DEFAULT_DAY_LENGTH_SECONDS - world.time);
    expect(current.done).toBe(VELVET_SCENARIO.steps.length);
    expect(world.time).toBeLessThanOrEqual(ALLOWED);
    // Le voile n'est pas revenu, aucun poisson perdu, plus aucun malade.
    expect(scenarioFacts(world).velvetVisible).toBe(0);
    expect(world.entities).toHaveLength(VELVET_POPULATION[0].count);
    expect(world.entities.every((animal) => animal.velvet === undefined)).toBe(true);
  });

  it('médicament donné tard, tous les néons au voile avancé : guéris avant la fin de la séance', () => {
    const { world, progress: begun } = tested();
    let current = run(world, begun, DEFAULT_DAY_LENGTH_SECONDS);
    expect(current.done).toBe(1);
    expect(
      world.entities.filter((animal) => (animal.velvet ?? 0) >= VELVET_ADVANCED_AT).length,
    ).toBeGreaterThanOrEqual(VELVET_START_SICK);
    expect(treatWorldInPlace(world, 'medicament', 1).ok).toBe(true);
    current = run(world, current, ALLOWED - world.time);
    expect(current.done).toBe(VELVET_SCENARIO.steps.length);
    expect(scenarioFacts(world).velvetVisible).toBe(0);
  });

  it('le mauvais geste, le sel des points blancs, ne termine pas : le voile reste et s’étend', () => {
    const { world, progress: begun } = tested();
    for (let dose = 0; dose < MAX_SALT; dose++) {
      expect(treatWorldInPlace(world, 'sel', 1).ok).toBe(true);
    }
    // Le sel est à la dose qui protège des points blancs, sans effet sur le velours.
    expect(saltProtects(world.water)).toBe(true);
    expectVeilStays(world, begun);
    expect(scenarioFacts(world).velvetVisible).toBeGreaterThan(VELVET_START_SICK);
  });

  it('le mauvais geste, la chaleur des points blancs, ne termine pas non plus', () => {
    const { world, progress: begun } = tested();
    expect(treatWorldInPlace(world, 'chaleur', 1).ok).toBe(true);
    expect(world.water.medication).toBeUndefined();
    expectVeilStays(world, begun);
  });
});

describe('condition « velvet-visible-at-most » (#1226)', () => {
  const facts = scenarioFacts(scenarioStartWorld(VELVET_SCENARIO));
  const progress = startScenario(VELVET_SCENARIO, facts);

  function met(count: number, visible: number): boolean {
    const seen: ScenarioFacts = { ...facts, velvetVisible: visible };
    return conditionMet({ kind: 'velvet-visible-at-most', count }, progress, seen);
  }

  it('vraie au plus `count` animaux au voile doré, fausse au-delà', () => {
    expect(met(0, 0)).toBe(true);
    expect(met(0, 1)).toBe(false);
    expect(met(2, 2)).toBe(true);
    expect(met(2, 3)).toBe(false);
    expect(met(MAX_TOTAL_FISH - 1, MAX_TOTAL_FISH - 1)).toBe(true);
    expect(met(MAX_TOTAL_FISH - 1, MAX_TOTAL_FISH)).toBe(false);
  });

  it('ne lit que le voile du velours, pas les nageoires effilochées ni les points blancs', () => {
    const others: ScenarioFacts = { ...facts, velvetVisible: 0, finRotVisible: 5, ichVisible: 5 };
    expect(conditionMet({ kind: 'velvet-visible-at-most', count: 0 }, progress, others)).toBe(true);
  });

  it('bornes : entier dans [0, MAX_TOTAL_FISH − 1], valeurs non finies refusées', () => {
    const condition = (count: number): ScenarioCondition => ({
      kind: 'velvet-visible-at-most',
      count,
    });
    expect(unreachable(condition(0))).toBeNull();
    expect(unreachable(condition(MAX_TOTAL_FISH - 1))).toBeNull();
    for (const count of [-1, 0.5, MAX_TOTAL_FISH, Number.NaN, Infinity, -Infinity]) {
      expect(unreachable(condition(count)), String(count)).toContain('voile du velours');
    }
  });

  it('countVelvetVisible : stades voile et avancé seulement, valeurs invalides ignorées', () => {
    const animals: Pick<VelvetSubject, 'velvet'>[] = [
      {},
      { velvet: 0 },
      { velvet: VELVET_VISIBLE_AT - 1 },
      { velvet: VELVET_VISIBLE_AT },
      { velvet: VELVET_ADVANCED_AT },
      { velvet: VELVET_MAX },
      { velvet: VELVET_MAX + 1 },
      { velvet: -1 },
      { velvet: Number.NaN },
      { velvet: Infinity },
    ];
    expect(countVelvetVisible(animals)).toBe(3);
    expect(countVelvetVisible([])).toBe(0);
  });

  it('veilAtStartInPlace : les premiers qui peuvent l’attraper, sans dépasser le compte', () => {
    const subjects = (): VelvetSubject[] => [
      { id: 1, species: 'triton' },
      { id: 2, species: 'neon' },
      { id: 3, species: 'neon' },
      { id: 4, species: 'neon' },
    ];
    const two = subjects();
    veilAtStartInPlace(two, 'tropical', 2);
    expect(two.map((animal) => animal.velvet)).toEqual([
      undefined,
      VELVET_VISIBLE_AT,
      VELVET_VISIBLE_AT,
      undefined,
    ]);
    const all = subjects();
    veilAtStartInPlace(all, 'tropical', 10);
    expect(countVelvetVisible(all)).toBe(3);
    expect(all[0].velvet).toBeUndefined();
    for (const count of [0, -2, Number.NaN, Infinity]) {
      const none = subjects();
      veilAtStartInPlace(none, 'tropical', count);
      expect(countVelvetVisible(none), String(count)).toBe(0);
    }
    const reef = subjects();
    veilAtStartInPlace(reef, 'recif', 4);
    expect(countVelvetVisible(reef)).toBe(0);
  });

  it('bac de départ : malades bornés à [0, MAX_TOTAL_FISH], entiers', () => {
    const base = VELVET_SCENARIO.start;
    expect(invalidStart(base)).toBeNull();
    expect(invalidStart({ ...base, velvetVisible: 0 })).toBeNull();
    expect(invalidStart({ ...base, velvetVisible: MAX_TOTAL_FISH })).toBeNull();
    for (const count of [-1, 1.5, MAX_TOTAL_FISH + 1, Number.NaN, Infinity]) {
      expect(invalidStart({ ...base, velvetVisible: count }), String(count)).toContain(
        'voile du velours au départ',
      );
    }
    // Les nageoires effilochées restent contrôlées avant (#1225).
    expect(invalidStart({ ...base, finRotVisible: -1, velvetVisible: -1 })).toContain(
      'nageoires effilochées',
    );
  });
});
