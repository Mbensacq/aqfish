import { describe, expect, it } from 'vitest';

import { hasFeeder } from './auto-feeder';
import { DEFAULT_DAY_CLOCK, DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceInPlace, cloneWorld, createWorld, feedInPlace } from './world';
import { feederRationPellets } from './world-feeder';
import { HEALTH_FLOOR } from './health-scale';
import type { Entity, Mutable, MutableWorld } from './world-types';

/**
 * Faim de l'axolotl au paludarium (#1411), au pas fin sur plusieurs jours. Ce milieu n'a pas de
 * distributeur (`hasFeeder`) : l'axolotl y est nourri à la main, une ration par jour dans l'eau.
 * Le bac d'eau froide et son distributeur sont dans `world-feeder-eaufroide.spec.ts`.
 */

const DAYS = 4;
/** Pas fins par jour de jeu (`SIM_DT` = 1/60 s). */
const STEPS_PER_DAY = DEFAULT_DAY_LENGTH_SECONDS * 60;
/** Point du paludarium au-dessus de l'eau (la berge occupe la gauche et le milieu). */
const WATER_X = 0.3;
const TEST_MS = 120_000;

function paludarium(seed: number): MutableWorld {
  return cloneWorld(createWorld(seed, [{ species: 'axolotl', count: 1 }], [], [], 'paludarium'));
}

describe('faim de l’axolotl au paludarium (#1411)', () => {
  it.each([1, 2])(
    'graine %i, une ration par jour à la main : jamais affamé, en pleine santé',
    (seed) => {
      const world = paludarium(seed);
      expect(hasFeeder('paludarium')).toBe(false);
      for (let day = 0; day < DAYS; day++) {
        feedInPlace(world, WATER_X, 0, 'granules-coulants', feederRationPellets(world.entities));
        advanceInPlace(world, STEPS_PER_DAY, DEFAULT_DAY_CLOCK);
        expect(world.entities).toHaveLength(1);
        expect(world.entities[0].hunger).toBeLessThan(0.8);
        expect(world.entities[0].health).toBe(1);
      }
    },
    TEST_MS,
  );

  it(
    'jamais nourri : il finit au plancher de santé',
    () => {
      const world = paludarium(1);
      for (const animal of world.entities as Mutable<Entity>[]) {
        animal.hunger = 1;
      }
      advanceInPlace(world, STEPS_PER_DAY / 2, DEFAULT_DAY_CLOCK);
      for (const { health } of [...world.entities, ...(world.dead ?? [])]) {
        expect(health).toBeCloseTo(HEALTH_FLOOR, 9);
      }
    },
    TEST_MS,
  );
});
