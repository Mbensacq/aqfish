import { isUnsuitable, type FoodKind } from './food-kind';
import type { Diet } from './species-sheet';

/**
 * Carence alimentaire (issue #943, ADR 0196) : un animal nourri d'un type inadapté à son
 * régime (proies pour un herbivore, végétaux pour un carnivore, `isUnsuitable`) accumule une
 * carence `deficiency` ∈ [0, 1] ; chaque granulé adapté ou mixte la résorbe d'autant. Au-delà
 * de `DEFICIENCY_THRESHOLD`, la carence est une cause de souffrance (`sim/wellbeing.ts`) : la
 * santé baisse, la nage ralentit et les couleurs ternissent (`sim/health-scale.ts`).
 *
 * Le champ est facultatif : absent tant que l'animal n'a rien mangé d'inadapté (monde neuf,
 * sauvegarde d'avant l'issue, bac nourri de paillettes) ; les empreintes de non-régression d'un
 * bac nourri par défaut ne changent donc pas. Aucun dosage imposé : seule la nature de la
 * nourriture compte, pas sa quantité.
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Carence ajoutée par un granulé inadapté (retirée par un granulé adapté ou mixte). */
export const DEFICIENCY_STEP = 0.2;
/** Carence à partir de laquelle l'animal souffre (trois granulés inadaptés de suite). */
export const DEFICIENCY_THRESHOLD = 0.5;
/** Poids de la carence parmi les causes de souffrance : demi-cause, comme un pH hors plage. */
export const DEFICIENCY_STRESS = 0.5;

/** Animal vu par la carence. */
export interface DeficiencySubject {
  deficiency?: number;
}

/**
 * Carence après un granulé de type `kind` mangé par un animal de régime `diet`, dans [0, 1] ;
 * `undefined` si l'animal n'en a jamais eu et que le granulé lui convient (champ absent).
 * Une valeur non finie (état corrompu) repart de 0.
 */
export function deficiencyAfter(
  deficiency: number | undefined,
  diet: Diet,
  kind: FoodKind,
): number | undefined {
  const unsuitable = isUnsuitable(diet, kind);
  if (deficiency === undefined && !unsuitable) {
    return undefined;
  }
  const base = deficiency !== undefined && Number.isFinite(deficiency) ? deficiency : 0;
  const next = base + (unsuitable ? DEFICIENCY_STEP : -DEFICIENCY_STEP);
  return next < 0 ? 0 : next > 1 ? 1 : next;
}

/** Met à jour la carence de `animal` après un granulé de `kind`, **en place**. */
export function eatForDeficiencyInPlace(
  animal: DeficiencySubject,
  diet: Diet,
  kind: FoodKind,
): void {
  const next = deficiencyAfter(animal.deficiency, diet, kind);
  if (next !== undefined) {
    animal.deficiency = next;
  }
}

/** Vrai si la carence `deficiency` fait souffrir l'animal. */
export function isDeficient(deficiency: number | undefined): boolean {
  return deficiency !== undefined && deficiency >= DEFICIENCY_THRESHOLD;
}

/** Poids de la carence dans les causes de souffrance : `DEFICIENCY_STRESS` ou 0. */
export function deficiencyHealthStress(deficiency: number | undefined): number {
  return isDeficient(deficiency) ? DEFICIENCY_STRESS : 0;
}

/** Vrai si `value` est une carence valide d'une sauvegarde : nombre dans [0, 1]. */
export function isDeficiencyValue(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}
