// Simulations longues de `decor.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { TROPICAL_DECOR } from './tropical-decor';
import type { Vec3 } from './flocking';
import { obstacleDistance } from './obstacles';
import { advanceInPlace, createDefaultWorld } from './world';
import type { MutableWorld } from './world-types';

function vec(): Vec3 {
  return { x: 0, y: 0, z: 0 };
}

describe('poissons et rochers', () => {
  it.each([1, 42, 0xffffffff])(
    'graine %s, 60 s simulées dans le monde par défaut : aucun poisson n’entre dans un rocher',
    (seed) => {
      const world = createDefaultWorld(seed) as MutableWorld;
      const rocks = world.obstacles;
      expect(rocks.length).toBe(TROPICAL_DECOR.length);
      const n = vec();
      let inside = 0;
      let minDistance = Infinity;
      for (let i = 0; i < 60 / SIM_DT; i++) {
        advanceInPlace(world, 1);
        for (const f of world.entities) {
          for (const rock of rocks) {
            const d = obstacleDistance(rock, f.x, f.y, f.z, n);
            minDistance = Math.min(minDistance, d);
            if (d < 0) {
              inside++;
            }
          }
        }
      }
      expect(inside).toBe(0);
      expect(minDistance).toBeGreaterThanOrEqual(0);
    },
    15_000,
  );
});
