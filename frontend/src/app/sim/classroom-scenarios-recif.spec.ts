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
  CLOWN_PREFERRED,
  REEF_ANEMONES_CHANGE_PERCENT,
  REEF_ANEMONES_GUESTS,
  REEF_ANEMONES_MAX_NITRATE,
  REEF_ANEMONES_POPULATION,
  REEF_ANEMONES_RATION,
  REEF_ANEMONES_SCENARIO,
  REEF_ANEMONES_START_NITRATE,
  REEF_ANEMONES_TEMPERATURE,
} from './classroom-scenario-reef-anemones';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { environmentById, environmentWater, livesIn } from './environment';
import { FOOD_PER_DROP } from './food';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { setPopulationInPlace } from './population';
import { countAnemoneGuests, ANEMONE_GUEST_COUNT_BOUNDS } from './scenario-anemone-guests';
import { careUnreachable, isCareCondition } from './scenario-care-conditions';
import { validateScenario } from './scenario-validation';
import { SPECIES, type SpeciesId } from './species';
import {
  advanceInPlace,
  bondedCount,
  feedInPlace,
  worldAnemoneHomes,
  worldFeatures,
} from './world';
import type { MutableWorld } from './world-types';
import { changeWaterInPlace, type MutableWaterState } from './water';
import { COMPOUND_THRESHOLDS } from './water-quality';

/** Pas fins (`SIM_DT`) d'une seconde de jeu. */
const SECOND_STEPS = 60;

/** Délai des tests qui simulent plusieurs minutes de jeu (lents sous couverture, en CI). */
const LONG_TIMEOUT_MS = 60_000;

/** Partie simulée. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(REEF_ANEMONES_SCENARIO);
  return { world, progress: startScenario(REEF_ANEMONES_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(REEF_ANEMONES_SCENARIO, run.progress, scenarioFacts(run.world));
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

/** « Changer l'eau » du panneau Eau et matériel. */
function changeWater(run: Run): void {
  changeWaterInPlace(run.world.water as MutableWaterState, 'recif');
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

/** Fait avancer `run` de `seconds` secondes de jeu à pas fins, en suivant les consignes. */
function runSeconds(run: Run, seconds: number): void {
  for (let s = 0; s < seconds; s++) {
    advanceInPlace(run.world, SECOND_STEPS);
    follow(run);
  }
}

/** Instantané neutre pour les tests de la condition seule. */
function factsWith(anemoneGuests: number): ScenarioFacts {
  return { ...scenarioFacts(scenarioStartWorld(REEF_ANEMONES_SCENARIO)), anemoneGuests };
}

describe('scénario « Le récif et ses anémones » (#1275)', () => {
  it('valide, proposé treizième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(REEF_ANEMONES_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('recif-anemones')).toBe(REEF_ANEMONES_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-13)).toBe(REEF_ANEMONES_SCENARIO);
    expect(REEF_ANEMONES_SCENARIO.level).toBe('decouverte');
    expect(REEF_ANEMONES_SCENARIO.durationMinutes).toBe(15);
    expect(REEF_ANEMONES_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'water',
      'guests',
      'feed',
    ]);
    const run = startRun();
    expect(run.progress.done).toBe(0);
    for (const step of REEF_ANEMONES_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
    }
  });

  it('bac de départ : récif, deux anémones sans poisson-clown, nitrates à surveiller, 26 °C', () => {
    const { world } = startRun();
    expect(world.environment).toBe('recif');
    expect(worldFeatures(world).anemones).toHaveLength(2);
    expect(world.entities).toHaveLength(REEF_ANEMONES_POPULATION[0].count);
    expect(world.entities.every((animal) => animal.species === 'chirurgien')).toBe(true);
    expect(scenarioFacts(world).anemoneGuests).toBe(0);
    expect(world.water.nitrate).toBeCloseTo(REEF_ANEMONES_START_NITRATE, 6);
    expect(REEF_ANEMONES_MAX_NITRATE).toBe(COMPOUND_THRESHOLDS.nitrate.watch);
    expect(REEF_ANEMONES_START_NITRATE).toBeGreaterThan(REEF_ANEMONES_MAX_NITRATE);
    expect(REEF_ANEMONES_START_NITRATE).toBeLessThan(COMPOUND_THRESHOLDS.nitrate.bad);
    expect(world.water.temperature).toBe(REEF_ANEMONES_TEMPERATURE);
    expect(REEF_ANEMONES_TEMPERATURE).toBeGreaterThanOrEqual(CLOWN_PREFERRED.min);
    expect(REEF_ANEMONES_TEMPERATURE).toBeLessThanOrEqual(CLOWN_PREFERRED.max);
    expect(REEF_ANEMONES_RATION).toBe(FOOD_PER_DROP);
    expect(REEF_ANEMONES_GUESTS).toBe(2);
    expect(REEF_ANEMONES_CHANGE_PERCENT).toBe(30);
  });

  it('seul le poisson-clown du récif s’attache à une anémone', () => {
    const reef = environmentById('recif').species;
    expect(livesIn('recif', 'clown')).toBe(true);
    expect(reef.filter((species) => SPECIES[species].anemone !== undefined)).toEqual(['clown']);
  });

  it('un changement d’eau ramène les nitrates sous le seuil : 17,5 mg/L', () => {
    const run = startRun();
    changeWater(run);
    expect(run.world.water.nitrate).toBeCloseTo(17.5, 6);
    expect(run.world.water.nitrate).toBeLessThanOrEqual(REEF_ANEMONES_MAX_NITRATE);
  });

  it('dans l’ordre : mesure, changement d’eau, couple de poissons-clowns, un clic', () => {
    const run = startRun();
    testWater(run);
    expect(follow(run)).toBe(1);

    changeWater(run);
    expect(follow(run)).toBe(2);

    add(run, 'clown', REEF_ANEMONES_GUESTS);
    expect(scenarioFacts(run.world).anemoneGuests).toBe(REEF_ANEMONES_GUESTS);
    expect(bondedCount(run.world.entities)).toBe(REEF_ANEMONES_GUESTS);
    expect(follow(run)).toBe(3);

    feedOnce(run.world);
    expect(follow(run)).toBe(REEF_ANEMONES_SCENARIO.steps.length);
  });

  it('les poissons-clowns ajoutés vont vers une anémone et restent près d’elle', () => {
    const run = startRun();
    add(run, 'clown', REEF_ANEMONES_GUESTS);
    runSeconds(run, 30);
    const homes = worldAnemoneHomes(run.world);
    const clowns = run.world.entities.filter((animal) => animal.species === 'clown');
    expect(clowns).toHaveLength(REEF_ANEMONES_GUESTS);
    for (const clown of clowns) {
      const nearest = Math.min(
        ...homes.map((home) => Math.hypot(clown.x - home.x, clown.z - home.z)),
      );
      expect(nearest).toBeLessThan(0.3);
    }
  });

  it(
    'après le changement d’eau et une petite ration, les nitrates restent sous le seuil',
    () => {
      const run = startRun();
      changeWater(run);
      add(run, 'clown', REEF_ANEMONES_GUESTS);
      feedOnce(run.world);
      advanceInPlace(run.world, SECOND_STEPS * 60 * 3);
      expect(run.world.water.nitrate).toBeLessThan(REEF_ANEMONES_MAX_NITRATE);
    },
    LONG_TIMEOUT_MS,
  );

  it('le mauvais geste : installer les poissons-clowns sans changer l’eau, pas de fin', () => {
    const run = startRun();
    testWater(run);
    expect(follow(run)).toBe(1);
    add(run, 'clown', REEF_ANEMONES_GUESTS);
    feedOnce(run.world);
    runSeconds(run, 5);
    expect(run.progress.done).toBe(1);
  });

  it('le mauvais geste : un autre animal du récif ne coche pas l’installation', () => {
    const run = startRun();
    testWater(run);
    changeWater(run);
    expect(follow(run)).toBe(2);
    const others = environmentById('recif').species.filter((species) => species !== 'clown');
    expect(others.length).toBeGreaterThan(0);
    for (const species of others) {
      add(run, species);
      expect(follow(run), species).toBe(2);
    }
    feedOnce(run.world);
    runSeconds(run, 5);
    expect(run.progress.done).toBe(2);
    expect(scenarioFacts(run.world).anemoneGuests).toBe(0);
  });

  it('le mauvais geste : une poignée de nourriture laisse la ration fausse, pas de fin', () => {
    const run = startRun();
    testWater(run);
    changeWater(run);
    add(run, 'clown', REEF_ANEMONES_GUESTS);
    expect(follow(run)).toBe(3);
    for (let click = 0; click < 4; click++) {
      feedOnce(run.world);
    }
    runSeconds(run, 5);
    expect(run.progress.done).toBe(3);
  });

  it('un seul poisson-clown ne suffit pas : il en faut un couple', () => {
    const run = startRun();
    testWater(run);
    changeWater(run);
    add(run, 'clown');
    expect(follow(run)).toBe(2);
    add(run, 'clown');
    expect(follow(run)).toBe(3);
  });
});

