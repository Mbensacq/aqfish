import type { Vec3 } from './flocking';
import { obstacleDistance, type Obstacle } from './obstacles';
import type { SpeciesId } from './species';
import type { Fish, SwimBounds } from './swimmer';

/**
 * Sortie de poche (issue #424, point 5, ADR 0229) : une espèce de `LOITERERS` restée trop
 * longtemps au même endroit va vers l'eau libre la plus éloignée qu'elle atteint tout droit.
 *
 * La blennie contourne les coraux au lieu de les survoler (`sim/band-keeper.ts`) : entre trois
 * colonies, ou entre un corail et une vitre, l'évitement la renvoyait vers le centre de la poche
 * sans fin (tout un relevé de 15 minutes pour certaines graines).
 *
 * L'attente (`Fish.loiterX`, `loiterZ`, `loiterTime`) fait partie de l'état du monde et des
 * sauvegardes : elle décide de la nage. Aucun tirage : les autres espèces gardent leur nage au
 * bit près. Longueurs en mètres, durées en secondes (approximations de jeu).
 */

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** Espèces qui quittent une poche : la blennie bicolore. */
export const LOITERERS: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['blennie']);
/** Champs de l'attente d'un poisson, dans l'ordre d'écriture des sauvegardes. */
export const LOITER_KEYS = ['loiterX', 'loiterZ', 'loiterTime'] as const;
/** Rayon, à l'horizontale, autour du point d'attente au-delà duquel le poisson a changé de place. */
export const LOITER_RADIUS = 0.1;
/** Durée passée dans ce rayon au bout de laquelle le poisson part. */
export const LOITER_SECONDS = 9;
/** Écart aux obstacles d'un trajet de sortie : la marge de la blennie (`wallMargin`). */
const EXIT_ROOM = 0.055;
/** En deçà de cet écart, le poisson s'éloigne tout de suite de l'obstacle, sans attendre. */
export const TOUCH_ROOM = 0.03;
/** Distance du point visé pour s'éloigner d'un obstacle touché. */
const TOUCH_AWAY = 0.08;
/** Part horizontale minimale d'une normale pour s'écarter le long d'elle. */
const MIN_SIDEWAYS = 0.1;
/** Caps essayés autour du poisson, pas et portée du trajet exploré le long de chacun. */
const HEADINGS = 16;
const RAY_STEP = 0.02;
const RAY_STEPS = 15;

const SCRATCH_NORMAL: Vec3 = { x: 0, y: 0, z: 0 };
const EXIT: Vec3 = { x: 0, y: 0, z: 0 };
const RAY = { x: 0, z: 0 };

/**
 * Suit l'attente de `fish` après un pas de `dt` secondes, **en place** : le point d'attente
 * repart de sa position dès qu'il s'en est éloigné de `LOITER_RADIUS`, et, s'il sortait d'une
 * poche, seulement une fois à `EXIT_ROOM` de tout obstacle. Sans effet hors de `LOITERERS`.
 */
export function trackLoiterInPlace(
  fish: Mutable<Fish>,
  dt: number,
  obstacles: readonly Obstacle[],
): void {
  if (!LOITERERS.has(fish.species)) {
    return;
  }
  const { loiterX, loiterZ, loiterTime = 0 } = fish;
  const moved =
    loiterX === undefined ||
    loiterZ === undefined ||
    Math.hypot(fish.x - loiterX, fish.z - loiterZ) > LOITER_RADIUS;
  if (
    moved &&
    (loiterTime < LOITER_SECONDS || roomAt(obstacles, fish.x, fish.y, fish.z) >= EXIT_ROOM)
  ) {
    fish.loiterX = fish.x;
    fish.loiterZ = fish.z;
    fish.loiterTime = 0;
    return;
  }
  fish.loiterTime = loiterTime + dt;
}

/**
 * Point visé par `fish` pour changer de place, ou `null` s'il n'a pas à le faire (ou hors de
 * `LOITERERS`). L'objet rendu est réécrit à chaque appel : à lire tout de suite.
 *
 * - À moins de `TOUCH_ROOM` d'un obstacle : tout droit à l'opposé.
 * - Après `LOITER_SECONDS` au même endroit : parmi `HEADINGS` caps, à sa hauteur puis au plafond
 *   de son étage (au-dessus des coraux bas), le bout du trajet dégagé le plus loin du point
 *   d'attente. Le choix se confirme de lui-même à mesure qu'il s'éloigne.
 */
