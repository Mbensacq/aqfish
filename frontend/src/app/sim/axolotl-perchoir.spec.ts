import { describe, expect, it } from 'vitest';

import { obstacleClearance } from './axolotl';
import { SUCTION_CLEARANCE, SUCTION_HEIGHT } from './axolotl-suction';
import { HUNGRY_THRESHOLD } from './feeding';
import { boundsFor, advanceInPlace, cloneWorld, createDefaultWorld, feedInPlace } from './world';
import type { Entity, Mutable, MutableWorld } from './world-types';

/**
 * Axolotl perché au-dessus d'une pastille lâchée à la main près du bois (#1422) : arrivé à sa
 * verticale par-dessus la branche, tout pas vers elle et la descente lui étaient refusés, et il
 * restait immobile jusqu'à ce qu'elle pourrisse (environ 40 s). Un seul axolotl : à deux, l'autre
 * mangeait souvent la pastille à sa place.
 */

const { hard } = boundsFor('axolotl', 'eaufroide');
/** Plus long que la vie d'un granulé (chute, flottaison et repos au fond), en pas de 1/60 s. */
const MAX_STEPS = 70 * 60;

/** Départs trouvés par balayage (1 536 scènes, graines 1 à 8) : les deux perchoirs de plus de 30 s. */
const PERCHES = [
  { seed: 5, x: -0.2, height: 0.05, z: 0.1 },
  { seed: 8, x: -0.1, height: 0.12, z: 0 },
] as const;

/** Bac d'eau froide, un axolotl affamé en pleine eau, une pastille lâchée à la main près du bois. */
function perchScene(start: (typeof PERCHES)[number]): MutableWorld {
  const world = cloneWorld(createDefaultWorld(start.seed, 'eaufroide'));
  (world.entities as Entity[]).length = 1;
  const animal = world.entities[0] as Mutable<Entity>;
  animal.x = start.x;
  animal.y = hard.minY + start.height;
  animal.z = start.z;
  animal.yaw = start.seed;
  animal.hunger = 0.8;
  expect(feedInPlace(world, -0.1, 0.1, 'granules-coulants', 1)).toBe(1);
  return world;
}

describe('axolotl arrivé au-dessus d’une pastille près du bois (#1422)', () => {
  it.each(PERCHES)(
    'graine $seed : il s’écarte du bois, descend et mange avant qu’elle pourrisse',
    (start) => {
      const world = perchScene(start);
      const pellet = world.food[0];
      let highest = 0;
      let eaten = false;
      let closest = Number.POSITIVE_INFINITY;
      for (let i = 0; i < MAX_STEPS && world.food.length > 0; i++) {
        advanceInPlace(world, 1);
        const { x, y, z, suctionAt } = world.entities[0];
        closest = Math.min(closest, obstacleClearance(x, y, z, world.obstacles));
        eaten ||= suctionAt === world.time;
        if (Math.hypot(pellet.x - x, pellet.z - z) < 0.05) {
          highest = Math.max(highest, y - hard.minY);
        }
      }
      // Le cas est bien celui du bug : il est arrivé par-dessus, hors de portée de la pastille.
      expect(highest).toBeGreaterThan(SUCTION_HEIGHT);
      expect(eaten).toBe(true);
      expect(world.entities[0].hunger).toBeLessThan(0.8);
      expect(world.entities[0].hunger).toBeGreaterThan(HUNGRY_THRESHOLD);
      // Jamais dans le bois ni un rocher, à aucun pas.
      expect(closest).toBeGreaterThanOrEqual(SUCTION_CLEARANCE - 1e-9);
    },
  );
});
