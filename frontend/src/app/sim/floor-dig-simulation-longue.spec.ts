// Simulations longues de `floor-dig.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { DIG_PITCH, DIG_REACH } from './floor-dig';
import { hasLandedFood } from './behaviors';
import { ENVIRONMENTS, environmentWater, type EnvironmentId } from './environment';
import type { DecorItem } from './decor';
import { advanceInPlace, boundsFor, createWorld, feedInPlace } from './world';
import type { Entity, MutableWorld } from './world-types';

const DEGREES = Math.PI / 180;
/** Bascule demandée par l'issue #1396 : 25 degrés au moins. */
const TIPPED = -25 * DEGREES;
const PITCH_EPSILON = 1e-9;

/** Fond couvert de roches, une tous les 30 cm environ. */
const ROCKY_FLOOR: readonly DecorItem[] = [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].flatMap((x, i) =>
  [-0.4, 0, 0.4].map((z, j) => ({
    kind: 'rock' as const,
    x,
    z,
    rotation: i + j,
    scale: 1,
    seed: 10 * i + j,
  })),
);

function pond(seed: number, place: EnvironmentId, decor: readonly DecorItem[]): MutableWorld {
  const population =
    place === 'bassin'
      ? ([
          { species: 'koi', count: 3 },
          { species: 'rouge', count: 4 },
        ] as const)
      : ([{ species: 'rouge', count: 3 }] as const);
  return createWorld(seed, population, [], decor, place) as MutableWorld;
}

/** Avance de `seconds` après quatre dépôts, `visit` appelé sur chaque poisson à chaque pas. */
function feedAndWatch(
  world: MutableWorld,
  seconds: number,
  visit: (fish: Entity, landed: boolean) => void,
): void {
  for (const [x, z] of [
    [0, 0],
    [0.3, 0.1],
    [-0.3, 0.1],
    [0.1, -0.1],
  ]) {
    feedInPlace(world, x, z);
  }
  for (let k = 0; k < 60 * seconds; k++) {
    advanceInPlace(world, 1);
    const landed = hasLandedFood(world.food);
    world.entities.forEach((fish) => visit(fish, landed));
  }
}

describe('fouille tête en bas : dans le monde (#1396)', () => {
  for (const place of ['bassin', 'eaufroide'] as const) {
    it(`${place} : au fond, basculé d’au moins 25 degrés, seulement avec un granulé posé`, () => {
      const tipped = new Set<string>();
      for (const seed of [1, 3, 42]) {
        const world = pond(seed, place, ENVIRONMENTS[place].decor);
        const floors = { koi: 0, rouge: 0 };
        floors.rouge = boundsFor('rouge', place).hard.minY;
        floors.koi = boundsFor('koi', place).hard.minY;
        advanceInPlace(world, 60);
        feedAndWatch(world, 60, (fish) => {
          expect(fish.pitch).toBeGreaterThanOrEqual(-DIG_PITCH - PITCH_EPSILON);
          if (fish.pitch <= TIPPED) {
            tipped.add(fish.species);
            const height = fish.y - floors[fish.species as 'koi' | 'rouge'];
            expect(height).toBeLessThan(2 * DIG_REACH);
          }
        });
      }
      expect([...tipped].sort()).toEqual(place === 'bassin' ? ['koi', 'rouge'] : ['rouge']);
    }, 60_000);
  }

  it('fond rocheux : états valides, dans l’eau, et même suite à graine égale', () => {
    const water = environmentWater('bassin');
    const run = () => {
      const world = pond(7, 'bassin', ROCKY_FLOOR);
      feedAndWatch(world, 45, (fish) => {
        expect(Number.isFinite(fish.x + fish.y + fish.z + fish.pitch)).toBe(true);
        expect(fish.y).toBeGreaterThanOrEqual(water.minY);
        expect(fish.pitch).toBeGreaterThanOrEqual(-DIG_PITCH - PITCH_EPSILON);
      });
      return JSON.stringify(world);
    };
    expect(run()).toBe(run());
  }, 60_000);
});