export function pocketExit(
  fish: Fish,
  bounds: SwimBounds,
  obstacles: readonly Obstacle[],
): Vec3 | null {
  if (!LOITERERS.has(fish.species)) {
    return null;
  }
  const touched = awayFromTouch(fish, bounds, obstacles);
  if (touched !== null) {
    return touched;
  }
  const { loiterX, loiterZ, loiterTime = 0 } = fish;
  if (loiterX === undefined || loiterZ === undefined || loiterTime < LOITER_SECONDS) {
    return null;
  }
  const top = Math.min(bounds.hard.maxY, bounds.preferredMaxY);
  let best = -1;
  for (let level = 0; level < 2; level++) {
    const y = level === 0 ? Math.min(fish.y, top) : top;
    for (let k = 0; k < HEADINGS; k++) {
      castRay(fish, y, (2 * Math.PI * k) / HEADINGS, bounds, obstacles);
      const away = Math.hypot(RAY.x - loiterX, RAY.z - loiterZ);
      if (away > best) {
        best = away;
        EXIT.x = RAY.x;
        EXIT.y = y;
        EXIT.z = RAY.z;
      }
    }
  }
  return EXIT;
}

/** Point à l'opposé de l'obstacle touché (`TOUCH_ROOM`), dans les bornes de nage, ou `null`. */
function awayFromTouch(
  fish: Fish,
  bounds: SwimBounds,
  obstacles: readonly Obstacle[],
): Vec3 | null {
  let room = TOUCH_ROOM;
  let nx = 0;
  let nz = 0;
  for (const o of obstacles) {
    const d = obstacleDistance(o, fish.x, fish.y, fish.z, SCRATCH_NORMAL);
    if (d < room) {
      room = d;
      nx = SCRATCH_NORMAL.x;
      nz = SCRATCH_NORMAL.z;
    }
  }
  const sideways = Math.hypot(nx, nz);
  if (sideways <= MIN_SIDEWAYS) {
    return null; // rien de touché, ou obstacle dessous : la tenue d'étage s'en charge
  }
  const { hard } = bounds;
  const x = fish.x + (nx / sideways) * TOUCH_AWAY;
  const z = fish.z + (nz / sideways) * TOUCH_AWAY;
  EXIT.x = Math.min(hard.maxX, Math.max(hard.minX, x));
  EXIT.y = Math.min(fish.y, bounds.preferredMaxY);
  EXIT.z = Math.min(hard.maxZ, Math.max(hard.minZ, z));
  return EXIT;
}

/**
 * Bout du trajet dégagé depuis `fish` à la hauteur `y` et au cap `yaw`, écrit dans `RAY` : il
 * s'arrête à une paroi, ou à un point à moins de `EXIT_ROOM` d'un obstacle, sauf si le trajet
 * s'en éloigne (poisson parti de tout près).
 */
function castRay(
  fish: Fish,
  y: number,
  yaw: number,
  bounds: SwimBounds,
  obstacles: readonly Obstacle[],
): void {
  const { hard } = bounds;
  const ux = Math.cos(yaw);
  const uz = Math.sin(yaw);
  let room = roomAt(obstacles, fish.x, fish.y, fish.z);
  RAY.x = fish.x;
  RAY.z = fish.z;
  for (let step = 1; step <= RAY_STEPS; step++) {
    const x = fish.x + ux * step * RAY_STEP;
    const z = fish.z + uz * step * RAY_STEP;
    if (x < hard.minX || x > hard.maxX || z < hard.minZ || z > hard.maxZ) {
      return;
    }
    const next = roomAt(obstacles, x, y, z);
    if (next < EXIT_ROOM && next <= room) {
      return;
    }
    room = next;
    RAY.x = x;
    RAY.z = z;
  }
}

/** Distance du point à l'obstacle le plus proche ; +∞ sans obstacle. */
function roomAt(obstacles: readonly Obstacle[], x: number, y: number, z: number): number {
  let room = Number.POSITIVE_INFINITY;
  for (const o of obstacles) {
    room = Math.min(room, obstacleDistance(o, x, y, z, SCRATCH_NORMAL));
  }
  return room;
}