describe('condition « anemone-guests-at-least » (#1275)', () => {
  it('compte les poissons-clowns, pas les autres animaux', () => {
    expect(countAnemoneGuests([])).toBe(0);
    expect(
      countAnemoneGuests([
        { species: 'clown' },
        { species: 'chirurgien' },
        { species: 'crevette' },
        { species: 'clown' },
        { species: 'neon' },
      ]),
    ).toBe(2);
  });

  it('au moins `count` : bornes incluses, fausse en dessous', () => {
    const at = (count: number, guests: number) =>
      conditionMet(
        { kind: 'anemone-guests-at-least', count },
        startRun().progress,
        factsWith(guests),
      );
    expect(at(1, 0)).toBe(false);
    expect(at(1, 1)).toBe(true);
    expect(at(2, 1)).toBe(false);
    expect(at(2, 2)).toBe(true);
    expect(at(MAX_TOTAL_FISH, MAX_TOTAL_FISH - 1)).toBe(false);
    expect(at(MAX_TOTAL_FISH, MAX_TOTAL_FISH)).toBe(true);
  });

  it('un relevé non fini ne la rend jamais vraie', () => {
    const condition: ScenarioCondition = { kind: 'anemone-guests-at-least', count: 1 };
    for (const guests of [Number.NaN, Number.NEGATIVE_INFINITY]) {
      expect(conditionMet(condition, startRun().progress, factsWith(guests)), String(guests)).toBe(
        false,
      );
    }
  });

  it('seuil entier dans [1, MAX_TOTAL_FISH] ; hors bornes, non entier ou non fini : inatteignable', () => {
    expect(ANEMONE_GUEST_COUNT_BOUNDS).toEqual([1, MAX_TOTAL_FISH]);
    for (const count of [1, 2, MAX_TOTAL_FISH]) {
      const condition: ScenarioCondition = { kind: 'anemone-guests-at-least', count };
      expect(isCareCondition(condition)).toBe(true);
      expect(unreachable(condition), String(count)).toBeNull();
    }
    for (const count of [0, -1, 0.5, MAX_TOTAL_FISH + 1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const condition = { kind: 'anemone-guests-at-least', count } as const;
      expect(careUnreachable(condition), String(count)).not.toBeNull();
      expect(unreachable(condition), String(count)).not.toBeNull();
    }
  });
});
