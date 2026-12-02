import { SPECIES, type SpeciesId } from './species';
import type { Fish } from './swimmer';

/**
 * Repérer les animaux (issue #919, `docs/EDITION-GRAND-PUBLIC.md` § 4) : quel animal est sous
 * le pointeur, et quels individus d'une espèce mettre en évidence depuis la légende. Lecture
 * seule du monde : rien n'est écrit, rien n'est tiré au hasard.
 */

/** Ce que le repérage lit d'un animal : identifiant, espèce et centre (m, repère du bac). */
export type SpottableAnimal = Pick<Fish, 'id' | 'species' | 'x' | 'y' | 'z'>;

/**
 * Rayon minimal de repérage sous le pointeur, en m (**approximation de jeu**) : un néon ne
 * fait que quelques pixels à l'écran, la zone qui le désigne est donc un peu plus large que
 * lui.
 */
export const SPOT_MIN_RADIUS = 0.02;

/**
 * Part de la longueur du corps prise comme rayon de repérage (**approximation de jeu**) : un
 * peu plus que la demi-longueur, pour viser l'animal même par la queue ou le museau.
 */
export const SPOT_BODY_SHARE = 0.6;

/** Rayon de repérage d'un animal de `species`, en m (`SPOT_MIN_RADIUS` au moins). */
export function spotRadius(species: SpeciesId): number {
  return Math.max(SPOT_MIN_RADIUS, SPECIES[species].bodyLength * SPOT_BODY_SHARE);
}

/**
 * Animal désigné par le rayon `origin` + t·`direction` (t > 0, direction pas forcément
 * unitaire) : parmi ceux dont le centre est à au plus `spotRadius` du rayon, celui qui en est
 * le plus près rapporté à son rayon (on vise le poisson qu'on montre, pas son voisin de banc) ;
 * à égalité, le plus proche de la caméra. `null` si aucun, ou si la direction est nulle ou non
 * finie.
 */
export function animalUnderRay<T extends SpottableAnimal>(
  animals: readonly T[],
  origin: readonly [number, number, number],
  direction: readonly [number, number, number],
): T | null {
  const length = Math.hypot(direction[0], direction[1], direction[2]);
  if (!(length > 0) || !Number.isFinite(length)) {
    return null;
  }
  const unit = [direction[0] / length, direction[1] / length, direction[2] / length] as const;
  let best: T | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  let bestDepth = Number.POSITIVE_INFINITY;
  for (const animal of animals) {
    const ox = animal.x - origin[0];
    const oy = animal.y - origin[1];
    const oz = animal.z - origin[2];
    const depth = ox * unit[0] + oy * unit[1] + oz * unit[2];
    if (!(depth > 0)) {
      continue;
    }
    const off = Math.hypot(ox - depth * unit[0], oy - depth * unit[1], oz - depth * unit[2]);
    const score = off / spotRadius(animal.species);
    if (score > 1) {
      continue;
    }
    if (score < bestScore || (score === bestScore && depth < bestDepth)) {
      best = animal;
      bestScore = score;
      bestDepth = depth;
    }
  }
  return best;
}

/** Identifiants des animaux de `species`, dans l'ordre du monde (vide s'il n'y en a aucun). */
export function animalsOfSpecies(
  animals: readonly SpottableAnimal[],
  species: SpeciesId,
): readonly number[] {
  return animals.filter((animal) => animal.species === species).map((animal) => animal.id);
}
