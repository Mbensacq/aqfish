import { isLanded, MAX_FOOD, type FoodPellet } from './food';

/**
 * Dépôts du sol vus par les scénarios guidés (#1263, ADR 0214) : condition `sludge-at-most`,
 * vraie quand il reste au plus `count` granulés **posés au fond** (`isLanded`). Ce sont les seuls
 * dépôts que la simulation connaît et les seuls que le siphon aspire (`siphonedFood`,
 * `sim/siphon.ts`) : les granulés qui flottent ou coulent encore n'en sont pas. Le siphon
 * n'expose aucune grandeur « vase » : elle se compte sur la nourriture du bac, sans champ ajouté
 * au monde ; ni le siphon, ni la nourriture, ni le format de sauvegarde ne changent.
 *
 * Différence avec `leftover-food-at-most` (#1178) : celle-ci compte toute la nourriture non
 * mangée, y compris celle qui vient d'être donnée et flotte encore ; `sludge-at-most` ne compte
 * que ce qui s'est déposé.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Granulés posés au fond parmi `food`, sans tableau intermédiaire. */
export function countSludge(food: readonly FoodPellet[]): number {
  let count = 0;
  for (const pellet of food) {
    if (isLanded(pellet)) {
      count++;
    }
  }
  return count;
}

/**
 * Bornes de `count` de `sludge-at-most` : de 0 (plus aucun dépôt) à `MAX_FOOD` − 1 ; au maximum,
 * le bac ne pouvant tenir plus de `MAX_FOOD` granulés, la condition serait toujours vraie.
 */
export const SLUDGE_COUNT_BOUNDS = [0, MAX_FOOD - 1] as const;
