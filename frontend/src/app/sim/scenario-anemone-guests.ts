import { MAX_TOTAL_FISH } from './constants';
import { SPECIES } from './species';
import type { Entity } from './world-types';

/**
 * Hôtes des anémones vus par les scénarios guidés (#1275, ADR 0214) : condition
 * `anemone-guests-at-least`, vraie quand le bac compte au moins `count` animaux des espèces qui
 * s'attachent à une anémone (`SpeciesDefinition.anemone` : le poisson-clown). Les anémones du
 * récif (`sim/anemones.ts`, ADR 0041) sont tirées de la graine du monde, sans état : leur nombre
 * est fixé par l'environnement et l'élève ne peut ni en poser ni en retirer. Le module n'expose
 * donc pas d'effectif à faire varier ; la condition se lit sur les animaux du bac, comme
 * `bondedCount` de `sim/world.ts`, sans champ ajouté au monde ; ni les anémones, ni les poissons,
 * ni le format de sauvegarde ne changent.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Animaux attachés à une anémone parmi `entities`, sans tableau intermédiaire. */
export function countAnemoneGuests(entities: readonly Pick<Entity, 'species'>[]): number {
  let count = 0;
  for (const animal of entities) {
    if (SPECIES[animal.species].anemone !== undefined) {
      count++;
    }
  }
  return count;
}

/**
 * Bornes de `count` de `anemone-guests-at-least` : à 0, la condition serait toujours vraie ;
 * au-delà de `MAX_TOTAL_FISH`, le bac ne peut pas les tenir.
 */
export const ANEMONE_GUEST_COUNT_BOUNDS = [1, MAX_TOTAL_FISH] as const;
