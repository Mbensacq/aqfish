// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  ALGAE_LIGHT_LIMIT_HOURS,
  ALGAE_NITRATE_LIMIT,
  ALGAE_PATCH_COUNT,
  ALGAE_WATCH_COVERAGE,
  algaeCoverage,
  algaeGrowth,
  MAX_LIGHTING_HOURS,
  scrapeAlgaeInPlace,
} from './algae';
import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  LAMP_ALGAE_FRAGILE_GROWTH,
  LAMP_ALGAE_FRAGILE_PLANT,
  LAMP_ALGAE_LAMP_MIN_HOURS,
  LAMP_ALGAE_MAX_HOURS,
  LAMP_ALGAE_MIN_HOURS,
  LAMP_ALGAE_POPULATION,
  LAMP_ALGAE_SCENARIO,
  LAMP_ALGAE_START_COVER,
  LAMP_ALGAE_START_HOURS,
  LAMP_ALGAE_START_NITRATE,
  LAMP_ALGAE_TARGET_COVER,
  LAMP_ALGAE_WAIT_DAYS,
} from './classroom-scenario-lamp-algae';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { LAMP_MAX_HOURS, LAMP_MIN_HOURS } from './lamp';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { MAX_SAVED_PLANT_GROWTH, PLANT_FULL_LIGHT_HOURS } from './plant-growth';
import { plantSpecies } from './plant-species';
import { careUnreachable, isCareCondition } from './scenario-care-conditions';
import { isFragilePlant, NO_FRAGILE_PLANT } from './scenario-grazer-balance';
import { lightingBalanced, lightingBalanceUnreachable } from './scenario-lighting-balance';
import { exportScenario, parseScenario } from './scenario-import';
import { validateScenario } from './scenario-validation';
import type { MutableWaterState } from './water';
import { setWorldLightingInPlace } from './world-water-care';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = LAMP_ALGAE_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

const STEPS = LAMP_ALGAE_SCENARIO.steps.length;
const CHECK = STEPS - 1;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(LAMP_ALGAE_SCENARIO);
  return { world, progress: startScenario(LAMP_ALGAE_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(LAMP_ALGAE_SCENARIO, run.progress, scenarioFacts(run.world));
  return run.progress.done;
}

/** « Fait » sur « Test de l'eau » du panneau Entretien. */
function testWater(run: Run): void {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'waterTest',
    world.time,
  );
  follow(run);
}

/** Règle l'éclairage à `hours` heures par jour, comme le réglage « Éclairage ». */
function setLamp(run: Run, hours: number): void {
  expect(setWorldLightingInPlace(run.world, hours)).toBe(true);
  follow(run);
}

/** Passe la raclette sur chaque plaque d'algues. */
function scrapeAll(run: Run): void {
  for (let i = 0; i < ALGAE_PATCH_COUNT; i++) {
    scrapeAlgaeInPlace(run.world.water as MutableWaterState, i);
  }
  follow(run);
}

/**
 * Fait avancer `run` à gros pas pendant `limit` secondes au plus, ou jusqu'à la fin du scénario,
 * une petite ration au début de chaque jour de jeu ; renvoie le temps écoulé.
 */
function runFor(run: Run, limit: number): number {
  let elapsed = 0;
  while (run.progress.done < STEPS && elapsed < limit) {
    if (run.world.time % DAY < BIG_STEP) {
      feedAnimalsInPlace(run.world);
    }
    advanceEcosystemInPlace(run.world, BIG_STEP);
    elapsed += BIG_STEP;
    follow(run);
  }
  return elapsed;
}

