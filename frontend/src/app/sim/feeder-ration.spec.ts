import { describe, expect, it } from 'vitest';

import { feederBottomDropPoint } from './auto-feeder';
import { createDayClock, DEFAULT_DAY_CLOCK, DEFAULT_DAY_LENGTH_SECONDS, hourAt } from './daylight';
import { FOOD_PER_DROP } from './food';
import { advance, cloneWorld, createDefaultWorld, setWorldFeederInPlace } from './world';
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
 * Tests courts de la ration du distributeur (#1296, #1308, #1333), sortis de
 * `world-feeder.spec.ts` (#1358) : celui-ci simule trois jours au pas fin et tourne sans
 * couverture (`scripts/tests-couverture.mjs`, `SANS_COUVERTURE`) ; ceux-ci, en quelques
 * millisecondes, couvrent les lignes de `world-feeder.ts` dans la passe avec couverture.
 */

/** `count` animaux de l'espèce `species`, copiés d'un poisson du bac par défaut. */
function animals(species: SpeciesId, count: number): Entity[] {
  const model = createDefaultWorld(7).entities[0];
  return Array.from({ length: count }, () => ({ ...model, species }));
}

describe('ration du distributeur réglée sur le bac (#1296)', () => {
  it('aucun granulé sans mangeur (#1333) ; un néon seul : deux granulés', () => {
    expect(feederRationPellets([])).toBe(0);
    expect(feederRationPellets(animals('grenouille', 3))).toBe(0);
    // 5/3 × 1,1 = 1,83 : deux granulés.
    expect(feederRationPellets(animals('neon', 1))).toBe(2);
  });

  it('mangeurs de la ration comptés dans les effectifs (panneau, #1333)', () => {
    expect(hasFeederEaters(NO_FISH)).toBe(false);
    expect(hasFeederEaters({ ...NO_FISH, grenouille: 3, triton: 2 })).toBe(false);
    expect(hasFeederEaters({ ...NO_FISH, axolotl: 2 })).toBe(true);
    expect(hasFeederEaters({ ...NO_FISH, grenouille: 3, rouge: 1 })).toBe(true);
    expect(hasFeederEaters({ ...NO_FISH, corydora: 1 })).toBe(true);
    expect(hasFeederEaters({ ...NO_FISH, cerise: 3 })).toBe(true);
  });

  it('granulés du jour de chaque espèce : montée de sa faim sur un jour de jeu', () => {
    expect(dailyPellets('neon')).toBeCloseTo(5 / 3, 10);
    expect(dailyPellets('guppy')).toBeCloseTo(2, 10);
    expect(dailyPellets('corydora')).toBeCloseTo(1.25, 10);
    expect(dailyPellets('axolotl')).toBeCloseTo(1, 10);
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

  it('récif par défaut : 13 paillettes pour 3 clowns et 4 chirurgiens ; eau froide : 3 granulés coulants (#1395)', () => {
    // Avant #1333 : 3 lâchers, 15 paillettes pour 11,4 mangées.
    expect(feederRation(createDefaultWorld(1, 'recif').entities)).toEqual({
      flakePellets: 13,
      bottomPellets: 0,
    });
    // Deux axolotls, un granulé par jour chacun : 2 × 1,1 = 2,2, arrondi à 3.
    expect(feederRation(createDefaultWorld(1, 'eaufroide').entities)).toEqual({
      flakePellets: 0,
      bottomPellets: 3,
    });
  });

  it('mangeurs du fond : corydoras, kuhli, ancistrus, axolotl et charognards ; pas les nageurs', () => {
    for (const species of [
      'corydora',
      'kuhli',
      'ancistrus',
      'axolotl',
      'cerise',
      'neritine',
    ] as const) {
      expect(eatsAtBottom(species)).toBe(true);
    }
    for (const species of ['neon', 'guppy', 'triton', 'grenouille'] as const) {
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
    expect(feederRation([...animals('neon', 10), ...animals('triton', 5)])).toEqual(fish);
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

  it('bac peuplé, au pas fin : la ration entière tombe à l’heure, par dépôts de cinq au plus', () => {
    // `auto-feeder.spec.ts` lâche une ration dans un bac vide (0 granulé) : ici, 45 granulés.
    const world = cloneWorld(createDefaultWorld(7));
    expect(setWorldFeederInPlace(world, [9])).toBe(true);
    // Journée de 48 s : 2 s par heure de jeu ; 8 h 57, soit 0,1 s avant la ration.
    const clock = createDayClock(8.95, 48);
    const ration = feederRationPellets(world.entities);
    expect(ration).toBeGreaterThan(FOOD_PER_DROP);
    const after = advance(world, 12, clock);
    expect(hourAt(clock, after.time)).toBeGreaterThan(9);
    expect(after.food).toHaveLength(ration);
    expect(after.feeder!.stock).toBe(world.feeder!.stock - 1);
  });
});
