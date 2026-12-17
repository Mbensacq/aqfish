import { MAX_CATAPPA_LEAVES } from './catappa';
import type { ScenarioCondition, ScenarioFacts } from './classroom-scenario';
import { chlorineAtMost, chlorineThresholdOutOf } from './scenario-tap-water';

/**
 * Produits versés dans l'eau vus par les scénarios guidés (#1242, #1246, ADR 0214) : le chlore de
 * l'eau du robinet, que le conditionneur retire (`chlorine-at-most`), et les tanins des feuilles
 * de catappa (`tannins-at-least`), que seules des feuilles posées apportent. La condition sur les
 * tanins lit la réserve des feuilles (`catappaStrength`, `sim/catappa.ts`) : 1 par feuille
 * neuve, qui baisse à mesure qu'elle se décompose. Ni le modèle des feuilles ni le format de
 * sauvegarde ne changent. Regroupées pour tenir la limite de complexité de `careConditionMet`
 * (`sim/scenario-care-conditions.ts`).
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Condition de soin portée sur un produit versé dans l'eau. */
export type ProductCondition = Extract<
  ScenarioCondition,
  { readonly kind: 'chlorine-at-most' | 'tannins-at-least' }
>;

/** Vrai si `condition` porte sur un produit versé dans l'eau (chlore, tanins). */
export function isProductCondition(condition: ScenarioCondition): condition is ProductCondition {
  return condition.kind === 'chlorine-at-most' || condition.kind === 'tannins-at-least';
}

/**
 * Vrai si la réserve de tanins `actual` est au moins `wanted` ; une valeur non finie ne l'est
 * jamais.
 */
export function tanninsAtLeast(actual: number, wanted: number): boolean {
  return Number.isFinite(actual) && Number.isFinite(wanted) && actual >= wanted;
}

/**
 * `null` si `strength` est un seuil que `tannins-at-least` peut viser, la raison sinon : dans
 * ]0, `MAX_CATAPPA_LEAVES`] (à 0, la condition serait toujours vraie ; au-delà, même des feuilles
 * toutes neuves ne l'atteindraient pas).
 */
export function tanninsThresholdOutOf(strength: number): string | null {
  return Number.isFinite(strength) && strength > 0 && strength <= MAX_CATAPPA_LEAVES
    ? null
    : `réserve de tanins dans ]0, ${MAX_CATAPPA_LEAVES}] attendue (reçu : ${strength})`;
}

/** Vrai si la condition sur un produit `condition` est remplie par `facts`. */
export function productConditionMet(
  condition: ProductCondition,
  facts: Pick<ScenarioFacts, 'chlorine' | 'tannins'>,
): boolean {
  return condition.kind === 'chlorine-at-most'
    ? chlorineAtMost(facts.chlorine, condition.mgPerLiter)
    : tanninsAtLeast(facts.tannins, condition.strength);
}

/** Raison pour laquelle la condition sur un produit `condition` ne peut jamais devenir vraie. */
export function productUnreachable(condition: ProductCondition): string | null {
  return condition.kind === 'chlorine-at-most'
    ? chlorineThresholdOutOf(condition.mgPerLiter)
    : tanninsThresholdOutOf(condition.strength);
}
