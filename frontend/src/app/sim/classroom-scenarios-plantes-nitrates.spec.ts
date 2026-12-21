// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  ALGAE_NITRATE_LIMIT,
  ALGAE_VISIBLE_COVERAGE,
  ALGAE_WATCH_COVERAGE,
  algaeCoverage,
} from './algae';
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
  NITRATE_PLANTS_SCENARIO,
  NITRATE_PLANTS_START_COVER,
  NITRATE_PLANTS_START_NITRATE,
  NITRATE_PLANTS_TARGET_COVER,
  NITRATE_PLANTS_TARGET_NITRATE,
  NITRATE_PLANTS_TO_ADD,
  NITRATE_PLANTS_UPTAKE,
  NITRATE_PLANTS_WAIT_DAYS,
} from './classroom-scenario-nitrate-plants';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { addDecorItem, setDecorInPlace, type DecorChoiceId } from './decor-edit';
import { isFilterCycling } from './filter-maturation';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { careUnreachable } from './scenario-care-conditions';
import { nitrateAlgaeMet, nitrateAlgaeUnreachable } from './scenario-nitrate-algae';
import { validateScenario } from './scenario-validation';
import { NORMAL_CARE, runScenario } from './testing/ecosystem-scenario';
import { cloneWorld } from './world';
import { MAX_CONCENTRATIONS } from './water-units';
import type { MutableWorld, World } from './world-types';

/** Jours de jeu laissés au bon geste comme au mauvais (35 min à la vitesse ×4). */
const MAX_DAYS = 7;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

const STEPS = NITRATE_PLANTS_SCENARIO.steps.length;

/** Positions des plantes posées, en coordonnées du sable (toutes acceptées par l'éditeur). */
const SPOTS = [-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, -0.35, -0.15, 0.15];

