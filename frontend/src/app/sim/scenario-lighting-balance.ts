import { MAX_LIGHTING_HOURS, MIN_LIGHTING_HOURS } from './algae';
import { MAX_SAVED_PLANT_GROWTH } from './plant-growth';
import { outOf } from './scenario-bounds';

/**
 * Lampe réglée entre deux durées, vue par les scénarios guidés (#1288, ADR 0214) : condition
 * `lighting-balance`, vraie quand la durée d'éclairage (`ScenarioFacts.lighting`, `lightingOf`)
 * est comprise entre `min` et `max` heures par jour (bornes incluses), que les vitres sont
 * couvertes d'algues à `coverage` au plus (`ScenarioFacts.algaeCoverage`) et que la plus basse
 * pousse des plantes fragiles atteint `growth` voxels (`ScenarioFacts.fragileGrowth`,
 * `sim/scenario-grazer-balance.ts`). Elle dit qu'une durée d'éclairage calme les algues sans
 * coucher la plante exigeante.
 *
 * `lighting-at-most` seule se coche aussi lampe éteinte ou au minimum : les algues ne poussent
 * plus, mais une plante à fort besoin de lumière (`sim/plant-light.ts`) ne pousse plus sous la
 * moitié de la lumière et dépérit en dessous. La borne basse écarte ce mauvais geste.
 *
 * Les trois grandeurs sont déjà relevées pour d'autres conditions : aucun fait ajouté, aucun
 * champ ajouté au monde ; ni la simulation, ni le format de sauvegarde ne changent.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Condition `lighting-balance`. */
export interface LightingBalanceCondition {
  readonly kind: 'lighting-balance';
  /** Durée d'éclairage au moins, en heures par jour, dans [`MIN_LIGHTING_HOURS`, `max`]. */
  readonly min: number;
  /** Durée d'éclairage au plus, en heures par jour, dans [`min`, `MAX_LIGHTING_HOURS`]. */
  readonly max: number;
  /** Couverture moyenne des vitres par les algues, au plus, dans [0, 1]. */
  readonly coverage: number;
  /** Pousse de la plante fragile la moins poussée, au moins, en voxels. */
  readonly growth: number;
}

/** Relevé lu par `lighting-balance` (champs de `ScenarioFacts`). */
export interface LightingBalanceFacts {
  readonly lighting: number;
  readonly algaeCoverage: number;
  readonly fragileGrowth: number;
}

/**
 * Vrai si l'éclairage est dans [`min`, `max`], les algues à `coverage` au plus et la plante
 * fragile poussée d'au moins `growth` voxels (aucune plante fragile : jamais, sa pousse valant
 * −1). Un relevé non fini ne la rend jamais vraie.
 */
export function lightingBalanced(
  condition: Omit<LightingBalanceCondition, 'kind'>,
  facts: LightingBalanceFacts,
): boolean {
  return (
    Number.isFinite(facts.lighting) &&
    Number.isFinite(facts.algaeCoverage) &&
    Number.isFinite(facts.fragileGrowth) &&
    facts.lighting >= condition.min &&
    facts.lighting <= condition.max &&
    facts.algaeCoverage <= condition.coverage &&
    facts.fragileGrowth >= condition.growth
  );
}

/**
 * Raison pour laquelle `lighting-balance` ne peut jamais devenir vraie, `null` si elle le peut :
 * durées dans [`MIN_LIGHTING_HOURS`, `MAX_LIGHTING_HOURS`], la plus courte d'abord, couverture
 * dans [0, 1], pousse dans [0, `MAX_SAVED_PLANT_GROWTH`].
 */
export function lightingBalanceUnreachable(
  condition: Omit<LightingBalanceCondition, 'kind'>,
): string | null {
  const bounds =
    outOf(condition.min, MIN_LIGHTING_HOURS, MAX_LIGHTING_HOURS, 'éclairage minimal (h)') ??
    outOf(condition.max, MIN_LIGHTING_HOURS, MAX_LIGHTING_HOURS, 'éclairage maximal (h)');
  if (bounds !== null) {
    return bounds;
  }
  if (condition.min > condition.max) {
    return `éclairage minimal au plus égal au maximal attendu (reçu : ${condition.min} > ${condition.max})`;
  }
  return (
    outOf(condition.coverage, 0, 1, 'couverture des algues') ??
    outOf(condition.growth, 0, MAX_SAVED_PLANT_GROWTH, 'pousse de la plante fragile (voxels)')
  );
}
