import { describe, expect, it } from 'vitest';

import { FEEDER_DEFAULT_HOURS, feederBottomDropPoint } from './auto-feeder';
import { DEFAULT_DAY_CLOCK, DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { FOOD_PER_DROP } from './food';
import { COMPOUND_THRESHOLDS, levelOf } from './water-quality';
import { advanceInPlace, cloneWorld, createDefaultWorld, setWorldFeederInPlace } from './world';
import {
  dailyPellets,
  eatsAtBottom,
  feederDropsDue,
  feederRation,
  feederRationDrops,
} from './world-feeder';
import type { Entity, MutableWorld } from './world-types';
import type { SpeciesId } from './species';

/** Pas par jour de jeu au pas fin (`SIM_DT` = 1/60 s). */
const STEPS_PER_DAY = DEFAULT_DAY_LENGTH_SECONDS * 60;

/**
 * Jours de jeu simulés au pas fin par les tests de la ration (#1296, #1308) : le premier part
 * d'un bac où personne n'a encore mangé ; les deux suivants montrent que chaque ration tient la
 * faim basse, celle des corydoras comprise. Une simulation par graine, partagée par les tests
 * (`feederRun`) : le job unitaire de la CI est au bord de son délai (#1313).
 */
const FINE_STEP_DAYS = 3;

/** Pas par heure de jeu au pas fin. */
const STEPS_PER_HOUR = STEPS_PER_DAY / 24;

/**
 * Délai d'un test qui simule trois jours de jeu au pas fin (25 à 40 s en local sur deux cœurs) :
 * au moins dix fois la durée locale (`docs/PIEGES.md`, tests longs).
 */
const FINE_STEP_TEST_MS = 400_000;

/** Relevés d'une simulation au pas fin avec le distributeur (`feederRun`). */
interface FeederRun {
  /** Ammoniaque avant la première ration. */
  readonly ammoniaBefore: number;
  /** Faim moyenne des corydoras à chaque heure de jeu (72 relevés). */
  readonly coryHunger: readonly number[];
  /** Ammoniaque à chaque heure de jeu. */
  readonly ammonia: readonly number[];
  /** Faim moyenne du bac à la fin de chaque jour. */
  readonly dayEndHunger: readonly number[];
  /** Monde à la fin de la simulation. */
  readonly world: MutableWorld;
}

const RUNS = new Map<number, FeederRun>();

/**
 * Bac tropical par défaut de graine `seed`, distributeur à une ration par jour, avancé de
 * `FINE_STEP_DAYS` jours au pas fin, relevé heure par heure ; calculé une fois par graine.
 */
function feederRun(seed: number): FeederRun {
  const cached = RUNS.get(seed);
  if (cached !== undefined) {
    return cached;
  }
  const world = cloneWorld(createDefaultWorld(seed));
  expect(setWorldFeederInPlace(world, FEEDER_DEFAULT_HOURS[1])).toBe(true);
  const ammoniaBefore = world.water.ammonia;
  const coryHunger: number[] = [];
  const ammonia: number[] = [];
  const dayEndHunger: number[] = [];
  for (let hour = 1; hour <= FINE_STEP_DAYS * 24; hour++) {
    advanceInPlace(world, STEPS_PER_HOUR, DEFAULT_DAY_CLOCK);
    coryHunger.push(meanHunger(world.entities.filter((animal) => animal.species === 'corydora')));
    ammonia.push(world.water.ammonia);
    if (hour % 24 === 0) {
      dayEndHunger.push(meanHunger(world.entities));
    }
  }
  const run = { ammoniaBefore, coryHunger, ammonia, dayEndHunger, world };
  RUNS.set(seed, run);
  return run;
}

/** Faim moyenne des animaux `entities` (au moins un). */
function meanHunger(entities: readonly Entity[]): number {
  expect(entities.length).toBeGreaterThan(0);
  return entities.reduce((sum, animal) => sum + animal.hunger, 0) / entities.length;
}

/** `count` animaux de l'espèce `species`, copiés d'un poisson du bac par défaut. */
function animals(species: SpeciesId, count: number): Entity[] {
  const model = createDefaultWorld(7).entities[0];
  return Array.from({ length: count }, () => ({ ...model, species }));
}

describe('ration du distributeur réglée sur le bac (#1296)', () => {
  it('au moins un lâcher, même dans un bac vide', () => {
    expect(feederRationDrops([])).toBe(1);
    expect(feederRationDrops(animals('neon', 1))).toBe(1);
  });

  it('granulés du jour de chaque espèce : montée de sa faim sur un jour de jeu', () => {
    expect(dailyPellets('neon')).toBeCloseTo(5 / 3, 10);
    expect(dailyPellets('guppy')).toBeCloseTo(2, 10);
    expect(dailyPellets('corydora')).toBeCloseTo(1.25, 10);
  });

  it('paillettes pour la pleine eau, granulés coulants pour le fond, arrondis au lâcher', () => {
    // 24 guppys : 48 granulés, 10 lâchers ; 25 : 50 granulés, 10 lâchers ; 26 : 11.
    expect(feederRation(animals('guppy', 24))).toEqual({ flakeDrops: 10, bottomDrops: 0 });
    expect(feederRation(animals('guppy', 25))).toEqual({ flakeDrops: 10, bottomDrops: 0 });
    expect(feederRation(animals('guppy', 26))).toEqual({ flakeDrops: 11, bottomDrops: 0 });
    // 4 corydoras : 5 granulés, un lâcher ; 5 : 6,25 granulés, deux lâchers.
    expect(feederRation(animals('corydora', 4))).toEqual({ flakeDrops: 1, bottomDrops: 1 });
    expect(feederRation(animals('corydora', 5))).toEqual({ flakeDrops: 1, bottomDrops: 2 });
    expect(feederRationDrops(animals('corydora', 5))).toBe(3);
  });

  it('bac tropical par défaut : 7 lâchers de paillettes, 2 de granulés coulants', () => {
    // 12 néons et 6 guppys : 32,5 granulés ; 6 corydoras : 7,5.
    expect(feederRation(createDefaultWorld(1).entities)).toEqual({
      flakeDrops: 7,
      bottomDrops: 2,
    });
  });

  it('mangeurs du fond : corydoras, kuhli, ancistrus et charognards ; pas les nageurs', () => {
    for (const species of ['corydora', 'kuhli', 'ancistrus', 'cerise', 'neritine'] as const) {
      expect(eatsAtBottom(species)).toBe(true);
    }
    for (const species of ['neon', 'guppy', 'axolotl', 'grenouille'] as const) {
      expect(eatsAtBottom(species)).toBe(false);
    }
  });

  it('part du fond lâchée au milieu du bac', () => {
    expect(
      feederBottomDropPoint({ minX: -1, maxX: 3, minY: 0, maxY: 1, minZ: -2, maxZ: 0 }),
    ).toEqual({ x: 1, z: -1 });
  });

  it('la faim ne change pas la ration : l’appareil ne voit pas les poissons', () => {
    const hungry = animals('neon', 12).map((animal) => ({ ...animal, hunger: 1 }));
    const full = animals('neon', 12).map((animal) => ({ ...animal, hunger: 0 }));
    expect(feederRationDrops(hungry)).toBe(feederRationDrops(full));
  });

  it('charognards comptés comme au gros pas, dans la part du fond ; amphibies non', () => {
    const fish = feederRation(animals('neon', 10));
    expect(feederRation([...animals('neon', 10), ...animals('cerise', 5)])).toEqual({
      flakeDrops: fish.flakeDrops,
      bottomDrops: Math.ceil((5 * dailyPellets('cerise')) / FOOD_PER_DROP),
    });
    expect(feederRation([...animals('neon', 10), ...animals('axolotl', 5)])).toEqual(fish);
    expect(feederRation([...animals('neon', 10), ...animals('grenouille', 5)])).toEqual(fish);
  });

  it('rations dues : lâchers retirés de la réserve ; aucun sans distributeur ni réserve', () => {
    const world = cloneWorld(createDefaultWorld(7));
    world.time = DEFAULT_DAY_LENGTH_SECONDS;
    expect(feederDropsDue(world, DEFAULT_DAY_CLOCK, 0)).toBe(0);
    expect(setWorldFeederInPlace(world, [9, 18])).toBe(true);
    expect(feederDropsDue(world, DEFAULT_DAY_CLOCK, world.time)).toBe(0);
    // Un jour de jeu depuis midi : 18 h puis 9 h, deux rations.
    expect(feederDropsDue(world, DEFAULT_DAY_CLOCK, 0)).toBe(2 * feederRationDrops(world.entities));
    expect(world.feeder!.stock).toBe(12);
    (world.feeder as { stock: number }).stock = 0;
    expect(feederDropsDue(world, DEFAULT_DAY_CLOCK, 0)).toBe(0);
    expect(world.feeder!.stock).toBe(0);
  });

  it(
    'pas fin, bac tropical par défaut, une ration par jour : faim moyenne sous 0,8 trois jours de suite',
    () => {
      const { ammoniaBefore, dayEndHunger, world } = feederRun(1);
      // Avant #1296 : 0,9 à 1 dès le premier jour (granulés tombés au coin, pas mangés).
      for (const mean of dayEndHunger) {
        expect(mean).toBeLessThan(0.8);
      }
      expect(dayEndHunger).toHaveLength(FINE_STEP_DAYS);
      expect(world.feeder!.stock).toBe(14 - FINE_STEP_DAYS);
      // Les rations sont mangées ou pourries : aucun granulé ne reste au fond.
      expect(world.food).toHaveLength(0);
      expect(world.water.ammonia).toBeGreaterThan(ammoniaBefore);
    },
    FINE_STEP_TEST_MS,
  );
});

describe('part du fond de la ration au pas fin (#1308)', () => {
  // Avant #1308 : les corydoras à 1,00 dès le deuxième jour, toute la ration mangée en pleine
  // eau ou posée sur la roche du coin, au-dessus de leur tranche de repas.
  it.each([1, 2, 3])(
    'graine %i : faim moyenne des corydoras sous 0,9 à chaque heure des jours 2 et 3',
    (seed) => {
      const { coryHunger, dayEndHunger } = feederRun(seed);
      expect(coryHunger).toHaveLength(FINE_STEP_DAYS * 24);
      for (const mean of coryHunger.slice(24)) {
        expect(mean).toBeLessThan(0.9);
      }
      // Les autres poissons ne sont pas affamés en échange (critère de #1296).
      for (const mean of dayEndHunger) {
        expect(mean).toBeLessThan(0.8);
      }
    },
    FINE_STEP_TEST_MS,
  );

  it(
    'graine 1 : l’ammoniaque reste en zone correcte à chaque heure des trois jours',
    () => {
      for (const value of feederRun(1).ammonia) {
        expect(levelOf(value, COMPOUND_THRESHOLDS.ammonia)).toBe('bonne');
      }
    },
    FINE_STEP_TEST_MS,
  );
});
