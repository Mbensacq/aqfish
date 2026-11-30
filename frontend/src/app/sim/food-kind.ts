import { PELLET_SATIATION } from './feeding-constants';
import { FOOD_KIND_INFO, FOOD_KINDS, type FoodKind, type FoodNutrition } from './food-kind-catalog';
import { speciesSheet, type Diet } from './species-sheet';
import type { SpeciesId } from './species';

export {
  FOOD_FAMILIES,
  FOOD_FAMILY_LABELS,
  FOOD_KINDS,
  FOOD_KIND_INFO,
  type FoodFamily,
  type FoodKind,
  type FoodKindInfo,
  type FoodNutrition,
} from './food-kind-catalog';

/**
 * Types de nourriture selon le régime des espèces (issue #892, ADR 0192 ; familles de #943,
 * ADR 0196). Le catalogue (`sim/food-kind-catalog.ts`) donne pour chaque type sa famille, où
 * il reste dans l'eau et ce qu'il nourrit (`nutrition`) ; le régime de chaque espèce est celui
 * de sa fiche (`speciesSheet(id).diet`, sourcé ou noté « approximation de jeu »).
 *
 * Règles (approximations de jeu) :
 * - un aliment **mixte** (paillettes, granulés) calme la faim de tous les animaux de
 *   `PELLET_SATIATION`, comme avant : le type par défaut ne change aucun comportement ;
 * - la nourriture de son régime (végétale pour un herbivore, animale pour un carnivore) calme
 *   davantage la faim (`DIET_MATCH_SATIATION`) ; un omnivore mange tout comme des paillettes ;
 * - un type inadapté (animale pour un herbivore, végétale pour un carnivore) est mangé à
 *   contrecœur : il calme moins la faim (`DIET_MISMATCH_SATIATION`) et donne une carence
 *   (`sim/food-deficiency.ts`) ;
 * - un affamé vise d'abord la nourriture de son régime, s'il en voit (`sim/feeding.ts`).
 *
 * Un granulé sans type (sauvegarde d'avant l'issue #892) est une paillette (`pelletKind`).
 */

/** Granulé vu par son type (`FoodPellet.kind`, `sim/food.ts`). */
export interface KindTagged {
  readonly kind?: FoodKind;
}

/** Type par défaut : celui des granulés d'avant l'issue #892. */
export const DEFAULT_FOOD_KIND: FoodKind = 'paillettes';

/** Libellés affichés, en français (`FoodKindInfo.label`). */
export const FOOD_KIND_LABELS: Readonly<Record<FoodKind, string>> = Object.freeze(
  // `fromEntries` perd les clés littérales : on les retrouve, une par type du catalogue.
  Object.fromEntries(FOOD_KINDS.map((kind) => [kind, FOOD_KIND_INFO[kind].label])) as Record<
    FoodKind,
    string
  >,
);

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

/** Nutrition d'un granulé (`FoodKindInfo.nutrition` de son type). */
export function pelletNutrition(pellet: KindTagged): FoodNutrition {
  return FOOD_KIND_INFO[pelletKind(pellet)].nutrition;
}

/** Régime de l'espèce `species` (fiche) ; omnivore si l'espèce n'est pas donnée. */
export function dietOf(species: SpeciesId | undefined): Diet {
  return species === undefined ? 'omnivore' : speciesSheet(species).diet.value;
}

/**
 * Nutrition propre au régime `diet` : végétale pour un herbivore, animale pour un carnivore,
 * `null` pour un omnivore (tout lui convient).
 */
export function preferredNutrition(diet: Diet): FoodNutrition | null {
  return diet === 'herbivore' ? 'vegetale' : diet === 'carnivore' ? 'animale' : null;
}

/**
 * Type de référence du régime `diet` (issue #892) : pastilles végétales pour un herbivore,
 * proies pour un carnivore, paillettes pour un omnivore.
 */
export function preferredKind(diet: Diet): FoodKind {
  return diet === 'herbivore' ? 'pastilles' : diet === 'carnivore' ? 'proies' : 'paillettes';
}

/**
 * Vrai si le type `kind` est inadapté au régime `diet` : nourriture animale pour un
 * herbivore, végétale pour un carnivore. Un aliment mixte ou un omnivore : jamais.
 */
export function isUnsuitable(diet: Diet, kind: FoodKind): boolean {
  const preferred = preferredNutrition(diet);
  const nutrition = FOOD_KIND_INFO[kind].nutrition;
  return preferred !== null && nutrition !== 'mixte' && nutrition !== preferred;
}

/** Faim retirée par un granulé de type `kind` chez un animal de régime `diet`. */
export function kindSatiation(diet: Diet, kind: FoodKind): number {
  const preferred = preferredNutrition(diet);
  const nutrition = FOOD_KIND_INFO[kind].nutrition;
  if (preferred === null || nutrition === 'mixte') {
    return PELLET_SATIATION;
  }
  return nutrition === preferred ? DIET_MATCH_SATIATION : DIET_MISMATCH_SATIATION;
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

/** Vrai si `food` contient au moins un granulé de nutrition `nutrition`. */
export function hasNutrition(food: readonly KindTagged[], nutrition: FoodNutrition): boolean {
  for (const pellet of food) {
    if (pelletNutrition(pellet) === nutrition) {
      return true;
    }
  }
  return false;
}
