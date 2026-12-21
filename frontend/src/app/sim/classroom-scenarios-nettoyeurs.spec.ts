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
  SCAVENGERS_POPULATION,
  SCAVENGERS_ROT_SECONDS,
  SCAVENGERS_SCENARIO,
  SCAVENGERS_START_LEFTOVERS,
  SCAVENGERS_WANTED,
} from './classroom-scenario-scavengers';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { environmentWater, livesIn } from './environment';
import { FOOD_GROUND_SECONDS, FOOD_PER_DROP, isLanded } from './food';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { setPopulationInPlace } from './population';
import { isScavenger, SCAVENGERS } from './scavenging';
import { careUnreachable, isCareCondition } from './scenario-care-conditions';
import { countScavengers, SCAVENGER_COUNT_BOUNDS } from './scenario-scavengers';
import { countSludge } from './scenario-sludge';
import { validateScenario } from './scenario-validation';
import type { SpeciesId } from './species';
import { advanceInPlace, feedInPlace, siphonWorldInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas fins (`SIM_DT`) d'une seconde de jeu. */
const SECOND_STEPS = 60;

/** Pas fins pour laisser pourrir les restes : 35 secondes de jeu, au-delà des 30 au sol. */
const ROT_STEPS = SECOND_STEPS * 35;

/** Partie simulée. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(SCAVENGERS_SCENARIO);
  return { world, progress: startScenario(SCAVENGERS_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(SCAVENGERS_SCENARIO, run.progress, scenarioFacts(run.world));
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
}

/** Ajoute `count` animaux de l'espèce `species`, comme le panneau Population. */
function add(run: Run, species: SpeciesId, count = 1): void {
  const current = run.world.entities.filter((animal) => animal.species === species).length;
  setPopulationInPlace(run.world, species, current + count);
}

/** Un clic sur « Nourrir », au milieu du bac. */
function feedOnce(world: MutableWorld): void {
  const water = environmentWater(world);
  feedInPlace(world, (water.minX + water.maxX) / 2, (water.minZ + water.maxZ) / 2);
}

/** Rayons verticaux, un au-dessus de chaque granulé : un passage de siphon sur tout le sol. */
function siphonEverything(world: MutableWorld): number {
  const top = environmentWater(world).maxY + 1;
  const rays = world.food.map((pellet) => ({
    origin: [pellet.x, top, pellet.z] as const,
    direction: [0, -1, 0] as const,
  }));
  return siphonWorldInPlace(world, rays).food;
}

/** Fait avancer `run` de `seconds` secondes de jeu à pas fins, en suivant les consignes. */
function runSeconds(run: Run, seconds: number): void {
  for (let s = 0; s < seconds; s++) {
    advanceInPlace(run.world, SECOND_STEPS);
    follow(run);
  }
}

/** Instantané neutre pour les tests de la condition seule. */
function factsWith(scavengers: number): ScenarioFacts {
  return { ...scenarioFacts(scenarioStartWorld(SCAVENGERS_SCENARIO)), scavengers };
}

describe('scénario « Les nettoyeurs du fond » (#1274)', () => {
  it('valide, proposé quatorzième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(SCAVENGERS_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('nettoyeurs-fond')).toBe(SCAVENGERS_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-14)).toBe(SCAVENGERS_SCENARIO);
    expect(SCAVENGERS_SCENARIO.level).toBe('decouverte');
    expect(SCAVENGERS_SCENARIO.durationMinutes).toBe(15);
    expect(SCAVENGERS_SCENARIO.steps.map((step) => step.id)).toEqual([
      'look',
      'add',
      'feed',
      'check',
    ]);
    const run = startRun();
    expect(run.progress.done).toBe(0);
    for (const step of SCAVENGERS_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
    }
  });

  it('bac de départ : huit néons, aucun nettoyeur, restes posés au fond', () => {
    const { world } = startRun();
    expect(world.entities).toHaveLength(SCAVENGERS_POPULATION[0].count);
    expect(world.entities.every((animal) => animal.species === 'neon')).toBe(true);
    expect(SCAVENGERS_START_LEFTOVERS).toBe(4 * FOOD_PER_DROP);
    expect(world.food).toHaveLength(SCAVENGERS_START_LEFTOVERS);
    expect(world.food.every(isLanded)).toBe(true);
    const facts = scenarioFacts(world);
    expect(facts.scavengers).toBe(0);
    expect(facts.sludge).toBe(SCAVENGERS_START_LEFTOVERS);
    expect(SCAVENGERS_ROT_SECONDS).toBe(FOOD_GROUND_SECONDS);
    expect(SCAVENGERS_WANTED).toBe(1);
  });

  it('les nettoyeurs proposés vivent dans le bac tropical et sont des charognards', () => {
    for (const species of ['cerise', 'neritine'] as const) {
      expect(livesIn('tropical', species), species).toBe(true);
      expect(isScavenger(species), species).toBe(true);
    }
    expect(Object.keys(SCAVENGERS).sort()).toEqual(['cerise', 'neritine']);
  });

  for (const species of ['cerise', 'neritine'] as const) {
    it(`dans l’ordre, avec une ${species} : constat, ajout, ration, fond propre`, () => {
      const run = startRun();
      testWater(run);
      expect(follow(run)).toBe(1);

      add(run, species);
      expect(scenarioFacts(run.world).scavengers).toBe(1);
      expect(follow(run)).toBe(2);

      feedOnce(run.world);
      expect(follow(run)).toBe(3);

      runSeconds(run, 2 * SCAVENGERS_ROT_SECONDS);
      expect(run.progress.done).toBe(SCAVENGERS_SCENARIO.steps.length);
      expect(countSludge(run.world.food)).toBe(0);
    });
  }

  it('le nettoyeur mange des restes : un granulé par repas, le reste pourrit', () => {
    const alone = startRun();
    const helped = startRun();
    add(helped, 'cerise', 3);
    advanceInPlace(alone.world, SECOND_STEPS * 5);
    advanceInPlace(helped.world, SECOND_STEPS * 5);
    // Chaque crevette affamée mange un granulé posé, puis plus rien tant qu'elle est rassasiée.
    expect(countSludge(alone.world.food)).toBe(SCAVENGERS_START_LEFTOVERS);
    expect(countSludge(helped.world.food)).toBe(SCAVENGERS_START_LEFTOVERS - 3);
    // Les restes non mangés pourrissent : moins d'ammoniaque avec les nettoyeurs, sans miracle.
    advanceInPlace(alone.world, ROT_STEPS);
    advanceInPlace(helped.world, ROT_STEPS);
    expect(countSludge(alone.world.food)).toBe(0);
    expect(countSludge(helped.world.food)).toBe(0);
    expect(helped.world.water.ammonia).toBeLessThan(alone.world.water.ammonia);
  });

  it('le mauvais geste : siphonner à la place ; l’ajout reste à faire, pas de fin', () => {
    const run = startRun();
    testWater(run);
    expect(follow(run)).toBe(1);
    expect(siphonEverything(run.world)).toBe(SCAVENGERS_START_LEFTOVERS);
    expect(scenarioFacts(run.world).sludge).toBe(0);
    feedOnce(run.world);
    runSeconds(run, 2 * SCAVENGERS_ROT_SECONDS);
    expect(run.progress.done).toBe(1);
    expect(scenarioFacts(run.world).scavengers).toBe(0);
  });

  it('un poisson qui n’est pas un charognard (néon, guppy, corydoras) ne coche pas l’ajout', () => {
    const run = startRun();
    testWater(run);
    for (const species of ['neon', 'guppy', 'corydora'] as const) {
      add(run, species);
      expect(follow(run), species).toBe(1);
    }
    expect(scenarioFacts(run.world).scavengers).toBe(0);
  });

  it('sans nouvelle ration, la vérification attend : le fond n’est pas vérifié trop tôt', () => {
    const run = startRun();
    testWater(run);
    add(run, 'cerise');
    expect(follow(run)).toBe(2);
    runSeconds(run, 2 * SCAVENGERS_ROT_SECONDS);
    expect(countSludge(run.world.food)).toBe(0);
    expect(run.progress.done).toBe(2);
  });
});

