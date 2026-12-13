import { FILTER_MATURE_AT, filterMaturityPercent } from './filter-maturation';
import { CARE_TEXTS, careText, frenchCareText, type CareText } from './care-session-text';
import type { MutableWaterState, WaterState } from './water';

/**
 * Rinçage de l'éponge du filtre, étape « filtre » de la séance d'entretien guidée (issue #606,
 * lot 3 de #593, ADR 0140). Fonctions pures, sans hasard ni horloge.
 *
 * Dans l'eau du bac (retirée au seau), l'éponge perd sa saleté et garde ses bactéries
 * nitrifiantes : seul son encrassement (`WaterState.spongeDirt`, issue #1162) revient à zéro.
 * Au robinet, l'éponge est aussi propre, mais le chlore tue une part `TAP_RINSE_LOSS` des
 * bactéries : l'efficacité du filtre (`water.filter`) baisse d'autant, et le filtre repart en
 * maturation (`sim/filter-maturation.ts`, marque `cycling`) pour se repeupler. L'ammoniaque
 * n'est pas touchée sur le coup : c'est le filtre affaibli qui la convertit moins bien, d'où le
 * pic des jours suivants (`stepWaterInPlace`).
 */

/** Eau de rinçage de l'éponge. */
export type FilterRinseWater = 'bac' | 'robinet';

/** Eaux de rinçage proposées, dans l'ordre d'affichage. */
export const FILTER_RINSE_WATERS: readonly FilterRinseWater[] = ['bac', 'robinet'];

/**
 * Part des bactéries du filtre tuée par un rinçage à l'eau du robinet. Approximation de jeu :
 * aucune source chiffrée, seulement le conseil de rincer dans l'eau du bac.
 */
export const TAP_RINSE_LOSS = 0.5;

/**
 * Libellé du choix et phrase « pourquoi » affichée une fois choisi, décrits (#1164) :
 * l'interface les compose dans sa langue (`careText.rinse.<eau>.*`).
 */
export const DESCRIBED_RINSE_TEXT: Readonly<
  Record<FilterRinseWater, { readonly label: CareText; readonly why: CareText }>
> = {
  bac: { label: careText('rinse.bac.label'), why: careText('rinse.bac.why') },
  robinet: { label: careText('rinse.robinet.label'), why: careText('rinse.robinet.why') },
};

/** Libellé du choix et phrase « pourquoi » affichée une fois choisi, en français. */
export const FILTER_RINSE_TEXT: Readonly<
  Record<FilterRinseWater, { readonly label: string; readonly why: string }>
> = {
  bac: { label: CARE_TEXTS['rinse.bac.label'], why: CARE_TEXTS['rinse.bac.why'] },
  robinet: { label: CARE_TEXTS['rinse.robinet.label'], why: CARE_TEXTS['rinse.robinet.why'] },
};

/** Vrai si `value` est une eau de rinçage connue. */
export function isFilterRinseWater(value: unknown): value is FilterRinseWater {
  return value === 'bac' || value === 'robinet';
}

/**
 * Efficacité du filtre `filter` après un rinçage à l'eau `rinse`. Bac : inchangée. Robinet :
 * réduite de `TAP_RINSE_LOSS`. Une valeur non finie compte comme un filtre absent (0).
 */
export function filterAfterRinse(filter: number, rinse: FilterRinseWater): number {
  const f = Number.isFinite(filter) ? Math.min(1, Math.max(0, filter)) : 0;
  return rinse === 'robinet' ? f * (1 - TAP_RINSE_LOSS) : f;
}

/**
 * Encrassement de l'éponge du filtre de `water`, dans [0, 1] (issue #1162) : 0 si le champ est
 * absent (éponge propre) ou n'est pas un nombre fini.
 */
export function spongeDirt(water: Pick<WaterState, 'spongeDirt'>): number {
  const dirt = water.spongeDirt;
  return dirt !== undefined && Number.isFinite(dirt) ? Math.min(1, Math.max(0, dirt)) : 0;
}

/**
 * Encrassement `dirt` en pour cent entier, dans [0, 100] (issue #1164) ; non fini : 100 (jamais
 * rassurant).
 */
export function spongeDirtPercent(dirt: number): number {
  return Number.isFinite(dirt) ? Math.round(Math.min(1, Math.max(0, dirt)) * 100) : 100;
}

/**
 * Rince l'éponge du filtre de `water` à l'eau `rinse`, **en le modifiant**, et le renvoie.
 * Dans les deux eaux, l'éponge redevient propre : le champ `spongeDirt` disparaît (une éponge
 * propre n'en porte pas, comme un bac neuf). Bac : rien d'autre ne change. Robinet : efficacité
 * réduite (`filterAfterRinse`) ; si elle passe sous `FILTER_MATURE_AT`, le filtre est marqué en
 * maturation pour se repeupler. Filtre absent (efficacité nulle) : rien à tuer.
 */
export function rinseFilterInPlace(
  water: MutableWaterState,
  rinse: FilterRinseWater,
): MutableWaterState {
  // Action ponctuelle de l'utilisateur, jamais dans la boucle de pas (`docs/PIEGES.md`, `delete`
  // sur l'état d'eau) : l'absence du champ garde le texte des sauvegardes existantes.
  delete water.spongeDirt;
  if (rinse !== 'robinet' || !(water.filter > 0)) {
    return water;
  }
  water.filter = filterAfterRinse(water.filter, rinse);
  if (water.filter < FILTER_MATURE_AT) {
    water.cycling = true;
  }
  return water;
}

/** Consigne de l'étape « filtre », décrite (#1164) : efficacité actuelle et choix à faire. */
export function describedFilterStepHint(water: Pick<WaterState, 'filter'>): CareText {
  return careText('filter.hint', { percent: filterMaturityPercent(water) });
}

/** Consigne de l'étape « filtre » en français : efficacité actuelle et choix à faire. */
export function filterStepHint(water: Pick<WaterState, 'filter'>): string {
  return frenchCareText(describedFilterStepHint(water));
}

/**
 * État de l'éponge avant le rinçage, décrit (#1164) : « propre » sous 1 %, sinon son
 * encrassement en pour cent (`spongeDirtPercent`).
 */
export function describedSpongeBefore(water: Pick<WaterState, 'spongeDirt'>): CareText {
  const percent = spongeDirtPercent(spongeDirt(water));
  return percent === 0
    ? careText('filter.sponge.clean')
    : careText('filter.sponge.dirty', { percent });
}

/**
 * État de l'éponge après le rinçage, décrit (#1164) : propre dans les deux eaux
 * (`rinseFilterInPlace`).
 */
export const SPONGE_AFTER_RINSE: CareText = careText('filter.sponge.after');
