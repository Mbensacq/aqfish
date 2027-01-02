// Simulations longues de `koi.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { environmentById, environmentWater } from './environment';
import { shapeDistance, shapeOutline, type PondShape } from './pond-shape';
import { SPECIES } from './species';
import { surfaceGape } from './surface-gape';
import type { Fish } from './swimmer';
import { advanceInPlace, createWorld, feedInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Jours de jeu simulés au pas fin. */
const DAYS = 2;
const STEPS_PER_DAY = DEFAULT_DAY_LENGTH_SECONDS * 60;
/** Quatre repas par jour, un sur deux flottant, l'autre coulant. */
const MEAL_STEPS = STEPS_PER_DAY / 4;
const MEAL_SPOTS = [
  [0, 0],
  [0.4, 0.2],
  [-0.4, 0.2],
  [0.1, -0.2],
] as const;

const HALF = SPECIES.koi.bodyLength / 2;
/** Bout de la caudale : 3 colonnes de voxels derrière les 13 du corps (`KOI_FISH`). */
const TAIL_TIP = (HALF * (13 + 2 * 3)) / 13;
/** Bascule de la fouille (#1396) : 25 degrés au moins. */
const TIPPED = (-25 * Math.PI) / 180;

/**
 * Écart admis au bord, en mètres : la distance au bord du haricot est approchée, et la marge aux
 * parois est exactement la demi-longueur. Un voxel du koï mesure 13 mm.
 */
const EDGE_TOLERANCE = 0.001;

/**
 * Plus petites distances du koï au bord (du museau au pédoncule, comme `wallMargin` pour toutes
 * les espèces), au fond et à la surface (caudale comprise).
 */
interface Clearances {
  edge: number;
  floor: number;
  surface: number;
}

function measureInPlace(
  least: Clearances,
  fish: Fish,
  water: ReturnType<typeof environmentWater>,
  outline: ReturnType<typeof shapeOutline>,
): void {
  const dx = Math.cos(fish.yaw) * Math.cos(fish.pitch);
  const dy = Math.sin(fish.pitch);
  const dz = Math.sin(fish.yaw) * Math.cos(fish.pitch);
  for (const along of [HALF, -HALF]) {
    least.edge = Math.min(
      least.edge,
      shapeDistance(outline, fish.x + dx * along, fish.z + dz * along),
    );
  }
  for (const along of [HALF, -TAIL_TIP]) {
    const y = fish.y + dy * along;
    least.floor = Math.min(least.floor, y - water.minY);
    least.surface = Math.min(least.surface, water.maxY - y);
  }
}

describe('koï de 17 cm : plusieurs jours au bassin (#99)', () => {
  const cases = (['rectangle', 'haricot'] as const).flatMap((shape) =>
    [1, 2, 3].map((seed): [PondShape, number] => [shape, seed]),
  );

  it.each(cases)(
    '%s, graine %i : corps dans l’eau, gobe en surface et fouille le fond',
    (shape, seed) => {
      const env = environmentById('bassin');
      const water = environmentWater('bassin');
      const outline = shapeOutline(shape, water);
      const world = createWorld(seed, env.population, [], env.decor, {
        environment: 'bassin',
        shape,
      }) as MutableWorld;
      const least: Clearances = { edge: Infinity, floor: Infinity, surface: Infinity };
      let gapes = 0;
      let digs = 0;
      for (let k = 0; k < DAYS * STEPS_PER_DAY; k++) {
        if (k % MEAL_STEPS === 600) {
          const kind = k % (2 * MEAL_STEPS) === 600 ? 'granules-flottants' : 'granules-coulants';
          MEAL_SPOTS.forEach(([x, z]) => feedInPlace(world, x, z, kind));
        }
        advanceInPlace(world, 1);
        for (const fish of world.entities) {
          measureInPlace(least, fish, water, outline);
          gapes +=
            surfaceGape(fish, world.entities, world.surfaceRipples, world.time, water.maxY) > 0
              ? 1
              : 0;
          digs += fish.pitch <= TIPPED ? 1 : 0;
        }
      }
      expect(world.entities).toHaveLength(SPECIES.koi.defaultPopulation);
      expect(least.edge).toBeGreaterThan(-EDGE_TOLERANCE);
      expect(least.floor).toBeGreaterThan(0);
      expect(least.surface).toBeGreaterThan(0);
      expect(gapes).toBeGreaterThan(0);
      expect(digs).toBeGreaterThan(0);
    },
    60_000,
  );
});
