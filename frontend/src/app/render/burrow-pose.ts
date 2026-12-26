import { burrowEntryOf } from '../sim/burrow-holds';
import { burrowEmergence, WATCH_HEAD_OUT, WATCH_PITCH } from '../sim/burrow-watch';
import { SPECIES } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import type { FishPose } from './fish-pose';

/**
 * Posture du guet au terrier (issue #1380, `sim/burrow-watch.ts`) : le gobie qui se tient à
 * l'entrée de son terrier est dressé (`WATCH_PITCH`) et enfoncé dans le sable, seule la tête
 * dépasse (`WATCH_HEAD_OUT` de sa longueur) ; le sable opaque cache le reste du corps.
 *
 * La simulation garde le poisson au ras du sable, dans ses bornes (sauvegardes inchangées) :
 * seul le rendu l'enfonce. Elle lui dit qui guette et à quelle entrée (`burrowEntryOf`, #1389) ;
 * la posture est dosée par la distance à cette entrée (`burrowEmergence`) : le gobie s'enfonce
 * en glissant vers elle, et ressort d'un coup quand la nage reprend.
 */

/** Écart gardé entre la queue enfoncée et le fond du sable (m), pour qu'elle n'en sorte pas. */
export const TAIL_CLEARANCE = 0.005;

/**
 * Applique la posture du guet à `pose` (pose interpolée de `fish`, modifiée en place), pour une
 * demi-longueur affichée `halfLength` (m) ; renvoie la part rentrée, dans [0, 1] (0 : pose
 * inchangée). Aucune allocation.
 */
export function applyBurrowPose(fish: Fish, pose: FishPose, halfLength: number): number {
  const home = burrowEntryOf(fish);
  if (home === null) {
    return 0;
  }
  const e = burrowEmergence(Math.hypot(pose.x - home.x, pose.z - home.z));
  if (e === 0) {
    return 0;
  }
  // Sable de 0 (fond du bac) à `sandY` : la queue reste dans son épaisseur, quitte à moins
  // dresser le corps (un gobie plus long que le sable n'est pas épais).
  const sandY = home.y - SPECIES[fish.species].wallMargin;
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
