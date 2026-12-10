import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  validateScenario,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  CLASSROOM_SCENARIOS,
  COLD_WATER,
  HEATER_FAILURE,
  HEATER_FAILURE_SCENARIO,
  HEATER_REPAIRED,
  NIGHT_TEMPERATURE,
  OVERSTOCK_AMMONIA,
  OVERSTOCK_MAX_ANIMALS,
  OVERSTOCK_SCENARIO,
  WARM_AGAIN,
} from './classroom-scenarios';
import { isFilterCycling } from './filter-maturation';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { NORMAL_CARE, runScenario } from './testing/ecosystem-scenario';
import { setHeaterInPlace, type MutableWaterState } from './water';
import { advanceInPlace, cloneWorld } from './world';
import type { MutableWorld, World } from './world-types';

/** Pas de simulation par seconde (`SIM_DT` = 1/60 s). */
const STEPS_PER_SECOND = 60;

function stepOf(scenario: ClassroomScenario, id: string): ScenarioCondition {
  const step = scenario.steps.find((candidate) => candidate.id === id);
  if (!step) {
    throw new Error(`consigne inconnue : ${id}`);
  }
  return step.condition;
}

/** Vrai si toutes les consignes de `scenario` sont fausses sur son bac de départ. */
function allFalseAtStart(scenario: ClassroomScenario): boolean {
  const facts = scenarioFacts(scenarioStartWorld(scenario));
  const progress = startScenario(scenario, facts);
  return scenario.steps.every((step) => !conditionMet(step.condition, progress, facts));
}

/** Plus forte ammoniaque sur `days` jours de jeu, nourri une fois par jour, en mg/L. */
function ammoniaPeak(world: World, days: number): number {
  let current = world;
  let peak = 0;
  for (let day = 0; day < days; day++) {
    current = runScenario({
      world: current,
      care: { feedEverySeconds: NORMAL_CARE.feedEverySeconds },
      days: 1,
    }).world;
    peak = Math.max(peak, current.water.ammonia);
  }
  return peak;
}

/** Monde complet (maladies comprises) avancé de `seconds` secondes simulées, en place. */
function advanceSeconds(world: MutableWorld, seconds: number): void {
  advanceInPlace(world, seconds * STEPS_PER_SECOND);
}

describe('scénarios proposés (#1118)', () => {
  it('trois scénarios, dans l’ordre, tous valides', () => {
    expect(CLASSROOM_SCENARIOS.map((scenario) => scenario.id)).toEqual([
      'cycle-azote',
      'trop-de-poissons',
      'panne-chauffage',
    ]);
    for (const scenario of CLASSROOM_SCENARIOS) {
      expect(validateScenario(scenario), scenario.id).toEqual({ ok: true });
    }
  });

  it('de 4 à 6 consignes chacun', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      expect(scenario.steps.length, scenario.id).toBeGreaterThanOrEqual(4);
      expect(scenario.steps.length, scenario.id).toBeLessThanOrEqual(6);
    }
  });
});

