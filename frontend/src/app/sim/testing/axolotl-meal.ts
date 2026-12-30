import { obstacleClearance } from '../axolotl';
import { advanceInPlace, cloneWorld, createDefaultWorld, feedInPlace } from '../world';
import type { MutableWorld } from '../world-types';

/** Repas simulé d'axolotls (`axolotl-suction.spec.ts`, #1395) : ce n'est pas une spec. */
export interface AxolotlMeal {
  readonly world: MutableWorld;
  /** Prises observées. */
  readonly eaters: number;
  /** Plus petite distance d'un axolotl aux obstacles pendant le repas, en mètres. */
  readonly closest: number;
}

/** Bac d'eau froide de graine `seed`, granulés coulants devant le bois, avancé jusqu'à la première prise (60 s au plus). */
export function axolotlMeal(seed: number): AxolotlMeal {
  const world = cloneWorld(createDefaultWorld(seed, 'eaufroide'));
  feedInPlace(world, 0, 0.14, 'granules-coulants');
  let eaters = 0;
  let closest = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 3600 && eaters === 0; i++) {
    advanceInPlace(world, 1);
    for (const e of world.entities) {
      eaters += e.suctionAt === world.time ? 1 : 0;
      closest = Math.min(closest, obstacleClearance(e.x, e.y, e.z, world.obstacles));
    }
  }
  return { world, eaters, closest };
}
