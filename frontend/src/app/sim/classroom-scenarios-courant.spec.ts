// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioFacts,
  type ScenarioProgress,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import {
  CURRENT_POPULATION,
  CURRENT_SCENARIO,
  GENTLE_CURRENT_CM,
  STRONG_CURRENT_CM,
} from './classroom-scenario-current';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace } from './ecosystem-step';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { currentAtLeast } from './scenario-care-conditions';
import { scenarioCurveSeries } from './scenario-curve';
import { CURRENT_LEVELS, isRiverSpecies, type CurrentLevel } from './water-current';
import { advanceInPlace, cloneWorld, feedInPlace, setWorldCurrentInPlace } from './world';
import type { MutableWorld, World } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Délai des tests qui simulent longtemps (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(CURRENT_SCENARIO);
  return { world, progress: startScenario(CURRENT_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): void {
  run.progress = advanceScenario(CURRENT_SCENARIO, run.progress, scenarioFacts(run.world));
}

/** Fait avancer `run` de `seconds` secondes simulées, l'avancement relevé à chaque pas. */
function runFor(run: Run, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    advanceEcosystemInPlace(run.world, BIG_STEP);
    follow(run);
  }
}

/** Test de l'eau noté maintenant au calendrier (bouton « Fait »). */
function noteWaterTest(run: Run): void {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'waterTest',
    world.time,
  );
  follow(run);
}

/** Courant réglé à `level` (bouton « Courant »), l'avancement relevé aussitôt. */
function setCurrent(run: Run, level: CurrentLevel): void {
  setWorldCurrentInPlace(run.world, level);
  follow(run);
}

/** Le scénario avec la condition de sa consigne `id` remplacée par `condition`. */
function withCondition(id: string, condition: ScenarioCondition): ClassroomScenario {
  return {
    ...CURRENT_SCENARIO,
    steps: CURRENT_SCENARIO.steps.map((step) => (step.id === id ? { ...step, condition } : step)),
  };
}

/**
 * Abscisse moyenne des poissons de l'espèce `species`, sur `ticks` pas fins relevés tous les 10
 * pas. Le courant du bac tropical va vers +X : l'amont est vers −X.
 */
function meanX(start: World, species: string, ticks: number): number {
  const world = cloneWorld(start);
  let sum = 0;
  let n = 0;
  for (let tick = 0; tick < ticks; tick += 10) {
    advanceInPlace(world, 10);
    for (const fish of world.entities) {
      if (fish.species === species) {
        sum += fish.x;
        n++;
      }
    }
  }
  return sum / n;
}

