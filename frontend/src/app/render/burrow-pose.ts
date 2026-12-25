import { burrowHome, speciesBehavior } from '../sim/behaviors';
import { burrowEmergence, WATCH_HEAD_OUT, WATCH_PITCH } from '../sim/burrow-watch';
import type { Vec3 } from '../sim/flocking';
import type { Obstacle } from '../sim/obstacles';
import { SPECIES } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import type { TankPlace } from '../sim/environment';
import { boundsFor } from '../sim/world-place-tables';
import type { FishPose } from './fish-pose';

/**
 * Posture du guet au terrier (issue #1380, `sim/burrow-watch.ts`) : le gobie qui se tient à
 * l'entrée de son terrier est dressé (`WATCH_PITCH`) et enfoncé dans le sable, seule la tête
 * dépasse (`WATCH_HEAD_OUT` de sa longueur) ; le sable opaque cache le reste du corps.
 *
 * La simulation garde le poisson au ras du sable, dans ses bornes (sauvegardes inchangées) :
 * seul le rendu l'enfonce. Il reconnaît le guet à sa signature exacte (vitesse minimale de
 * l'espèce, virage nul, posés par `holdInBurrowInPlace` et jamais par la nage), et dose la
 * posture par la distance à l'entrée (`burrowEmergence`) : il s'enfonce en glissant vers
 * l'entrée, et ressort d'un coup quand la nage reprend.
 */

/** Lieu affiché : environnement, dimensions et obstacles du monde (un monde en est un). */
export interface BurrowPlace extends TankPlace {
  readonly obstacles: readonly Obstacle[];
}

const SCRATCH_HOME: Vec3 = { x: 0, y: 0, z: 0 };
/** Écart gardé entre la queue enfoncée et le fond du sable (m), pour qu'elle n'en sorte pas. */
export const TAIL_CLEARANCE = 0.005;

/**
 * Vrai si `fish`, d'une espèce qui guette, se tient à son terrier au pas courant (signature de
 * `holdInBurrowInPlace`).
 */
function holdsInBurrow(fish: Fish): boolean {
  return (
    speciesBehavior(fish.species)?.kind === 'guet' &&
    fish.turn === 0 &&
    fish.speed === SPECIES[fish.species].minSpeed
  );
}

/**
 * Applique la posture du guet à `pose` (pose interpolée de `fish`, modifiée en place) dans le
 * lieu `place`, pour une demi-longueur affichée `halfLength` (m) ; renvoie la part rentrée,
 * dans [0, 1] (0 : pose inchangée). Aucune allocation.
 */
export function applyBurrowPose(
  fish: Fish,
  pose: FishPose,
  seed: number,
  place: BurrowPlace | undefined,
  halfLength: number,
): number {
  if (place === undefined || !holdsInBurrow(fish)) {
    return 0;
  }
  const def = SPECIES[fish.species];
  const bounds = boundsFor(fish.species, place);
  const home = burrowHome(fish, seed, bounds, place.obstacles, def.wallMargin, SCRATCH_HOME);
  if (home === null) {
    return 0;
  }
  const e = burrowEmergence(Math.hypot(pose.x - home.x, pose.z - home.z));
  if (e === 0) {
    return 0;
  }
  // Sable de 0 (fond du bac) à `sandY` : la queue reste dans son épaisseur, quitte à moins
  // dresser le corps (un gobie plus long que le sable n'est pas épais).
  const sandY = bounds.hard.minY - def.wallMargin;
  const headOut = 2 * halfLength * WATCH_HEAD_OUT;
  const room = (headOut + sandY - TAIL_CLEARANCE) / (2 * halfLength);
  const pitch = room >= Math.sin(WATCH_PITCH) ? WATCH_PITCH : Math.asin(Math.max(0, room));
  const sunkY = sandY + headOut - halfLength * Math.sin(pitch);
  pose.x += (home.x - pose.x) * e;
  pose.y += (sunkY - pose.y) * e;
  pose.z += (home.z - pose.z) * e;
  pose.pitch += (pitch - pose.pitch) * e;
  return e;
}
