import { MAX_CATAPPA_LEAVES } from './catappa';
import type { ScenarioCondition, ScenarioFacts } from './classroom-scenario';
import { chlorineAtMost, chlorineThresholdOutOf } from './scenario-tap-water';

/**
 * Produits versés dans l'eau vus par les scénarios guidés (#1242, #1246, #1259, ADR 0214) : le
 * chlore de l'eau du robinet, que le conditionneur retire (`chlorine-at-most`), les tanins des
 * feuilles de catappa (`tannins-at-least`), que seules des feuilles posées apportent, et le
 * charbon actif du filtre, qu'il faut retirer pendant un traitement (`carbon-absent`). La
 * condition sur les tanins lit la réserve des feuilles (`catappaStrength`, `sim/catappa.ts`) : 1
 * par feuille neuve, qui baisse à mesure qu'elle se décompose ; celle sur le charbon lit
 * `WaterState.carbon` (`sim/water-carbon.ts`). Ni ces modèles ni le format de sauvegarde ne
 * changent. Regroupées pour tenir la limite de complexité de `careConditionMet`
 * (`sim/scenario-care-conditions.ts`).
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Condition de soin portée sur un produit versé dans l'eau. */
export type ProductCondition = Extract<
  ScenarioCondition,
  { readonly kind: 'chlorine-at-most' | 'tannins-at-least' | 'carbon-absent' }
>;

/** Genres des conditions sur un produit versé dans l'eau. */
const PRODUCT_KINDS: ReadonlySet<ScenarioCondition['kind']> = new Set<ProductCondition['kind']>([
  'chlorine-at-most',
  'tannins-at-least',
  'carbon-absent',
]);

/** Vrai si `condition` porte sur un produit versé dans l'eau (chlore, tanins, charbon). */
export function isProductCondition(condition: ScenarioCondition): condition is ProductCondition {
  return PRODUCT_KINDS.has(condition.kind);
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
  facts: Pick<ScenarioFacts, 'chlorine' | 'tannins' | 'carbon'>,
): boolean {
  switch (condition.kind) {
    case 'chlorine-at-most':
      return chlorineAtMost(facts.chlorine, condition.mgPerLiter);
    case 'tannins-at-least':
      return tanninsAtLeast(facts.tannins, condition.strength);
    case 'carbon-absent':
      return facts.carbon !== true;
  }
}

/**
 * Raison pour laquelle la condition sur un produit `condition` ne peut jamais devenir vraie ;
 * `carbon-absent`, sans paramètre, peut toujours le devenir (retirer le charbon).
 */
export function productUnreachable(condition: ProductCondition): string | null {
  switch (condition.kind) {
    case 'chlorine-at-most':
      return chlorineThresholdOutOf(condition.mgPerLiter);
    case 'tannins-at-least':
      return tanninsThresholdOutOf(condition.strength);
    case 'carbon-absent':
      return null;
  }
}
