import { SICK_HEALTH, readHealth } from '../sim/health-summary';
import { HEALTH_FLOOR } from '../sim/health-scale';
import type { SpeciesDefinition } from '../sim/species';

/**
 * Posture d'un animal malade (issue #218) : le ternissement seul (ADR 0054) ne se lit qu'en
 * comparant deux images, et le renforcer ramène l'espèce à la couleur du sable. Un animal que le
 * tableau de bord compte malade (`SICK_HEALTH`) perd donc aussi son aplomb : il penche sur le
 * flanc et, s'il nage, pique du nez.
 *
 * Rendu seul : la simulation garde son cap et son inclinaison (sauvegardes et empreintes
 * inchangées). Valeurs de jeu, choisies sur capture (`side-affames`).
 */

/** Part de la posture dès le seuil `SICK_HEALTH`, dans [0, 1] ; 1 au plancher de santé. */
export const SICK_POSE_MIN = 0.6;
/**
 * Marge de santé au-dessus du seuil où la posture s'installe peu à peu, au lieu de basculer
 * l'animal d'une image à l'autre.
 */
export const SICK_POSE_ONSET = 0.02;
/** Inclinaison d'un nageur, nez vers le bas, au plancher de santé (rad). */
export const SICK_PITCH = 0.5;
/** Roulis sur le flanc au plancher de santé (rad), loin de celui d'un mort. */
export const SICK_ROLL = 0.6;

/**
 * Part de la posture pour une santé, dans [0, 1] : exactement 0 en bonne santé (et pour une
 * santé non finie, lue comme pleine), `SICK_POSE_MIN` au seuil, 1 au plancher.
 */
export function sickness(health: number): number {
  const h = readHealth(health);
  if (h >= SICK_HEALTH + SICK_POSE_ONSET) {
    return 0;
  }
  if (h > SICK_HEALTH) {
    return (SICK_POSE_MIN * (SICK_HEALTH + SICK_POSE_ONSET - h)) / SICK_POSE_ONSET;
  }
  return SICK_POSE_MIN + ((1 - SICK_POSE_MIN) * (SICK_HEALTH - h)) / (SICK_HEALTH - HEALTH_FLOOR);
}

/**
 * Inclinaison affichée d'un animal d'inclinaison `pitch` (rad, positif vers le haut) : un nageur
 * tend vers `-SICK_PITCH` selon `sickness` ; déjà plus piqué (fouille, picorage), il le reste.
 * Le nez ne traverse pas le sable : la marge au fond (`verticalMargin`, `sim/swim-margins.ts`)
 * couvre cette inclinaison. Les marcheurs du fond et les amphibiens, posés, gardent leur inclinaison.
 */
export function sickPitch(def: SpeciesDefinition, health: number, pitch: number): number {
  if (def.walker !== undefined || def.amphibian !== undefined || pitch <= -SICK_PITCH) {
    return pitch;
  }
  return pitch + (-SICK_PITCH - pitch) * sickness(health);
}

/** Roulis affiché (rad), d'un flanc ou de l'autre selon l'identifiant ; 0 en bonne santé. */
export function sickRoll(id: number, health: number): number {
  const share = sickness(health);
  if (share === 0) {
    return 0;
  }
  return id % 2 === 0 ? SICK_ROLL * share : -SICK_ROLL * share;
}
