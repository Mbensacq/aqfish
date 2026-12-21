// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { ALGAE_PATCH_COUNT, algaeCoverage, ALGAE_WATCH_COVERAGE } from './algae';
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
  GRAZER_FRAGILE_GROWTH,
  GRAZER_FRAGILE_PLANT,
  GRAZER_LAMP_MIN_HOURS,
  GRAZER_POPULATION,
  GRAZER_SCENARIO,
  GRAZER_START_COVER,
  GRAZER_START_NITRATE,
  GRAZER_TARGET_COVER,
  GRAZER_WAIT_DAYS,
  GRAZER_WANTED,
} from './classroom-scenario-grazer';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import type { DecorItem } from './decor';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { livesIn } from './environment';
import { GRAZERS, HARD_ALGAE_PATCHES } from './grazing';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { isGrowingPlant, MAX_SAVED_PLANT_GROWTH } from './plant-growth';
import { plantSpecies } from './plant-species';
import { setPopulationInPlace } from './population';
import { careUnreachable, isCareCondition } from './scenario-care-conditions';
import {
  countGrazers,
  fragilePlantGrowth,
  grazerBalanceUnreachable,
  invalidFragilePlant,
  isFragilePlant,
  NO_FRAGILE_PLANT,
  withFragilePlant,
} from './scenario-grazer-balance';
import { validateScenario } from './scenario-validation';
import type { SpeciesId } from './species';
import { createDefaultWorld } from './world';
import { setWorldLightingInPlace } from './world-water-care';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = GRAZER_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Brouteurs d'algues du bac tropical. */
const GRAZER_SPECIES = Object.keys(GRAZERS) as SpeciesId[];