describe('scénario « Trop de poissons » (#1118)', () => {
  const start = scenarioStartWorld(OVERSTOCK_SCENARIO);
  const progress = startScenario(OVERSTOCK_SCENARIO, scenarioFacts(start));

  /** Bac de départ ramené à `count` animaux au plus (guppys retirés d'abord). */
  function reduced(count: number): MutableWorld {
    const world = cloneWorld(start);
    world.entities = world.entities.slice(world.entities.length - count);
    return world;
  }

  it('bac de départ : tropical, 50 animaux, filtre mûr, sans ammoniaque', () => {
    expect(start.environment).toBe('tropical');
    expect(start.entities.length).toBe(50);
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.water.ammonia).toBe(0);
  });

  it('chaque consigne est fausse au départ', () => {
    expect(allFalseAtStart(OVERSTOCK_SCENARIO)).toBe(true);
  });

  it('« nourrir » : vraie après un granulé déposé', () => {
    const fed = cloneWorld(start);
    fed.nextFoodId = start.nextFoodId + 1;
    expect(conditionMet(stepOf(OVERSTOCK_SCENARIO, 'feed'), progress, scenarioFacts(fed))).toBe(
      true,
    );
  });

  it('« ammoniaque » : vraie en trois jours avec 50 animaux, jamais en six avec 24', () => {
    expect(ammoniaPeak(start, 3)).toBeGreaterThanOrEqual(OVERSTOCK_AMMONIA);
    expect(ammoniaPeak(reduced(OVERSTOCK_MAX_ANIMALS), 6)).toBeLessThan(OVERSTOCK_AMMONIA);
  }, 60_000);

  it('« retirer des animaux » : fausse à 25, vraie à 24 et en dessous', () => {
    const condition = stepOf(OVERSTOCK_SCENARIO, 'remove');
    expect(conditionMet(condition, progress, scenarioFacts(reduced(25)))).toBe(false);
    expect(conditionMet(condition, progress, scenarioFacts(reduced(24)))).toBe(true);
    expect(conditionMet(condition, progress, scenarioFacts(reduced(0)))).toBe(true);
  });

  it('« mesurer » et « changer l’eau » : vraies une fois notées au journal', () => {
    for (const [id, task] of [
      ['test-water', 'waterTest'],
      ['change-water', 'waterChange'],
    ] as const) {
      const world = cloneWorld(start);
      world.maintenance = maintenanceDone(initialMaintenance(0), task, 10);
      expect(conditionMet(stepOf(OVERSTOCK_SCENARIO, id), progress, scenarioFacts(world))).toBe(
        true,
      );
    }
  });

  it('parcours complet : nourrir, observer, mesurer, retirer, changer l’eau', () => {
    let current: ScenarioProgress = progress;
    let world: MutableWorld = cloneWorld(start);
    world.nextFoodId += 1;
    current = advanceScenario(OVERSTOCK_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(1);
    world = cloneWorld(
      runScenario({
        world,
        care: { feedEverySeconds: NORMAL_CARE.feedEverySeconds },
        days: 3,
      }).world,
    );
    current = advanceScenario(OVERSTOCK_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(2);
    world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
    world.entities = world.entities.slice(0, OVERSTOCK_MAX_ANIMALS);
    current = advanceScenario(OVERSTOCK_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(4);
    world.maintenance = maintenanceDone(world.maintenance, 'waterChange', world.time);
    current = advanceScenario(OVERSTOCK_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(OVERSTOCK_SCENARIO.steps.length);
  }, 60_000);
});

describe('scénario « La panne de chauffage » (#1118)', () => {
  const start = scenarioStartWorld(HEATER_FAILURE_SCENARIO);
  const progress = startScenario(HEATER_FAILURE_SCENARIO, scenarioFacts(start));

  it('bac de départ : tropical déjà refroidi, chauffage en panne, poissons sains', () => {
    const facts = scenarioFacts(start);
    expect(start.environment).toBe('tropical');
    expect(start.entities.length).toBe(12);
    expect(facts.temperature).toBe(NIGHT_TEMPERATURE);
    expect(facts.heater).toBe(HEATER_FAILURE);
    expect(facts.ichVisible).toBe(0);
  });

  it('chaque consigne est fausse au départ', () => {
    expect(allFalseAtStart(HEATER_FAILURE_SCENARIO)).toBe(true);
  });

  it('l’eau refroidit, puis des points blancs apparaissent ; le chauffage réparé, elle remonte', () => {
    const world = cloneWorld(start);
    let current = progress;
    let coldAt: number | null = null;
    let spotsAt: number | null = null;
    for (let seconds = 50; seconds <= 1800 && spotsAt === null; seconds += 50) {
      advanceSeconds(world, 50);
      const facts = scenarioFacts(world);
      if (coldAt === null && facts.temperature <= COLD_WATER) {
        coldAt = seconds;
      }
      if (facts.ichVisible >= 1) {
        spotsAt = seconds;
      }
    }
    expect(coldAt).not.toBeNull();
    expect(spotsAt).not.toBeNull();
    current = advanceScenario(HEATER_FAILURE_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(1);

    world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
    current = advanceScenario(HEATER_FAILURE_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(3);

    setHeaterInPlace(world.water as MutableWaterState, HEATER_REPAIRED);
    current = advanceScenario(HEATER_FAILURE_SCENARIO, current, scenarioFacts(world));
    expect(current.done).toBe(4);
    expect(world.water.temperature).toBeLessThan(WARM_AGAIN);

    const warmed = runScenario({ world, care: {}, days: 2 }).world;
    current = advanceScenario(HEATER_FAILURE_SCENARIO, current, scenarioFacts(warmed));
    expect(current.done).toBe(HEATER_FAILURE_SCENARIO.steps.length);
  }, 60_000);

  it('chauffage remis trop bas : la consigne n’est pas faite', () => {
    const world = cloneWorld(start);
    setHeaterInPlace(world.water as MutableWaterState, HEATER_REPAIRED - 0.1);
    const facts = scenarioFacts(world);
    expect(conditionMet(stepOf(HEATER_FAILURE_SCENARIO, 'heater'), progress, facts)).toBe(false);
  });

  it('sans chauffage réglé, la température visée est celle du milieu', () => {
    const world = cloneWorld(start);
    delete (world.water as { heater?: number }).heater;
    expect(scenarioFacts(world).heater).toBe(HEATER_REPAIRED);
  });
});
