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
  MOLT_CHECK_DAYS,
  MOLT_EXUVIA_DAYS,
  MOLT_POPULATION,
  MOLT_SCENARIO,
  MOLT_TARGET_EXUVIAE,
} from './classroom-scenario-molt';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { initialMaintenance, maintenanceDone, type MaintenanceTask } from './maintenance';
import { validateScenario } from './scenario-validation';
import { EXUVIA_LIFETIME_SECONDS, MAX_EXUVIAE, moltIntervalSeconds } from './shrimp-molt';
import { changeWorldWaterInPlace, cloneWorld } from './world';
import { stepDiseasesInPlace } from './world-step-life';
import type { Exuvia } from './shrimp-molt';
import type { MutableWorld, World } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins par seconde (`SIM_DT` = 1/60 s) : le compteur `tick` avance comme en jeu. */
const TICKS_PER_SECOND = 60;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (15 minutes) à la vitesse ×4 que
 * donnent les consignes, soit trois jours de jeu.
 */
const ALLOWED = MOLT_SCENARIO.durationMinutes * 60 * 4;

/** Crevettes du bac de départ. */
const SHRIMP = MOLT_POPULATION[0].count;

/**
 * `world` avancé de `seconds` secondes simulées **à gros pas**, en place, avec le compteur de pas
 * fins avancé comme en jeu ; nourri au début de chaque jour de jeu si `fed`.
 */
function advanceBig(world: MutableWorld, seconds: number, fed: boolean): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    if (fed && world.time % DEFAULT_DAY_LENGTH_SECONDS < BIG_STEP) {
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
function run(
  world: MutableWorld,
  progress: ScenarioProgress,
  seconds: number,
  fed = false,
): ScenarioProgress {
  let current = progress;
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    advanceBig(world, BIG_STEP, fed);
    current = advanceScenario(MOLT_SCENARIO, current, scenarioFacts(world));
  }
  return current;
}

/** Copie du bac de départ, avec son avancement commencé. */
function begin(): { world: MutableWorld; progress: ScenarioProgress } {
  const world = cloneWorld(scenarioStartWorld(MOLT_SCENARIO));
  return { world, progress: startScenario(MOLT_SCENARIO, scenarioFacts(world)) };
}

/** Avance par pas de 60 s jusqu'à ce que `done` consignes soient faites ou le temps écoulé. */
function runUntil(
  world: MutableWorld,
  progress: ScenarioProgress,
  done: number,
  fed = false,
): ScenarioProgress {
  let current = progress;
  while (current.done < done && world.time < ALLOWED) {
    current = run(world, current, 60, fed);
  }
  return current;
}