const CHECK = GRAZER_SCENARIO.steps.length - 1;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(GRAZER_SCENARIO);
  return { world, progress: startScenario(GRAZER_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(GRAZER_SCENARIO, run.progress, scenarioFacts(run.world));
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

/** Ajoute un animal de l'espèce `species`, comme le panneau Population. */
function add(run: Run, species: SpeciesId): void {
  const current = run.world.entities.filter((animal) => animal.species === species).length;
  setPopulationInPlace(run.world, species, current + 1);
  follow(run);
}

/**
 * Fait avancer `run` à gros pas pendant `limit` secondes au plus, ou jusqu'à la fin du scénario,
 * une petite ration au début de chaque jour de jeu ; renvoie le temps écoulé.
 */
function runFor(run: Run, limit: number): number {
  let elapsed = 0;
  while (run.progress.done < GRAZER_SCENARIO.steps.length && elapsed < limit) {
    if (run.world.time % DAY < BIG_STEP) {
      feedAnimalsInPlace(run.world);
    }
    advanceEcosystemInPlace(run.world, BIG_STEP);
    elapsed += BIG_STEP;
    follow(run);
  }
  return elapsed;
}

/** La plante fragile du bac de `world`. */
function fragileOf(world: MutableWorld): DecorItem {
  const plant = world.decor.find(isFragilePlant);
  expect(plant).toBeDefined();
  return plant as DecorItem;
}

describe('scénario « Le brouteur et la plante fragile » (#1278)', () => {
  it('valide, proposé dixième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(GRAZER_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('brouteur-plante')).toBe(GRAZER_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-10)).toBe(GRAZER_SCENARIO);
    expect(GRAZER_SCENARIO.level).toBe('decouverte');
    expect(GRAZER_SCENARIO.durationMinutes).toBe(15);
    expect(GRAZER_SCENARIO.steps.map((step) => step.id)).toEqual([
      'measure',
      'add',
      'wait',
      'check',
    ]);
    const run = startRun();
    expect(run.progress.done).toBe(0);
    for (const step of GRAZER_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
    }
  });

  it('bac de départ : huit néons, aucun brouteur, algues en prolifération, une ludwigia', () => {
    const { world } = startRun();
    expect(world.environment).toBe('tropical');
    expect(world.entities).toHaveLength(GRAZER_POPULATION[0].count);
    expect(world.entities.every((animal) => animal.species === 'neon')).toBe(true);
    expect(world.water.algae).toEqual(new Array(ALGAE_PATCH_COUNT).fill(GRAZER_START_COVER));
    expect(GRAZER_START_COVER).toBeGreaterThan(ALGAE_WATCH_COVERAGE);
    expect(world.water.nitrate).toBe(GRAZER_START_NITRATE);
    const facts = scenarioFacts(world);
    expect(facts.grazers).toBe(0);
    expect(facts.fragileGrowth).toBe(0);
    // Même décor que le bac tropical par défaut : seule l'espèce de la première plante à tige change.
    const base = createDefaultWorld(1, 'tropical').decor;
    expect(world.decor).toHaveLength(base.length);
    const index = base.findIndex(isGrowingPlant);
    expect(world.decor[index]).toEqual({ ...base[index], species: GRAZER_FRAGILE_PLANT });
    expect(world.decor.filter(isFragilePlant)).toEqual([world.decor[index]]);
    expect(plantSpecies(GRAZER_FRAGILE_PLANT).light).toBe('fort');
    expect(plantSpecies(GRAZER_FRAGILE_PLANT).eatenBy).toEqual([]);
  });

  it('chaque brouteur d’algues vit dans le bac tropical', () => {
    for (const species of GRAZER_SPECIES) {
      expect(livesIn('tropical', species), species).toBe(true);
    }
  });

  it(
    'sans geste : les algues ne bougent pas et la ludwigia pousse ; la consigne d’ajout reste fausse',
    () => {
      const run = startRun();
      testWater(run);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(1);
      expect(algaeCoverage(run.world.water.algae)).toBeCloseTo(GRAZER_START_COVER, 6);
      expect(scenarioFacts(run.world).fragileGrowth).toBeGreaterThanOrEqual(GRAZER_FRAGILE_GROWTH);
    },
    LONG_TEST_MS,
  );

  it.each(GRAZER_SPECIES)(
    'le bon geste avec « %s » : le scénario se termine dans le temps de la séance',
    (species) => {
      const run = startRun();
      testWater(run);
      add(run, species);
      expect(run.progress.done).toBe(2);
      const elapsed = runFor(run, ALLOWED);
      expect(run.progress.done).toBe(GRAZER_SCENARIO.steps.length);
      expect(elapsed).toBeLessThan(ALLOWED);
      expect(elapsed).toBeGreaterThanOrEqual(GRAZER_WAIT_DAYS * DAY);
      const facts = scenarioFacts(run.world);
      expect(facts.algaeCoverage).toBeLessThanOrEqual(GRAZER_TARGET_COVER);
      expect(facts.fragileGrowth).toBeGreaterThanOrEqual(GRAZER_FRAGILE_GROWTH);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : la lampe au minimum à la place du brouteur ne termine pas le scénario',
    () => {
      const run = startRun();
      testWater(run);
      expect(setWorldLightingInPlace(run.world, GRAZER_LAMP_MIN_HOURS)).toBe(true);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(1);
      expect(algaeCoverage(run.world.water.algae)).toBeCloseTo(GRAZER_START_COVER, 6);
      expect(scenarioFacts(run.world).fragileGrowth).toBe(0);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : brouteur et lampe au minimum, les algues partent mais la ludwigia ne pousse plus',
    () => {
      const run = startRun();
      testWater(run);
      setWorldLightingInPlace(run.world, GRAZER_LAMP_MIN_HOURS);
      add(run, 'neritine');
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(CHECK);
      const facts = scenarioFacts(run.world);
      expect(facts.algaeCoverage).toBeLessThanOrEqual(GRAZER_TARGET_COVER);
      expect(facts.fragileGrowth).toBeLessThan(GRAZER_FRAGILE_GROWTH);
      expect(growthOfFragile(run.world)).toBe(0);
    },
    LONG_TEST_MS,
  );

  it(
    'un néon de plus n’est pas un brouteur : la consigne d’ajout reste fausse',
    () => {
      const run = startRun();
      testWater(run);
      add(run, 'neon');
      runFor(run, DAY);
      expect(run.progress.done).toBe(1);
      expect(algaeCoverage(run.world.water.algae)).toBeCloseTo(GRAZER_START_COVER, 6);
    },
    LONG_TEST_MS,
  );

  it('les seuils sont cohérents : sous l’alerte, au-dessus des algues dures, sous le plafond', () => {
    expect(GRAZER_TARGET_COVER).toBeLessThan(ALGAE_WATCH_COVERAGE);
    // Algues dures laissées par la crevette et l'otocinclus : sous le seuil à atteindre.
    expect((HARD_ALGAE_PATCHES.length / ALGAE_PATCH_COUNT) * GRAZER_START_COVER).toBeLessThan(
      GRAZER_TARGET_COVER,
    );
    expect(GRAZER_WANTED).toBe(1);
    for (const step of GRAZER_SCENARIO.steps) {
      expect(unreachable(step.condition), step.id).toBeNull();
    }
  });
});

/** Pousse de la plante fragile de `world`. */
function growthOfFragile(world: MutableWorld): number {
  return fragilePlantGrowth([fragileOf(world)], world.water.plantGrowth);
}

describe('condition « grazer-balance » (#1278)', () => {
  const tall: DecorItem = {
    kind: 'plant',
    form: 'tall',
    x: 0,
    z: 0,
    rotation: 0,
    scale: 1,
    seed: 7,
  };

  it('compte les brouteurs d’algues, pas les autres animaux', () => {
    expect(countGrazers([])).toBe(0);
    expect(
      countGrazers([
        { species: 'neritine' },
        { species: 'neon' },
        { species: 'otocinclus' },
        { species: 'ancistrus' },
        { species: 'cerise' },
        { species: 'corydora' },
      ]),
    ).toBe(4);
  });

  it('plante fragile : plante à tige à fort besoin de lumière, pas les autres', () => {
    expect(isFragilePlant({ ...tall, species: 'ludwigia' })).toBe(true);
    expect(isFragilePlant({ ...tall, species: 'cabomba' })).toBe(true);
    expect(isFragilePlant(tall)).toBe(false);
    expect(isFragilePlant({ ...tall, species: 'egeria-densa' })).toBe(false);
    expect(isFragilePlant({ ...tall, form: 'floating', species: 'salvinia' })).toBe(false);
    expect(isFragilePlant({ kind: 'rock', x: 0, z: 0, rotation: 0, scale: 1, seed: 7 })).toBe(
      false,
    );
  });

  it('pousse de la plante fragile : la plus basse, −1 sans plante fragile', () => {
    const a = { ...tall, species: 'ludwigia' as const, seed: 1 };
    const b = { ...tall, species: 'cabomba' as const, seed: 2 };
    expect(fragilePlantGrowth([], undefined)).toBe(NO_FRAGILE_PLANT);
    expect(fragilePlantGrowth([tall], { '7': 9 })).toBe(NO_FRAGILE_PLANT);
    expect(fragilePlantGrowth([a], undefined)).toBe(0);
    expect(fragilePlantGrowth([a, b, tall], { '1': 6, '2': 3.5, '7': 0.5 })).toBe(3.5);
    expect(fragilePlantGrowth([a, b], { '1': 6 })).toBe(0);
  });

  it('vraie seulement avec brouteur, algues au plus au seuil et pousse au moins au seuil', () => {
    const facts = scenarioFacts(scenarioStartWorld(GRAZER_SCENARIO));
    const at = (grazers: number, algaeCoverage: number, fragileGrowth: number) =>
      conditionMet(
        { kind: 'grazer-balance', grazers: 2, coverage: 0.15, growth: 5 },
        startRun().progress,
        { ...facts, grazers, algaeCoverage, fragileGrowth },
      );
    expect(at(2, 0.15, 5)).toBe(true);
    expect(at(1, 0, 13)).toBe(false);
    expect(at(2, 0.150001, 13)).toBe(false);
    expect(at(2, 0, 4.99)).toBe(false);
    expect(at(2, 0, NO_FRAGILE_PLANT)).toBe(false);
    expect(at(2, Number.NaN, 13)).toBe(false);
    expect(at(2, 0, Number.POSITIVE_INFINITY)).toBe(false);
  });

  it('bornes : brouteurs entiers dans [1, max], couverture dans [0, 1], pousse dans [0, max]', () => {
    const reason = (grazers: number, coverage: number, growth: number) =>
      grazerBalanceUnreachable({ grazers, coverage, growth });
    expect(reason(1, 0, 0)).toBeNull();
    expect(reason(MAX_TOTAL_FISH, 1, MAX_SAVED_PLANT_GROWTH)).toBeNull();
    for (const [grazers, coverage, growth] of [
      [0, 0.1, 1],
      [1.5, 0.1, 1],
      [MAX_TOTAL_FISH + 1, 0.1, 1],
      [Number.NaN, 0.1, 1],
      [1, -0.01, 1],
      [1, 1.01, 1],
      [1, Number.NaN, 1],
      [1, Number.POSITIVE_INFINITY, 1],
      [1, 0.1, -1],
      [1, 0.1, MAX_SAVED_PLANT_GROWTH + 1],
      [1, 0.1, Number.NaN],
    ]) {
      expect(reason(grazers, coverage, growth), `${grazers} ${coverage} ${growth}`).not.toBeNull();
    }
    const condition: ScenarioCondition = {
      kind: 'grazer-balance',
      grazers: 0,
      coverage: 0.1,
      growth: 1,
    };
    expect(isCareCondition(condition)).toBe(true);
    expect(isCareCondition(condition) && careUnreachable(condition)).toContain('brouteurs');
    expect(unreachable(condition)).not.toBeNull();
  });
});

describe('plante fragile de départ (#1278)', () => {
  const tall: DecorItem = {
    kind: 'plant',
    form: 'tall',
    x: 0,
    z: 0,
    rotation: 0,
    scale: 1,
    seed: 7,
  };
  const rock: DecorItem = { kind: 'rock', x: 0, z: 0, rotation: 0, scale: 1, seed: 8 };

  it('la première plante à tige prend l’espèce ; sans espèce ni plante à tige, décor inchangé', () => {
    const decor = [rock, tall, { ...tall, seed: 9 }];
    expect(withFragilePlant(decor, undefined)).toBe(decor);
    expect(withFragilePlant(decor, 'ludwigia')).toEqual([
      rock,
      { ...tall, species: 'ludwigia' },
      { ...tall, seed: 9 },
    ]);
    expect(withFragilePlant([rock], 'ludwigia')).toEqual([rock]);
  });

  it('refusée hors d’une plante à tige, d’un bac où les plantes poussent, ou sans plantes', () => {
    expect(invalidFragilePlant({ environment: 'tropical' })).toBeNull();
    expect(invalidFragilePlant({ environment: 'tropical', fragilePlant: 'ludwigia' })).toBeNull();
    expect(invalidFragilePlant({ environment: 'eaufroide', fragilePlant: 'cabomba' })).toBeNull();
    expect(invalidFragilePlant({ environment: 'tropical', fragilePlant: 'salvinia' })).toContain(
      'à tige',
    );
    expect(
      invalidFragilePlant({ environment: 'tropical', fragilePlant: 'anubias-nana' }),
    ).toContain('à tige');
    expect(invalidFragilePlant({ environment: 'bassin', fragilePlant: 'ludwigia' })).toContain(
      'bassin',
    );
    expect(
      invalidFragilePlant({
        environment: 'tropical',
        withoutPlants: true,
        fragilePlant: 'ludwigia',
      }),
    ).not.toBeNull();
  });

  it('validateScenario refuse un bac de départ à la plante fragile impossible', () => {
    const patched = (start: Partial<ClassroomScenario['start']>): ClassroomScenario => ({
      ...GRAZER_SCENARIO,
      start: { ...GRAZER_SCENARIO.start, ...start },
    });
    expect(validateScenario(patched({ fragilePlant: 'salvinia' })).ok).toBe(false);
    expect(validateScenario(patched({ withoutPlants: true })).ok).toBe(false);
  });
});