describe('condition « scavengers-at-least » (#1274)', () => {
  it('compte les crevettes cerises et les néritines, pas les autres animaux', () => {
    expect(countScavengers([])).toBe(0);
    expect(
      countScavengers([
        { species: 'cerise' },
        { species: 'neon' },
        { species: 'neritine' },
        { species: 'corydora' },
        { species: 'ancistrus' },
      ]),
    ).toBe(2);
  });

  it('au moins `count` : bornes incluses, fausse en dessous', () => {
    const at = (count: number, scavengers: number) =>
      conditionMet(
        { kind: 'scavengers-at-least', count },
        startRun().progress,
        factsWith(scavengers),
      );
    expect(at(1, 0)).toBe(false);
    expect(at(1, 1)).toBe(true);
    expect(at(3, 2)).toBe(false);
    expect(at(3, 3)).toBe(true);
    expect(at(MAX_TOTAL_FISH, MAX_TOTAL_FISH - 1)).toBe(false);
    expect(at(MAX_TOTAL_FISH, MAX_TOTAL_FISH)).toBe(true);
  });

  it('un relevé non fini ne la rend jamais vraie', () => {
    const condition: ScenarioCondition = { kind: 'scavengers-at-least', count: 1 };
    for (const scavengers of [Number.NaN, Number.NEGATIVE_INFINITY]) {
      expect(
        conditionMet(condition, startRun().progress, factsWith(scavengers)),
        String(scavengers),
      ).toBe(false);
    }
  });

  it('seuil entier dans [1, MAX_TOTAL_FISH] ; hors bornes, non entier ou non fini : inatteignable', () => {
    expect(SCAVENGER_COUNT_BOUNDS).toEqual([1, MAX_TOTAL_FISH]);
    for (const count of [1, 2, MAX_TOTAL_FISH]) {
      const condition: ScenarioCondition = { kind: 'scavengers-at-least', count };
      expect(isCareCondition(condition)).toBe(true);
      expect(unreachable(condition), String(count)).toBeNull();
    }
    for (const count of [0, -1, 0.5, MAX_TOTAL_FISH + 1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const condition = { kind: 'scavengers-at-least', count } as const;
      expect(careUnreachable(condition), String(count)).not.toBeNull();
      expect(unreachable(condition), String(count)).not.toBeNull();
    }
  });
});
