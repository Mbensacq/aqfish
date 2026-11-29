import { PELLET_SATIATION } from './feeding-constants';
import { speciesSheet, type Diet } from './species-sheet';
import type { SpeciesId } from './species';

/**
 * Types de nourriture selon le régime des espèces (issue #892, ADR 0192) : **paillettes**
 * (nourriture d'omnivore, celle d'avant l'issue), **pastilles végétales** (herbivores et
 * brouteurs) et **proies congelées** (carnivores). Le régime de chaque espèce est celui de sa
 * fiche (`speciesSheet(id).diet`, sourcé ou noté « approximation de jeu »).
 *
 * Règles (approximations de jeu) :
 * - les paillettes calment la faim de tous les animaux de `PELLET_SATIATION`, comme avant :
 *   le type par défaut ne change aucun comportement (empreintes de non-régression) ;
 * - la nourriture de son régime (pastilles pour un herbivore, proies pour un carnivore) calme
 *   davantage la faim (`DIET_MATCH_SATIATION`) ; un omnivore mange tout comme des paillettes ;
 * - un type inadapté (proies pour un herbivore, pastilles pour un carnivore) est mangé à
 *   contrecœur : il calme moins la faim (`DIET_MISMATCH_SATIATION`) ;
 * - un affamé vise d'abord la nourriture de son régime, s'il en voit (`sim/feeding.ts`).
 *
 * Un granulé sans type (sauvegarde d'avant l'issue) est une paillette (`pelletKind`).
 */

/** Types de nourriture, dans l'ordre du panneau de nourrissage. */
export const FOOD_KINDS = ['paillettes', 'pastilles', 'proies'] as const;

export type FoodKind = (typeof FOOD_KINDS)[number];

/** Granulé vu par son type (`FoodPellet.kind`, `sim/food.ts`). */
export interface KindTagged {
  readonly kind?: FoodKind;
}

/** Type par défaut : celui des granulés d'avant l'issue #892. */
export const DEFAULT_FOOD_KIND: FoodKind = 'paillettes';

/** Libellés affichés, en français. */
export const FOOD_KIND_LABELS: Readonly<Record<FoodKind, string>> = Object.freeze({
  paillettes: 'Paillettes',
  pastilles: 'Pastilles végétales',
  proies: 'Proies congelées',
});

/** Faim retirée par un granulé du régime de l'animal (plus qu'une paillette). */
export const DIET_MATCH_SATIATION = 0.35;
/** Faim retirée par un granulé inadapté, mangé à contrecœur (moins qu'une paillette). */
export const DIET_MISMATCH_SATIATION = 0.1;

/** Vrai si `value` est un type de nourriture connu. */
export function isFoodKind(value: unknown): value is FoodKind {
  return typeof value === 'string' && (FOOD_KINDS as readonly string[]).includes(value);
}

/** Type d'un granulé : `kind`, ou paillettes s'il n'en porte pas (ancienne sauvegarde). */
export function pelletKind(pellet: KindTagged): FoodKind {
  return pellet.kind ?? DEFAULT_FOOD_KIND;
}

/** Régime de l'espèce `species` (fiche) ; omnivore si l'espèce n'est pas donnée. */
export function dietOf(species: SpeciesId | undefined): Diet {
  return species === undefined ? 'omnivore' : speciesSheet(species).diet.value;
}

/** Type de nourriture propre au régime `diet` (paillettes pour un omnivore). */
export function preferredKind(diet: Diet): FoodKind {
  return diet === 'herbivore' ? 'pastilles' : diet === 'carnivore' ? 'proies' : 'paillettes';
}

/** Faim retirée par un granulé de type `kind` chez un animal de régime `diet`. */
export function kindSatiation(diet: Diet, kind: FoodKind): number {
  if (kind === DEFAULT_FOOD_KIND || diet === 'omnivore') {
    return PELLET_SATIATION;
  }
  return kind === preferredKind(diet) ? DIET_MATCH_SATIATION : DIET_MISMATCH_SATIATION;
}

/**
 * Faim après un granulé de type `kind` mangé par un animal de régime `diet` :
 * `hunger − kindSatiation`, jamais négative.
 */
export function satiateWith(hunger: number, diet: Diet, kind: FoodKind): number {
  return Math.max(0, hunger - kindSatiation(diet, kind));
}

/**
 * Donne le type `kind` aux `count` derniers granulés de `food` (ceux d'un dépôt), **en
 * place**. Paillettes : rien à faire (le granulé sans type en est une, sauvegarde inchangée).
 */
export function tagLastPelletsInPlace<T extends KindTagged>(
  food: T[],
  count: number,
  kind: FoodKind,
): void {
  if (kind === DEFAULT_FOOD_KIND) {
    return;
  }
  for (let i = Math.max(0, food.length - count); i < food.length; i++) {
    food[i] = { ...food[i], kind };
  }
}

/** Vrai si `food` contient au moins un granulé de type `kind`. */
export function hasKind(food: readonly KindTagged[], kind: FoodKind): boolean {
  for (const pellet of food) {
    if (pelletKind(pellet) === kind) {
      return true;
    }
  }
  return false;
}
