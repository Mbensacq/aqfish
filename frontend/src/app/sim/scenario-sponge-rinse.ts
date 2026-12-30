import { aboveOutOf, atMostOutOf } from './scenario-bounds';

/**
 * Éponge rincée en douceur, vue par les scénarios guidés (#1287, ADR 0214) : condition
 * `sponge-clean-bacteria-kept`, vraie quand l'éponge du filtre est encrassée à `dirt` au plus
 * (`ScenarioFacts.spongeDirt`, `sim/filter-rinse.ts`) **et** que le filtre garde une maturité d'au
 * moins `maturity` (`ScenarioFacts.filterMaturity`, `sim/filter-maturation.ts`). Elle dit que
 * l'éponge a été rincée sans perdre le filtre biologique.
 *
 * `sponge-dirt-at-most` seule se coche aussi après un rinçage au robinet : l'éponge en sort
 * propre, mais le chlore tue `TAP_RINSE_LOSS` des bactéries (la moitié, approximation de jeu) et le
 * filtre met des semaines de jeu à se repeupler. Ici, le rinçage au robinet laisse la condition
 * fausse pendant toute la séance ; ne rien faire aussi, l'éponge restant encrassée.
 *
 * Les deux grandeurs sont déjà relevées pour d'autres conditions : aucun fait ajouté, aucun champ
 * ajouté au monde ; ni la simulation, ni le format de sauvegarde ne changent.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Condition `sponge-clean-bacteria-kept`. */
export interface SpongeRinseCondition {
  readonly kind: 'sponge-clean-bacteria-kept';
  /** Encrassement de l'éponge au plus, dans [0, 1[ (à 1, une éponge bouchée la remplirait). */
  readonly dirt: number;
  /** Maturité du filtre au moins, dans ]0, 1] (à 0, un filtre vide la remplirait). */
  readonly maturity: number;
}

/**
 * Vrai si l'éponge est encrassée à `condition.dirt` au plus et que le filtre a une maturité d'au
 * moins `condition.maturity` (bornes incluses). Un relevé non fini ne la rend jamais vraie.
 */
export function spongeRinsedGently(
  condition: Pick<SpongeRinseCondition, 'dirt' | 'maturity'>,
  facts: { readonly spongeDirt: number; readonly filterMaturity: number },
): boolean {
  return (
    Number.isFinite(facts.spongeDirt) &&
    Number.isFinite(facts.filterMaturity) &&
    facts.spongeDirt <= condition.dirt &&
    facts.filterMaturity >= condition.maturity
  );
}

/**
 * Raison pour laquelle `sponge-clean-bacteria-kept` ne peut jamais devenir vraie, ou n'aurait pas
 * de sens, `null` sinon : encrassement dans [0, 1[, maturité dans ]0, 1].
 */
export function spongeRinseUnreachable(
  condition: Pick<SpongeRinseCondition, 'dirt' | 'maturity'>,
): string | null {
  return (
    atMostOutOf(condition.dirt, 0, 1, 'encrassement de l’éponge') ??
    aboveOutOf(condition.maturity, 0, 1, 'maturité du filtre')
  );
}
