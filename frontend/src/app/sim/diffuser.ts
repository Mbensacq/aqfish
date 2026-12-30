import { bubbleSourceFor, DIFFUSER_HEIGHT, DIFFUSER_SIZE, type BubbleSource } from './bubbles';
import { environmentById, placeDimensions, placeEnvironment, type Place } from './environment';

/**
 * Relief du diffuseur d'air pour les animaux qui marchent sur le fond (issue #62, ADR 0231) :
 * ils l'enjambent au lieu de le traverser.
 *
 * Ce n'est pas un obstacle de `World.obstacles`. Un nageur ne descend jamais jusqu'à lui (centre
 * à 3 cm du sable au plus bas, diffuseur haut de 1,2 cm) ; contourné par les marcheurs à leur
 * marge des obstacles, il fermait avec le rocher voisin une poche où les crevettes restaient
 * jusqu'à une demi-heure.
 */

/**
 * Palier à pleine hauteur autour du diffuseur, en mètres. Avec sa demi-largeur, il couvre la
 * moitié de l'écart entre le centre et le museau du plus long marcheur du bac (crevette cerise,
 * 10 cm) : le milieu du corps, entre les points où le sol est lu, passe aussi au-dessus.
 */
export const DIFFUSER_APRON = 0.018;
/** Longueur de la rampe entre le palier et le sable, en mètres : montée progressive. */
export const DIFFUSER_RAMP = 0.024;
/** Vitesse de montée maximale imposée par le relief, en m/s : un animal pris dessous sort sans saut. */
export const DIFFUSER_LIFT_SPEED = 0.12;

/** Diffuseur du lieu `place`, `null` s'il n'en a pas. */
export function diffuserOf(place: Place): BubbleSource | null {
  return environmentById(placeEnvironment(place)).bubbles
    ? bubbleSourceFor(placeDimensions(place))
    : null;
}

/**
 * Hauteur ajoutée au sable au point (`x`, `z`) par le diffuseur `source`, en mètres :
 * `DIFFUSER_HEIGHT` sur lui et sur son palier, puis une rampe jusqu'à 0. Sans allocation.
 */
export function diffuserRelief(x: number, z: number, source: BubbleSource): number {
  const half = DIFFUSER_SIZE / 2 + DIFFUSER_APRON;
  const dx = Math.max(0, Math.abs(x - source.x) - half);
  const dz = Math.max(0, Math.abs(z - source.z) - half);
  const distance = Math.sqrt(dx * dx + dz * dz);
  return DIFFUSER_HEIGHT * Math.max(0, 1 - distance / DIFFUSER_RAMP);
}