describe('scénario « La lampe et les algues » (#1288)', () => {
  it('valide, proposé huitième en partant de la fin, découverte, cinq consignes toutes fausses au départ', () => {
    expect(validateScenario(LAMP_ALGAE_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('lampe-algues')).toBe(LAMP_ALGAE_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-8)).toBe(LAMP_ALGAE_SCENARIO);
    expect(LAMP_ALGAE_SCENARIO.level).toBe('decouverte');
    expect(LAMP_ALGAE_SCENARIO.durationMinutes).toBe(15);
    expect(LAMP_ALGAE_SCENARIO.steps.map((step) => step.id)).toEqual([
      'measure',
      'light',
      'scrape',
      'wait',
      'check',
    ]);
    const run = startRun();
    expect(run.progress.done).toBe(0);
    for (const step of LAMP_ALGAE_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
    }
  });

  it('bac de départ : lampe à 14 h, algues en prolifération, nitrates bas, une ludwigia', () => {
    const { world } = startRun();
    expect(world.environment).toBe('tropical');
    expect(world.entities).toHaveLength(LAMP_ALGAE_POPULATION[0].count);
    expect(world.entities.every((animal) => animal.species === 'neon')).toBe(true);
    expect(world.water.lighting).toBe(LAMP_ALGAE_START_HOURS);
    expect(LAMP_ALGAE_START_HOURS).toBe(LAMP_MAX_HOURS);
    expect(world.water.algae).toEqual(new Array(ALGAE_PATCH_COUNT).fill(LAMP_ALGAE_START_COVER));
    expect(LAMP_ALGAE_START_COVER).toBeGreaterThan(ALGAE_WATCH_COVERAGE);
    expect(world.water.nitrate).toBe(LAMP_ALGAE_START_NITRATE);
    expect(LAMP_ALGAE_START_NITRATE).toBeLessThan(ALGAE_NITRATE_LIMIT);
    const facts = scenarioFacts(world);
    expect(facts.lighting).toBe(LAMP_ALGAE_START_HOURS);
    expect(facts.fragileGrowth).toBe(0);
    expect(world.decor.filter(isFragilePlant)).toHaveLength(1);
    expect(plantSpecies(LAMP_ALGAE_FRAGILE_PLANT).light).toBe('fort');
  });

  it('les seuils suivent la simulation : algues nourries par la lumière seule, plante à plein', () => {
    // À 14 h et nitrates bas, les algues poussent ; dans la plage, plus du tout.
    expect(algaeGrowth(LAMP_ALGAE_START_HOURS, LAMP_ALGAE_START_NITRATE)).toBeGreaterThan(0);
    for (let hours = LAMP_ALGAE_MIN_HOURS; hours <= LAMP_ALGAE_MAX_HOURS; hours++) {
      expect(algaeGrowth(hours, ALGAE_NITRATE_LIMIT), String(hours)).toBe(0);
    }
    expect(LAMP_ALGAE_MAX_HOURS).toBe(ALGAE_LIGHT_LIMIT_HOURS);
    // La borne basse est la durée à laquelle les plantes poussent à plein.
    expect(LAMP_ALGAE_MIN_HOURS).toBe(PLANT_FULL_LIGHT_HOURS);
    expect(LAMP_ALGAE_LAMP_MIN_HOURS).toBe(LAMP_MIN_HOURS);
    expect(LAMP_ALGAE_LAMP_MIN_HOURS).toBeLessThan(LAMP_ALGAE_MIN_HOURS);
    expect(LAMP_ALGAE_TARGET_COVER).toBeLessThan(ALGAE_WATCH_COVERAGE);
    for (const step of LAMP_ALGAE_SCENARIO.steps) {
      expect(unreachable(step.condition), step.id).toBeNull();
    }
  });

  it.each([LAMP_ALGAE_MIN_HOURS, 9, LAMP_ALGAE_MAX_HOURS])(
    'le bon geste, lampe à %i h : le scénario se termine dans le temps de la séance',
    (hours) => {
      const run = startRun();
      testWater(run);
      setLamp(run, hours);
      expect(run.progress.done).toBe(2);
      scrapeAll(run);
      expect(run.progress.done).toBe(3);
      const elapsed = runFor(run, ALLOWED);
      expect(run.progress.done).toBe(STEPS);
      expect(elapsed).toBeLessThan(ALLOWED);
      expect(elapsed).toBeGreaterThanOrEqual(LAMP_ALGAE_WAIT_DAYS * DAY);
      const facts = scenarioFacts(run.world);
      expect(facts.algaeCoverage).toBeLessThanOrEqual(LAMP_ALGAE_TARGET_COVER);
      expect(facts.fragileGrowth).toBeGreaterThanOrEqual(LAMP_ALGAE_FRAGILE_GROWTH);
    },
    LONG_TEST_MS,
  );

  it.each([0, LAMP_MIN_HOURS])(
    'mauvais geste : lampe éteinte ou au minimum (%i h), la consigne d’éclairage reste fausse',
    (hours) => {
      const run = startRun();
      testWater(run);
      setLamp(run, hours);
      scrapeAll(run);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(1);
      // Les algues ne repoussent pas, mais la ludwigia ne pousse plus.
      expect(algaeCoverage(run.world.water.algae)).toBe(0);
      expect(scenarioFacts(run.world).fragileGrowth).toBe(0);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : racler sans baisser la lampe, les algues repoussent et rien ne se coche',
    () => {
      const run = startRun();
      testWater(run);
      scrapeAll(run);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(1);
      expect(algaeCoverage(run.world.water.algae)).toBeGreaterThan(LAMP_ALGAE_TARGET_COVER);
    },
    LONG_TEST_MS,
  );

  it(
    'lampe réglée puis éteinte après la consigne : la vérification reste fausse',
    () => {
      const run = startRun();
      testWater(run);
      setLamp(run, 9);
      scrapeAll(run);
      setLamp(run, 0);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(CHECK);
    },
    LONG_TEST_MS,
  );

  it(
    'lampe à 12 h : au-dessus de la plage, la consigne d’éclairage reste fausse',
    () => {
      const run = startRun();
      testWater(run);
      setLamp(run, 12);
      expect(run.progress.done).toBe(1);
    },
    LONG_TEST_MS,
  );

  it('import JSON : exporté puis relu à l’identique', () => {
    expect(parseScenario(exportScenario(LAMP_ALGAE_SCENARIO))).toEqual({
      ok: true,
      scenario: LAMP_ALGAE_SCENARIO,
    });
  });
});

describe('condition « lighting-balance » (#1288)', () => {
  const condition = { min: 8, max: 10, coverage: 0.15, growth: 5 };
  const at = (lighting: number, algaeCoverage: number, fragileGrowth: number) =>
    lightingBalanced(condition, { lighting, algaeCoverage, fragileGrowth });

  it('vraie dans la plage d’éclairage, bornes incluses, algues et pousse au seuil', () => {
    expect(at(8, 0.15, 5)).toBe(true);
    expect(at(10, 0, 13)).toBe(true);
    expect(at(9, 0.1, 5)).toBe(true);
  });

  it('fausse hors de la plage, au-dessus des algues, sous la pousse, sans plante fragile', () => {
    expect(at(7, 0, 13)).toBe(false);
    expect(at(7.99, 0, 13)).toBe(false);
    expect(at(10.01, 0, 13)).toBe(false);
    expect(at(0, 0, 13)).toBe(false);
    expect(at(24, 0, 13)).toBe(false);
    expect(at(9, 0.150001, 13)).toBe(false);
    expect(at(9, 0, 4.99)).toBe(false);
    expect(at(9, 0, NO_FRAGILE_PLANT)).toBe(false);
  });

  it('un relevé non fini ne la rend jamais vraie', () => {
    expect(at(Number.NaN, 0, 13)).toBe(false);
    expect(at(9, Number.NaN, 13)).toBe(false);
    expect(at(9, 0, Number.NaN)).toBe(false);
    expect(at(9, Number.NEGATIVE_INFINITY, 13)).toBe(false);
    expect(at(9, 0, Number.POSITIVE_INFINITY)).toBe(false);
    expect(at(Number.POSITIVE_INFINITY, 0, 13)).toBe(false);
  });

  it('passe par conditionMet avec le relevé du bac', () => {
    const run = startRun();
    const facts = scenarioFacts(run.world);
    const kind: ScenarioCondition = { kind: 'lighting-balance', ...condition };
    expect(conditionMet(kind, run.progress, { ...facts, lighting: 9, algaeCoverage: 0.1 })).toBe(
      false,
    );
    expect(
      conditionMet(kind, run.progress, {
        ...facts,
        lighting: 9,
        algaeCoverage: 0.1,
        fragileGrowth: 5,
      }),
    ).toBe(true);
  });

  it('bornes : durées dans [0, 24] et ordonnées, couverture dans [0, 1], pousse bornée', () => {
    const reason = (min: number, max: number, coverage: number, growth: number) =>
      lightingBalanceUnreachable({ min, max, coverage, growth });
    expect(reason(8, 10, 0.15, 5)).toBeNull();
    expect(reason(0, MAX_LIGHTING_HOURS, 1, MAX_SAVED_PLANT_GROWTH)).toBeNull();
    expect(reason(9, 9, 0, 0)).toBeNull();
    for (const [min, max, coverage, growth] of [
      [-1, 10, 0.1, 1],
      [8, MAX_LIGHTING_HOURS + 1, 0.1, 1],
      [Number.NaN, 10, 0.1, 1],
      [8, Number.POSITIVE_INFINITY, 0.1, 1],
      [11, 10, 0.1, 1],
      [8, 10, -0.01, 1],
      [8, 10, 1.01, 1],
      [8, 10, Number.NaN, 1],
      [8, 10, 0.1, -1],
      [8, 10, 0.1, MAX_SAVED_PLANT_GROWTH + 1],
      [8, 10, 0.1, Number.NaN],
    ]) {
      expect(reason(min, max, coverage, growth), `${min} ${max} ${coverage} ${growth}`).not.toBe(
        null,
      );
    }
    expect(reason(11, 10, 0.1, 1)).toContain('minimal');
    const bad: ScenarioCondition = { kind: 'lighting-balance', ...condition, min: 12 };
    expect(isCareCondition(bad)).toBe(true);
    expect(isCareCondition(bad) && careUnreachable(bad)).toContain('éclairage');
    expect(unreachable(bad)).not.toBeNull();
  });

  it('validateScenario refuse une consigne d’éclairage impossible', () => {
    const patched: ClassroomScenario = {
      ...LAMP_ALGAE_SCENARIO,
      steps: LAMP_ALGAE_SCENARIO.steps.map((step) =>
        step.id === 'light'
          ? { ...step, condition: { kind: 'lighting-balance', ...condition, max: 30 } }
          : step,
      ),
    };
    expect(validateScenario(patched).ok).toBe(false);
  });
});