/** Partie simulée. */
interface Run {
  world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(NITRATE_PLANTS_SCENARIO);
  return { world, progress: startScenario(NITRATE_PLANTS_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(NITRATE_PLANTS_SCENARIO, run.progress, scenarioFacts(run.world));
  return run.progress.done;
}

/** « Fait » sur « Test de l'eau » du panneau Entretien. */
function testWater(run: Run): number {
  run.world.maintenance = maintenanceDone(
    run.world.maintenance ?? initialMaintenance(0),
    'waterTest',
    run.world.time,
  );
  return follow(run);
}

/** Pose `count` plantes `choice` à l'éditeur de décor, comme un clic par plante. */
function plant(run: Run, choice: DecorChoiceId, count: number): number {
  const { world } = run;
  let decor = world.decor;
  for (let i = 0; i < count; i++) {
    const z = choice === 'floating' ? (i % 2 === 0 ? 0.05 : -0.05) : i % 2 === 0 ? -0.17 : -0.1;
    const next = addDecorItem(decor, choice, { x: SPOTS[i], z }, world.seed, world.environment);
    if (next === null) {
      throw new Error(`pose refusée : ${choice} n° ${i + 1}`);
    }
    decor = next;
  }
  setDecorInPlace(world, decor);
  return follow(run);
}

/**
 * Fait tourner `run` jour par jour, nourri comme d'habitude, en suivant les consignes à la fin de
 * chaque jour. Renvoie le jour (1 = premier) où la dernière consigne s'est cochée, 0 sinon.
 */
function runDays(run: Run, days: number): number {
  for (let day = 1; day <= days; day++) {
    const { world } = runScenario({
      world: run.world,
      care: { feedEverySeconds: NORMAL_CARE.feedEverySeconds },
      days: 1,
    });
    run.world = cloneWorld(world);
    if (follow(run) === STEPS) {
      return day;
    }
  }
  return 0;
}

/** Relevé simple de `world` : nitrates et couverture des algues. */
function reading(world: World): { nitrate: number; cover: number } {
  return { nitrate: world.water.nitrate, cover: algaeCoverage(world.water.algae) };
}

describe('scénario « Les plantes qui boivent les nitrates » (#1291)', () => {
  it('valide, proposé cinquième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(NITRATE_PLANTS_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('plantes-boivent-nitrates')).toBe(NITRATE_PLANTS_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-5)).toBe(NITRATE_PLANTS_SCENARIO);
    expect(NITRATE_PLANTS_SCENARIO.level).toBe('intermediaire');
    expect(NITRATE_PLANTS_SCENARIO.durationMinutes).toBe(30);
    expect(NITRATE_PLANTS_SCENARIO.steps.map((step) => step.condition)).toEqual([
      { kind: 'maintenance-done', task: 'waterTest' },
      { kind: 'plants-at-least', count: NITRATE_PLANTS_TO_ADD },
      { kind: 'days-elapsed-at-least', days: NITRATE_PLANTS_WAIT_DAYS },
      {
        kind: 'nitrate-algae-at-most',
        nitrate: NITRATE_PLANTS_TARGET_NITRATE,
        coverage: NITRATE_PLANTS_TARGET_COVER,
      },
    ]);
    const run = startRun();
    for (const step of NITRATE_PLANTS_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
      expect(unreachable(step.condition), step.id).toBeNull();
    }
  });

  it('part d’un bac tropical mûr sans plantes, six néons, nitrates élevés, algues naissantes', () => {
    const world = scenarioStartWorld(NITRATE_PLANTS_SCENARIO);
    const facts = scenarioFacts(world);
    expect(world.environment).toBe('tropical');
    expect(isFilterCycling(world.water)).toBe(false);
    expect(world.entities.length).toBe(6);
    expect(facts.plants).toBe(0);
    expect(facts.compounds.nitrate).toBe(NITRATE_PLANTS_START_NITRATE);
    expect(facts.algaeCoverage).toBeCloseTo(NITRATE_PLANTS_START_COVER, 12);
  });

  it('seuils tirés de la simulation : nitrates au-dessus du seuil des algues, algues visibles', () => {
    expect(NITRATE_PLANTS_TARGET_NITRATE).toBe(ALGAE_NITRATE_LIMIT);
    expect(NITRATE_PLANTS_START_NITRATE).toBeGreaterThan(ALGAE_NITRATE_LIMIT);
    expect(NITRATE_PLANTS_START_COVER).toBeGreaterThan(ALGAE_VISIBLE_COVERAGE);
    expect(NITRATE_PLANTS_START_COVER).toBeLessThan(NITRATE_PLANTS_TARGET_COVER);
    expect(NITRATE_PLANTS_TARGET_COVER).toBeLessThan(ALGAE_WATCH_COVERAGE);
    expect(NITRATE_PLANTS_UPTAKE.flottante).toBeGreaterThan(NITRATE_PLANTS_UPTAKE.rapide);
    expect(NITRATE_PLANTS_UPTAKE.rapide).toBeGreaterThan(NITRATE_PLANTS_UPTAKE.lente);
  });

  it(
    'bon geste : dix radeaux de salvinia terminent le scénario en cinq jours au plus',
    () => {
      const run = startRun();
      expect(testWater(run)).toBe(1);
      expect(plant(run, 'floating', NITRATE_PLANTS_TO_ADD)).toBe(2);
      const day = runDays(run, MAX_DAYS);
      expect(day).toBeGreaterThanOrEqual(NITRATE_PLANTS_WAIT_DAYS);
      expect(day).toBeLessThanOrEqual(5);
      const { nitrate, cover } = reading(run.world);
      expect(nitrate).toBeLessThanOrEqual(NITRATE_PLANTS_TARGET_NITRATE);
      expect(cover).toBeLessThanOrEqual(NITRATE_PLANTS_TARGET_COVER);
    },
    LONG_TEST_MS,
  );

  it(
    `mauvais geste : douze touffes lentes ne le terminent pas en ${MAX_DAYS} jours, les nitrates montent`,
    () => {
      const run = startRun();
      testWater(run);
      // « Planter » se coche : le piège est dans le type de plante, pas dans le nombre.
      expect(plant(run, 'tuft', SPOTS.length)).toBe(2);
      expect(runDays(run, MAX_DAYS)).toBe(0);
      expect(run.progress.done).toBe(3);
      const { nitrate, cover } = reading(run.world);
      expect(nitrate).toBeGreaterThan(NITRATE_PLANTS_START_NITRATE);
      expect(cover).toBeGreaterThan(ALGAE_WATCH_COVERAGE);
    },
    LONG_TEST_MS,
  );

  it(
    `dix grandes plantes (égéria) ne le terminent pas en ${MAX_DAYS} jours : d’où la salvinia conseillée`,
    () => {
      const run = startRun();
      testWater(run);
      expect(plant(run, 'tall', NITRATE_PLANTS_TO_ADD)).toBe(2);
      expect(runDays(run, MAX_DAYS)).toBe(0);
      expect(reading(run.world).nitrate).toBeGreaterThan(NITRATE_PLANTS_TARGET_NITRATE);
    },
    LONG_TEST_MS,
  );

  it(
    'sans plante, les algues dépassent la couverture visée en trois jours',
    () => {
      const run = startRun();
      testWater(run);
      runDays(run, NITRATE_PLANTS_WAIT_DAYS);
      expect(run.progress.done).toBe(1);
      expect(reading(run.world).cover).toBeGreaterThan(NITRATE_PLANTS_TARGET_COVER);
    },
    LONG_TEST_MS,
  );

  it(
    'déterministe : même geste, mêmes relevés',
    () => {
      const first = startRun();
      const second = startRun();
      for (const run of [first, second]) {
        testWater(run);
        plant(run, 'floating', NITRATE_PLANTS_TO_ADD);
        runDays(run, 2);
      }
      expect(reading(second.world)).toEqual(reading(first.world));
    },
    LONG_TEST_MS,
  );
});

describe('condition « nitrate-algae-at-most » (#1291)', () => {
  const condition = { nitrate: 20, coverage: 0.2 };
  const facts = (nitrate: number, algaeCoverage: number) => ({
    compounds: { nitrate },
    algaeCoverage,
  });

  it('vraie aux seuils exacts et en dessous, sur le même relevé', () => {
    expect(nitrateAlgaeMet(condition, facts(20, 0.2))).toBe(true);
    expect(nitrateAlgaeMet(condition, facts(0, 0))).toBe(true);
  });

  it('fausse dès qu’un seuil est dépassé, même de peu', () => {
    expect(nitrateAlgaeMet(condition, facts(20.001, 0))).toBe(false);
    expect(nitrateAlgaeMet(condition, facts(0, 0.2001))).toBe(false);
    expect(nitrateAlgaeMet(condition, facts(24, 0.4))).toBe(false);
  });

  it('jamais vraie sur un relevé non fini', () => {
    for (const value of [Number.NaN, Infinity, -Infinity]) {
      expect(nitrateAlgaeMet(condition, facts(value, 0)), `nitrates ${value}`).toBe(false);
      expect(nitrateAlgaeMet(condition, facts(10, value)), `couverture ${value}`).toBe(false);
    }
  });

  it('bornes : nitrates dans [0, max[, couverture dans [0, 1]', () => {
    const max = MAX_CONCENTRATIONS.nitrate;
    for (const ok of [
      { nitrate: 0, coverage: 0 },
      { nitrate: max - 0.01, coverage: 1 },
    ]) {
      expect(nitrateAlgaeUnreachable(ok), JSON.stringify(ok)).toBeNull();
      expect(careUnreachable({ kind: 'nitrate-algae-at-most', ...ok })).toBeNull();
    }
    for (const bad of [
      { nitrate: -0.01, coverage: 0.2 },
      { nitrate: max, coverage: 0.2 },
      { nitrate: Number.NaN, coverage: 0.2 },
      { nitrate: Infinity, coverage: 0.2 },
      { nitrate: 20, coverage: -0.01 },
      { nitrate: 20, coverage: 1.01 },
      { nitrate: 20, coverage: Number.NaN },
    ]) {
      expect(nitrateAlgaeUnreachable(bad), JSON.stringify(bad)).not.toBeNull();
      expect(careUnreachable({ kind: 'nitrate-algae-at-most', ...bad })).not.toBeNull();
    }
  });
});
