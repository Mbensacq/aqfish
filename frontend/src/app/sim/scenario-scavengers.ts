import { MAX_TOTAL_FISH } from './constants';
import { isScavenger } from './scavenging';
import type { Entity } from './world-types';

/**
 * Nettoyeurs du fond vus par les scénarios guidés (#1274, ADR 0214) : condition
 * `scavengers-at-least`, vraie quand le bac compte au moins `count` animaux des espèces
 * charognardes (`SCAVENGERS` de `sim/scavenging.ts` : crevette cerise et néritine), ceux qui
 * mangent les granulés tombés au fond sans les chercher en nageant. Le module des charognards
 * n'expose aucun effectif ni aucune masse « nettoyée » : l'effectif se compte sur les animaux du
 * bac, sans champ ajouté au monde ; ni les charognards, ni la nourriture, ni le format de
 * sauvegarde ne changent. Que le fond soit propre se lit avec `sludge-at-most` (#1263).
 *
 * Corydoras et ancistrus mangent aussi les granulés tombés, mais en nageant vers eux
 * (`sim/feeding.ts`) : ils ne sont pas des charognards du module et ne sont pas comptés.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Nettoyeurs du fond parmi `entities`, sans tableau intermédiaire. */
export function countScavengers(entities: readonly Pick<Entity, 'species'>[]): number {
  let count = 0;
  for (const animal of entities) {
    if (isScavenger(animal.species)) {
      count++;
    }
  }
  return count;
}

/**
 * Bornes de `count` de `scavengers-at-least` : à 0, la condition serait toujours vraie ; au-delà
 * de `MAX_TOTAL_FISH`, le bac ne peut pas les tenir.
 */
export const SCAVENGER_COUNT_BOUNDS = [1, MAX_TOTAL_FISH] as const;
