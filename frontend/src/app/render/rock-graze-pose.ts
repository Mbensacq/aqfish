import { wrapAngle } from '../sim/motion';
import { peckPhase, ROCK_GRAZE_TILT, ROCK_HOLD_REACH } from '../sim/rock-graze';
import { rockSpotOf } from '../sim/rock-graze-holds';
import type { Fish } from '../sim/swimmer';
import type { FishPose } from './fish-pose';

/**
 * Posture du picorage (issue #1394, `sim/rock-graze.ts`) : le poisson arrêté à une roche penche
 * le corps vers elle (`ROCK_GRAZE_TILT`, plus que les bornes de nage de la simulation), museau
 * contre la pierre, et recule un peu entre deux coups de bec.
 */

/** Recul du museau entre deux coups de bec, en mètres. */
export const PECK_RECOIL = 0.014;

/**
 * Applique la posture à `pose` (pose interpolée de `fish`, modifiée en place) au temps simulé
 * `time`, pour une demi-longueur affichée `halfLength` (m) ; `motion` dose les coups de bec (0 :
 * « Réduire les mouvements », museau posé). Renvoie la part appliquée, dans [0, 1] (0 : pose
 * inchangée). Aucune allocation.
 */
export function applyRockGrazePose(
  fish: Fish,
  pose: FishPose,
  halfLength: number,
  time: number,
  motion: number,
): number {
  const spot = rockSpotOf(fish);
  if (spot === null) {
    return 0;
  }
  const distance = Math.hypot(pose.x - spot.x, pose.y - spot.y, pose.z - spot.z);
  const facing = Math.max(0, Math.cos(wrapAngle(spot.yaw - pose.yaw)));
  const e = Math.max(0, 1 - distance / ROCK_HOLD_REACH) * facing;
  if (e === 0) {
    return 0;
  }
  const recoil =
    PECK_RECOIL * motion * 0.5 * (1 - Math.cos(2 * Math.PI * peckPhase(time, fish.id)));
  const back = halfLength + recoil;
  const flat = Math.cos(ROCK_GRAZE_TILT) * back;
  pose.x += (spot.mouth.x - Math.cos(spot.yaw) * flat - pose.x) * e;
  pose.y += (spot.mouth.y + Math.sin(ROCK_GRAZE_TILT) * back - pose.y) * e;
  pose.z += (spot.mouth.z - Math.sin(spot.yaw) * flat - pose.z) * e;
  pose.pitch += (-ROCK_GRAZE_TILT - pose.pitch) * e;
  return e;
}