describe('scénario « La mue des crevettes » (#1228)', () => {
  const start: World = scenarioStartWorld(MOLT_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(MOLT_SCENARIO, facts);

  it('valide, proposé vingt-sixième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(MOLT_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('mue-des-crevettes')).toBe(MOLT_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-26)).toBe(MOLT_SCENARIO);
    expect(MOLT_SCENARIO.level).toBe('decouverte');
    expect(MOLT_SCENARIO.durationMinutes).toBe(15);
    expect(MOLT_SCENARIO.steps.map((step) => step.id)).toEqual(['spot', 'test', 'leave', 'check']);
    for (const step of MOLT_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    expect(MOLT_SCENARIO.steps.map((step) => step.condition)).toEqual([
      { kind: 'exuviae-at-least', count: 1 },
      { kind: 'maintenance-done', task: 'waterTest' },
      { kind: 'exuviae-at-least', count: MOLT_TARGET_EXUVIAE },
      { kind: 'days-elapsed-at-least', days: MOLT_CHECK_DAYS },
    ]);
  });

  it('bac de départ : tropical mûr, six crevettes cerises adultes, aucune exuvie', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.entities).toHaveLength(SHRIMP);
    expect(start.entities.every((animal) => animal.species === 'cerise')).toBe(true);
    expect(start.entities.every((animal) => animal.growth === undefined)).toBe(true);
    expect(start.exuviae).toBeUndefined();
    expect(facts.exuviae).toBe(0);
    // Eau bonne : rien à corriger, c'est le message du scénario.
    expect(start.water.ammonia).toBe(0);
    expect(start.water.nitrite).toBe(0);
  });

  it('les valeurs des consignes sont celles des constantes', () => {
    const [, , leave, check] = MOLT_SCENARIO.steps;
    expect(check.title).toBe('Recompter les crevettes 2 jours plus tard');
    expect(MOLT_EXUVIA_DAYS).toBe(EXUVIA_LIFETIME_SECONDS / DEFAULT_DAY_LENGTH_SECONDS);
    expect(leave.title).toBe('Laisser les exuvies au sol jusqu’à en voir 3');
    expect(leave.why).toContain('en 3 jours de jeu');
    // Une crevette adulte mue aussi souvent que son exuvie dure : une seule au sol à la fois.
    expect(moltIntervalSeconds(3)).toBe(EXUVIA_LIFETIME_SECONDS);
    expect(MOLT_TARGET_EXUVIAE).toBeLessThanOrEqual(SHRIMP);
    // Aucun chiffre dans les indices (règle de #1180).
    for (const step of MOLT_SCENARIO.steps) {
      expect(step.hint, step.id).not.toMatch(/\d/);
    }
  });

  it('du début à la réussite : une exuvie, eau testée, trois exuvies, aucune crevette perdue', () => {
    const { world, progress: begun } = begin();
    let current = runUntil(world, begun, 1);
    expect(current.done).toBe(1);
    expect(world.exuviae?.length).toBeGreaterThanOrEqual(1);
    expect(world.entities).toHaveLength(SHRIMP);
    note(world, 'waterTest');
    current = run(world, current, BIG_STEP);
    expect(current.done).toBeGreaterThanOrEqual(2);
    current = runUntil(world, current, 3);
    expect(current.done).toBe(3);
    // Un peu plus d'un jour de jeu suffit, avant le délai de la dernière consigne.
    expect(world.time).toBeLessThan(MOLT_CHECK_DAYS * DEFAULT_DAY_LENGTH_SECONDS);
    expect(world.exuviae?.length).toBeGreaterThanOrEqual(MOLT_TARGET_EXUVIAE);
    // Trois carapaces, et pourtant les six crevettes sont là : ce sont des mues.
    expect(world.entities).toHaveLength(SHRIMP);
    current = runUntil(world, current, MOLT_SCENARIO.steps.length);
    expect(current.done).toBe(MOLT_SCENARIO.steps.length);
    expect(world.time).toBeLessThanOrEqual(ALLOWED);
    expect(world.entities).toHaveLength(SHRIMP);
  });

  it('nourri chaque jour : même réussite, aucune crevette perdue (des jeunes peuvent naître)', () => {
    const { world, progress: begun } = begin();
    let current = runUntil(world, begun, 1, true);
    note(world, 'waterTest');
    current = runUntil(world, current, MOLT_SCENARIO.steps.length, true);
    expect(current.done).toBe(MOLT_SCENARIO.steps.length);
    expect(world.entities.length).toBeGreaterThanOrEqual(SHRIMP);
  });

  it('le mauvais geste, changer l’eau, ne termine pas et ne retire aucune exuvie', () => {
    const { world, progress: begun } = begin();
    let current = runUntil(world, begun, 1);
    expect(current.done).toBe(1);
    const before: readonly Exuvia[] = world.exuviae ?? [];
    changeWorldWaterInPlace(world);
    note(world, 'waterChange');
    // Le changement d'eau laisse les exuvies où elles sont.
    expect(world.exuviae).toEqual(before);
    while (world.time < ALLOWED) {
      current = run(world, current, 600);
      expect(current.done, `t = ${world.time}`).toBe(1);
    }
    // Les mues continuent pourtant : la troisième consigne serait remplie, la deuxième bloque.
    expect(scenarioFacts(world).exuviae).toBeGreaterThanOrEqual(MOLT_TARGET_EXUVIAE);
    expect(world.entities).toHaveLength(SHRIMP);
  });

  it('les exuvies se dissolvent seules : celles du départ ont disparu après trois jours', () => {
    const { world, progress: begun } = begin();
    runUntil(world, begun, 1);
    const first = (world.exuviae ?? [])[0];
    expect(first).toBeDefined();
    advanceBig(world, EXUVIA_LIFETIME_SECONDS, false);
    expect((world.exuviae ?? []).some((shell) => shell.time === first.time)).toBe(false);
  });
});

describe('condition « exuviae-at-least » (#1228)', () => {
  const facts = scenarioFacts(scenarioStartWorld(MOLT_SCENARIO));
  const progress = startScenario(MOLT_SCENARIO, facts);

  function met(count: number, exuviae: number): boolean {
    const seen: ScenarioFacts = { ...facts, exuviae };
    return conditionMet({ kind: 'exuviae-at-least', count }, progress, seen);
  }

  it('vraie dès `count` exuvies au sol, fausse en dessous', () => {
    expect(met(1, 0)).toBe(false);
    expect(met(1, 1)).toBe(true);
    expect(met(3, 2)).toBe(false);
    expect(met(3, 3)).toBe(true);
    expect(met(3, 4)).toBe(true);
    expect(met(MAX_EXUVIAE, MAX_EXUVIAE - 1)).toBe(false);
    expect(met(MAX_EXUVIAE, MAX_EXUVIAE)).toBe(true);
  });

  it('ne lit que les exuvies, pas les animaux ni les œufs', () => {
    const others: ScenarioFacts = { ...facts, exuviae: 0, animals: 40, eggs: 10 };
    expect(conditionMet({ kind: 'exuviae-at-least', count: 1 }, progress, others)).toBe(false);
  });

  it('fait `exuviae` : longueur de `World.exuviae`, 0 quand elle est absente', () => {
    const world = cloneWorld(scenarioStartWorld(MOLT_SCENARIO));
    expect(scenarioFacts(world).exuviae).toBe(0);
    const shell: Exuvia = { species: 'cerise', x: 0, y: 0, z: 0, yaw: 0, size: 1, time: 0 };
    world.exuviae = [shell, shell];
    expect(scenarioFacts(world).exuviae).toBe(2);
    world.exuviae = [];
    expect(scenarioFacts(world).exuviae).toBe(0);
  });

  it('bornes : entier dans [1, MAX_EXUVIAE], valeurs non finies refusées', () => {
    const condition = (count: number): ScenarioCondition => ({ kind: 'exuviae-at-least', count });
    expect(unreachable(condition(1))).toBeNull();
    expect(unreachable(condition(MAX_EXUVIAE))).toBeNull();
    for (const count of [0, -1, 0.5, MAX_EXUVIAE + 1, Number.NaN, Infinity, -Infinity]) {
      expect(unreachable(condition(count)), String(count)).toContain('exuvies au sol');
    }
  });
});
