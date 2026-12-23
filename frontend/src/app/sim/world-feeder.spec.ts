import { describe, expect, it } from 'vitest';

import { feederBottomDropPoint } from './auto-feeder';
import { DEFAULT_DAY_CLOCK, DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { COMPOUND_THRESHOLDS, levelOf } from './water-quality';
import { feederRun } from './testing/feeder-run';
import { MAX_ROTTEN_SHARE_TROPICAL } from './testing/feeder-seed-suite';
import { cloneWorld, createDefaultWorld, setWorldFeederInPlace } from './world';
import { groundFor } from './world-place-tables';
import {
  dailyPellets,
  eatsAtBottom,
  feederDrops,
  feederRation,
  feederRationPellets,
  FEEDER_RATION_MARGIN,
  hasFeederEaters,
} from './world-feeder';
import { NO_FISH } from './population';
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
  it('aucun granulé sans mangeur (#1333) ; un néon seul : deux granulés', () => {
    // Avant #1333 : un lâcher de 5 paillettes au moins, même sans mangeur (axolotl seul).
    expect(feederRationPellets([])).toBe(0);
    expect(feederRationPellets(animals('axolotl', 2))).toBe(0);
    expect(feederRationPellets(animals('grenouille', 3))).toBe(0);
    // 5/3 × 1,1 = 1,83 : deux granulés.
    expect(feederRationPellets(animals('neon', 1))).toBe(2);
  });

  it('mangeurs de la ration comptés dans les effectifs (panneau, #1333)', () => {
    expect(hasFeederEaters(NO_FISH)).toBe(false);
    expect(hasFeederEaters({ ...NO_FISH, axolotl: 2 })).toBe(false);
    expect(hasFeederEaters({ ...NO_FISH, axolotl: 2, rouge: 1 })).toBe(true);
    expect(hasFeederEaters({ ...NO_FISH, corydora: 1 })).toBe(true);
    expect(hasFeederEaters({ ...NO_FISH, cerise: 3 })).toBe(true);
  });

  it('granulés du jour de chaque espèce : montée de sa faim sur un jour de jeu', () => {
    expect(dailyPellets('neon')).toBeCloseTo(5 / 3, 10);
    expect(dailyPellets('guppy')).toBeCloseTo(2, 10);
    expect(dailyPellets('corydora')).toBeCloseTo(1.25, 10);
  });

  it('paillettes pour la pleine eau, granulés coulants pour le fond, arrondis au granulé', () => {
    expect(FEEDER_RATION_MARGIN).toBe(1.1);
    // 24 guppys : 48 × 1,1 = 52,8 granulés, 53 ; 25 : 55 tout juste (pas 56 par l'arrondi des
    // réels) ; 26 : 57,2, 58.
    expect(feederRation(animals('guppy', 24))).toEqual({ flakePellets: 53, bottomPellets: 0 });
    expect(feederRation(animals('guppy', 25))).toEqual({ flakePellets: 55, bottomPellets: 0 });
    expect(feederRation(animals('guppy', 26))).toEqual({ flakePellets: 58, bottomPellets: 0 });
    // 4 corydoras : 5 × 1,1 = 5,5 granulés, 6 ; 5 : 6,875, 7 ; aucune paillette (#1333).
    expect(feederRation(animals('corydora', 4))).toEqual({ flakePellets: 0, bottomPellets: 6 });
    expect(feederRation(animals('corydora', 5))).toEqual({ flakePellets: 0, bottomPellets: 7 });
    expect(feederRationPellets(animals('corydora', 5))).toBe(7);
  });

  it('bac tropical par défaut : 36 paillettes, 9 granulés coulants (45, comme avant #1333)', () => {
    // 12 néons et 6 guppys : 32,5 granulés × 1,1 ; 6 corydoras : 7,5 × 1,1.
    expect(feederRation(createDefaultWorld(1).entities)).toEqual({
      flakePellets: 36,
      bottomPellets: 9,
    });
  });

  it('récif par défaut : 13 paillettes pour 3 clowns et 4 chirurgiens ; eau froide : rien', () => {
    // Avant #1333 : 3 lâchers, 15 paillettes pour 11,4 mangées ; à l'eau froide, 5 pour personne.
    expect(feederRation(createDefaultWorld(1, 'recif').entities)).toEqual({
      flakePellets: 13,
      bottomPellets: 0,
    });
    expect(feederRationPellets(createDefaultWorld(1, 'eaufroide').entities)).toBe(0);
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
    expect(feederRationPellets(hungry)).toBe(feederRationPellets(full));
  });

  it('charognards comptés comme au gros pas, dans la part du fond ; amphibies non', () => {
    const fish = feederRation(animals('neon', 10));
    expect(feederRation([...animals('neon', 10), ...animals('cerise', 5)])).toEqual({
      flakePellets: fish.flakePellets,
      bottomPellets: Math.ceil(5 * dailyPellets('cerise') * FEEDER_RATION_MARGIN),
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
    expect(total(0)).toBe(2 * feederRationPellets(world.entities));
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
      // sol libre à mi-chemin : 15. Critère 4 de #1308, révisé (cycles 513, 515 et 527,
      // `MAX_ROTTEN_SHARE_TROPICAL`) : au plus 25 % des granulés lâchés pourrissent sur trois
      // jours.
      // 136 depuis #1315 : la ration suit la faim du jour, et les corydoras prennent mieux la
      // nourriture posée au pied du décor. 137 depuis #1327 : les guppys mâles paradent, les
      // repas du bac se répartissent autrement.
      expect(dropped).toBe(137);
      expect(rotten).toBeLessThanOrEqual(dropped * MAX_ROTTEN_SHARE_TROPICAL);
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