describe('scénario « Le courant de la rivière » (#1192)', () => {
  const start = scenarioStartWorld(CURRENT_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(CURRENT_SCENARIO, facts);

  it('valide, proposé trente-deuxième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(CURRENT_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('courant-riviere')).toBe(CURRENT_SCENARIO);
    // Proposé juste avant « Les œufs du triton » (#1210), « La canicule au bassin » (#1211) et
    // « La nageoire qui s’effiloche » (#1225), puis « Le velours n’est pas des points blancs »
    // (#1226), ajoutés après lui.
    expect(CLASSROOM_SCENARIOS.at(-32)).toBe(CURRENT_SCENARIO);
    expect(CURRENT_SCENARIO.level).toBe('decouverte');
    expect(CURRENT_SCENARIO.durationMinutes).toBe(20);
    expect(CURRENT_SCENARIO.steps.map((step) => step.id)).toEqual([
      'calm',
      'gentle',
      'strong',
      'food',
    ]);
    for (const step of CURRENT_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical, filtre mûr, danios et un ancistrus, tous de rivière, courant coupé', () => {
    expect(start.environment).toBe('tropical');
    expect(CURRENT_SCENARIO.start.newFilter).toBe(false);
    expect(start.water.filter).toBe(1);
    for (const { species, count } of CURRENT_POPULATION) {
      expect(
        start.entities.filter((fish) => fish.species === species),
        species,
      ).toHaveLength(count);
    }
    expect(start.entities).toHaveLength(7);
    expect(start.entities.every((fish) => isRiverSpecies(fish.species))).toBe(true);
    // Courant coupé au départ : le champ est absent, comme dans tout bac par défaut.
    expect(start.current).toBeUndefined();
    expect(facts.current).toBe('coupe');
  });

  it('valeurs citées tirées du réglage du courant', () => {
    expect(GENTLE_CURRENT_CM).toBe(3);
    expect(STRONG_CURRENT_CM).toBe(7);
    const [calm, gentle, strong, food] = CURRENT_SCENARIO.steps;
    expect(calm.condition).toEqual({ kind: 'maintenance-done', task: 'waterTest' });
    expect(gentle.condition).toEqual({ kind: 'current-at-least', level: 'doux' });
    expect(gentle.why).toContain('3 cm par seconde');
    expect(strong.condition).toEqual({ kind: 'current-at-least', level: 'fort' });
    expect(strong.why).toContain('7 cm par seconde');
    expect(food.condition).toEqual({ kind: 'fed' });
  });

  it('courbe du bilan : les nitrates, aucune consigne ne porte sur une mesure de l’eau', () => {
    expect(scenarioCurveSeries(CURRENT_SCENARIO)).toBe('nitrate');
  });
});

describe('condition « current-at-least » (#1192)', () => {
  const facts = scenarioFacts(scenarioStartWorld(CURRENT_SCENARIO));
  const progress = startScenario(CURRENT_SCENARIO, facts);
  const withCurrent = (current: CurrentLevel): ScenarioFacts => ({ ...facts, current });

  it('vraie à partir de la force demandée, dans l’ordre du réglage', () => {
    const gentle: ScenarioCondition = { kind: 'current-at-least', level: 'doux' };
    const strong: ScenarioCondition = { kind: 'current-at-least', level: 'fort' };
    expect(conditionMet(gentle, progress, withCurrent('coupe'))).toBe(false);
    expect(conditionMet(gentle, progress, withCurrent('doux'))).toBe(true);
    expect(conditionMet(gentle, progress, withCurrent('fort'))).toBe(true);
    expect(conditionMet(strong, progress, withCurrent('coupe'))).toBe(false);
    expect(conditionMet(strong, progress, withCurrent('doux'))).toBe(false);
    expect(conditionMet(strong, progress, withCurrent('fort'))).toBe(true);
  });

  it('une force inconnue n’est jamais atteinte, ni ne compte comme atteinte', () => {
    expect(currentAtLeast('fort', 'tempete' as CurrentLevel)).toBe(false);
    expect(currentAtLeast('tempete' as CurrentLevel, 'doux')).toBe(false);
    for (const level of CURRENT_LEVELS) {
      expect(currentAtLeast(level, 'coupe'), level).toBe(true);
    }
  });

  it('lit la force réglée du bac', () => {
    const world = scenarioStartWorld(CURRENT_SCENARIO);
    setWorldCurrentInPlace(world, 'doux');
    expect(scenarioFacts(world).current).toBe('doux');
    setWorldCurrentInPlace(world, 'fort');
    expect(scenarioFacts(world).current).toBe('fort');
    setWorldCurrentInPlace(world, 'coupe');
    expect(scenarioFacts(world).current).toBe('coupe');
  });

  it('atteignable aux bornes des forces (doux, fort), refusée coupée ou inconnue', () => {
    for (const level of ['doux', 'fort'] as const) {
      expect(
        validateScenario(withCondition('gentle', { kind: 'current-at-least', level })),
        level,
      ).toEqual({ ok: true });
    }
    for (const level of ['coupe', 'tempete', '', undefined]) {
      const result = validateScenario(
        withCondition('gentle', { kind: 'current-at-least', level: level as CurrentLevel }),
      );
      expect(result.ok, String(level)).toBe(false);
    }
    const coupe = validateScenario(
      withCondition('gentle', { kind: 'current-at-least', level: 'coupe' }),
    );
    expect(coupe).toEqual({
      ok: false,
      error: expect.stringContaining('force de courant doux ou fort attendue (reçu : coupe)'),
    });
  });
});

describe('« Le courant de la rivière » simulé à gros pas (#1192)', () => {
  it(
    'courant coupé : les consignes de courant restent fausses, quel que soit le temps passé',
    () => {
      const run = startRun();
      noteWaterTest(run);
      expect(run.progress.done).toBe(1);
      runFor(run, 2 * DAY);
      expect(run.progress.done).toBe(1);
      const facts = scenarioFacts(run.world);
      expect(facts.current).toBe('coupe');
      for (const step of CURRENT_SCENARIO.steps.slice(1, 3)) {
        expect(conditionMet(step.condition, run.progress, facts), step.id).toBe(false);
      }
    },
    LONG_TEST_MS,
  );

  it('courant activé : doux coche la deuxième consigne, fort la troisième, puis le repas', () => {
    const run = startRun();
    noteWaterTest(run);
    runFor(run, 60);
    expect(run.progress.done).toBe(1);
    setCurrent(run, 'doux');
    expect(run.progress.done).toBe(2);
    runFor(run, 60);
    expect(run.progress.done).toBe(2);
    setCurrent(run, 'fort');
    expect(run.progress.done).toBe(3);
    expect(feedInPlace(run.world, -0.3, 0)).toBeGreaterThan(0);
    follow(run);
    expect(run.progress.done).toBe(CURRENT_SCENARIO.steps.length);
  });

  it('une consigne faite le reste si l’on recoupe le courant', () => {
    const run = startRun();
    noteWaterTest(run);
    setCurrent(run, 'fort');
    // Les deux consignes de courant se cochent au même relevé : fort, c'est au moins doux.
    expect(run.progress.done).toBe(3);
    setCurrent(run, 'coupe');
    expect(run.progress.done).toBe(3);
  });
});

describe('ce que l’élève observe dans « Le courant de la rivière » (#1192)', () => {
  it(
    'courant fort : les danios remontent vers l’amont et s’y massent, pas en eau calme',
    () => {
      const calm = scenarioStartWorld(CURRENT_SCENARIO);
      const flowing = cloneWorld(calm) as MutableWorld;
      setWorldCurrentInPlace(flowing, 'fort');
      const ticks = 2000;
      const calmX = meanX(calm, 'danio', ticks);
      const flowingX = meanX(flowing, 'danio', ticks);
      // Amont vers −X : le banc se tient nettement plus en amont qu'en eau calme.
      expect(flowingX - calmX).toBeLessThan(-0.1);
      expect(flowingX).toBeLessThan(0);
      expect(isRiverSpecies('danio')).toBe(true);
    },
    LONG_TEST_MS,
  );

  it('les granulés donnés en amont dérivent vers l’aval dans le courant', () => {
    const calm = scenarioStartWorld(CURRENT_SCENARIO);
    feedInPlace(calm, -0.3, 0);
    const flowing = cloneWorld(calm) as MutableWorld;
    setWorldCurrentInPlace(flowing, 'fort');
    const ids = new Set(calm.food.map((pellet) => pellet.id));
    expect(ids.size).toBeGreaterThan(0);
    advanceInPlace(calm, 60);
    advanceInPlace(flowing, 60);
    let compared = 0;
    for (const pellet of flowing.food.filter((p) => ids.has(p.id))) {
      const still = calm.food.find((p) => p.id === pellet.id);
      if (still !== undefined) {
        // Courant vers +X : l'aval.
        expect(pellet.x, `granulé ${pellet.id}`).toBeGreaterThan(still.x);
        compared++;
      }
    }
    expect(compared).toBeGreaterThan(0);
  });
});
