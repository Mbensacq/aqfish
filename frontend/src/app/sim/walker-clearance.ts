import { obstacleDistance, type Obstacle } from './obstacles';

/**
 * Distance aux obstacles des espèces qui marchent sur le fond (`sim/axolotl.ts`) : marge gardée à
 * chaque pas (#422, #1411) et cap pour s'en écarter (#1422). Pur, sans allocation.
 */

/** Normale de travail des distances aux obstacles (aucune allocation). */
const SCRATCH_NORMAL = { x: 0, y: 0, z: 0 };

/**
 * Plus petite distance du point (`x`, `y`, `z`) aux surfaces des obstacles, en mètres
 * (+∞ sans obstacle). Sans allocation.
 */
export function obstacleClearance(
  x: number,
  y: number,
  z: number,
  obstacles: readonly Obstacle[],
): number {
  let best = Number.POSITIVE_INFINITY;
  for (const o of obstacles) {
    best = Math.min(best, obstacleDistance(o, x, y, z, SCRATCH_NORMAL));
  }
  return best;
}

/**
 * Cap horizontal qui éloigne `animal` de l'obstacle le plus proche, en radians (#1422) ; son
 * propre cap sans obstacle. Sans allocation.
 */
export function awayFromObstacle(
  animal: { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number },
  obstacles: readonly Obstacle[],
): number {
  let best = Number.POSITIVE_INFINITY;
  let heading = animal.yaw;
  for (const o of obstacles) {
    const distance = obstacleDistance(o, animal.x, animal.y, animal.z, SCRATCH_NORMAL);
    if (distance < best) {
      best = distance;
      heading = Math.atan2(SCRATCH_NORMAL.z, SCRATCH_NORMAL.x);
    }
  }
  return heading;
}
