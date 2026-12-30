import { MAX_TOTAL_FISH } from './constants';
import { isColonySpecies } from './shrimp-colony';
import type { Entity } from './world-types';

/**
 * Effectif de la colonie de crevettes vu par les scénarios guidés (#1262, ADR 0214) : condition
 * `shrimp-count-at-least`, vraie quand le bac compte au moins `count` crevettes des espèces en
 * colonie (`COLONY_SPECIES` de `sim/shrimp-colony.ts`, la crevette cerise), adultes et jeunes
 * confondus. Le module de la colonie n'expose pas d'effectif : il se compte sur les animaux du bac,
 * sans champ ajouté au monde ; ni le modèle de la colonie ni le format de sauvegarde ne changent.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Crevettes des espèces en colonie parmi `entities`, sans tableau intermédiaire. */
export function countColonyShrimp(entities: readonly Pick<Entity, 'species'>[]): number {
  let count = 0;
  for (const animal of entities) {
    if (isColonySpecies(animal.species)) {
      count++;
    }
  }
  return count;
}

/**
 * Bornes de `count` de `shrimp-count-at-least` : à 0, la condition serait toujours vraie ; au-delà
 * de `MAX_TOTAL_FISH`, le bac ne peut pas les tenir.
 */
export const SHRIMP_COUNT_BOUNDS = [1, MAX_TOTAL_FISH] as const;
