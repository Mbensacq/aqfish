import { DIFFUSER_SIZE } from './bubbles';
import { diffuserOf } from './diffuser';
import { diffuserTank, isInsideDiffuser } from './testing/diffuser';
import { advanceInPlace } from './world';
import type { MutableWorld } from './world-types';

/**
 * Simulations longues du diffuseur (#62, ADR 0231), sorties de `diffuser.spec.ts` : lancées sans
 * couverture (`SANS_COUVERTURE`, `scripts/tests-couverture.mjs`).
 */

const HALF = DIFFUSER_SIZE / 2;
const TIMEOUT_MS = 60_000;

/** Relevés d'un animal dans le diffuseur pendant `minutes` simulées, dix par seconde. */
function crossings(world: MutableWorld, minutes: number): number {
  let count = 0;
  for (let i = 0; i < minutes * 600; i++) {
    advanceInPlace(world, 6);
    count += world.entities.filter((fish) => isInsideDiffuser(fish)).length;
  }
  return count;
}

describe('animaux et diffuseur, simulations longues', () => {
  it.each(['cerise', 'neritine', 'corydora'] as const)(
    'bac tropical : aucun animal (%s) ne traverse le diffuseur, sur plusieurs graines',
    (species) => {
      for (const seed of [1, 3, 4, 42]) {
        expect(crossings(diffuserTank(seed, species), 12), `graine ${seed}`).toBe(0);
      }
    },
    TIMEOUT_MS,
  );

  it(
    'une crevette passe sur le diffuseur : il ne lui barre pas le chemin',
    () => {
      const source = diffuserOf('tropical')!;
      const world = diffuserTank(3, 'cerise');
      let above = 0;
      for (let i = 0; i < 7200; i++) {
        advanceInPlace(world, 6);
        above += world.entities.filter(
          (f) => Math.abs(f.x - source.x) < HALF && Math.abs(f.z - source.z) < HALF,
        ).length;
      }
      expect(above).toBeGreaterThan(0);
    },
    TIMEOUT_MS,
  );
});
