// Simulations longues de `plant.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { DEFAULT_DECOR } from './decor';
import type { Vec3 } from './flocking';
import { obstacleDistance } from './obstacles';
import { advanceInPlace, createDefaultWorld } from './world';
import type { MutableWorld } from './world-types';
const DEFAULT_PLANTS = DEFAULT_DECOR.filter((d) => d.kind === 'plant');

function vec(): Vec3 {
  return { x: 0, y: 0, z: 0 };
}

describe('poissons et plantes', () => {
  it.each([1, 42, 0xffffffff])(
    'graine %s, 60 s simulées dans le monde par défaut : aucun poisson dans une tige',
    (seed) => {
      const world = createDefaultWorld(seed) as MutableWorld;
      const plantIds = new Set(
        DEFAULT_DECOR.flatMap((d, i) => (d.kind === 'plant' ? [i] : [])).map(
          (i) => world.obstacles.length - DEFAULT_DECOR.length + i,
        ),
      );
      const stems = world.obstacles.filter((o) => plantIds.has(o.id));
      expect(stems.length).toBe(DEFAULT_PLANTS.length);
      const n = vec();
      let minDistance = Infinity;
      for (let i = 0; i < 60 / SIM_DT; i++) {
        advanceInPlace(world, 1);
        for (const f of world.entities) {
          for (const stem of stems) {
            minDistance = Math.min(minDistance, obstacleDistance(stem, f.x, f.y, f.z, n));
          }
        }
      }
      expect(minDistance).toBeGreaterThanOrEqual(0);
    },
    15_000,
  );
});
