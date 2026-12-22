import { describe, expect, it } from 'vitest';

import { feederBottomDropPoint } from './auto-feeder';
import { DEFAULT_DAY_CLOCK, DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { FOOD_PER_DROP } from './food';
import { COMPOUND_THRESHOLDS, levelOf } from './water-quality';
import { feederRun } from './testing/feeder-run';
import { MAX_ROTTEN_SHARE } from './testing/feeder-seed-suite';
import { cloneWorld, createDefaultWorld, setWorldFeederInPlace } from './world';
import { groundFor } from './world-place-tables';
import {
  dailyPellets,
  eatsAtBottom,
  feederDrops,
  feederRation,
  feederRationDrops,
} from './world-feeder';
import type { Entity } from './world-types';
import type { SpeciesId } from './species';

/**
 * Jours de jeu simulés au pas fin par les tests de la ration de la graine 1 (#1296, #1308) : le
 * premier part d'un bac où personne n'a encore mangé ; les deux suivants montrent que chaque
 * ration tient la faim basse, celle des corydoras comprise. Une seule simulation, partagée par
 * les tests (`feederRun`) : le job unitaire de la CI est au bord de son délai (#1313).
 */
const FINE_STEP_DAYS = 3;

/**
 * Délai d'un test qui simule trois jours de jeu au pas fin (25 à 40 s en local sur deux cœurs) :
 * au moins dix fois la durée locale (`docs/PIEGES.md`, tests longs).
 */
const FINE_STEP_TEST_MS = 400_000;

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
    const ground = groundFor(world);
    const total = (start: number): number =>
      feederDrops(world, DEFAULT_DAY_CLOCK, start, ground).reduce((sum, d) => sum + d.count, 0);
    world.time = DEFAULT_DAY_LENGTH_SECONDS;
    expect(feederDrops(world, DEFAULT_DAY_CLOCK, 0, ground)).toHaveLength(0);
    expect(setWorldFeederInPlace(world, [9, 18])).toBe(true);
    expect(feederDrops(world, DEFAULT_DAY_CLOCK, world.time, ground)).toHaveLength(0);
    // Un jour de jeu depuis midi : 18 h puis 9 h, deux rations.
    expect(total(0)).toBe(2 * feederRationDrops(world.entities));
    expect(world.feeder!.stock).toBe(12);
    (world.feeder as { stock: number }).stock = 0;
    expect(feederDrops(world, DEFAULT_DAY_CLOCK, 0, ground)).toHaveLength(0);
    expect(world.feeder!.stock).toBe(0);
  });

  it(
    'pas fin, bac tropical par défaut, une ration par jour : faim moyenne sous 0,8 trois jours de suite',
    () => {
      const { ammoniaBefore, dayEndHunger, world } = feederRun(1, FINE_STEP_DAYS);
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
  it(
    'graine 1 : faim moyenne des corydoras sous 0,9 à chaque heure des jours 2 et 3',
    () => {
      const { coryHunger, dayEndHunger } = feederRun(1, FINE_STEP_DAYS);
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
    'graine 1 : granulés pourris sur trois jours, paillettes hors de la roche du coin',
    () => {
      const { dropped, rotten } = feederRun(1, FINE_STEP_DAYS);
      // Sur la roche du coin (avant le glissement du point d'arrivée) : 30 pourris sur 135 ; au
      // sol libre à mi-chemin : 15. Critère 4 de #1308, révisé (cycles 513 et 515,
      // `MAX_ROTTEN_SHARE`) : au plus 18 % des granulés lâchés pourrissent sur trois jours.
      expect(dropped).toBe(135);
      expect(rotten).toBeLessThanOrEqual(dropped * MAX_ROTTEN_SHARE);
    },
    FINE_STEP_TEST_MS,
  );

  it(
    'graine 1 : l’ammoniaque reste en zone correcte à chaque heure des trois jours',
    () => {
      for (const value of feederRun(1, FINE_STEP_DAYS).ammonia) {
        expect(levelOf(value, COMPOUND_THRESHOLDS.ammonia)).toBe('bonne');
      }
    },
    FINE_STEP_TEST_MS,
  );
});
