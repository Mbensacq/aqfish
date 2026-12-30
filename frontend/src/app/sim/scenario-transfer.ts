import { isSpeciesId } from './population';
import { aboveOutOf } from './scenario-bounds';
import type { SpeciesId } from './species';
import type { WaterState } from './water';
import type { Entity } from './world-types';

/**
 * Acclimatation avant un transfert, vue par les scénarios guidés (#1277, ADR 0214) : condition
 * `transfer-acclimated`, vraie quand un animal de l'espèce `species` est encore dans le bac
 * affiché (le bac de départ) et que l'eau de ce bac est rapprochée de celle d'un bac de transfert
 * de la pièce (un bac posé, installé par « Isoler en quarantaine ») : écart de température d'au
 * plus `temperature` °C et écart de pH d'au plus `ph`, sur le même bac.
 *
 * La simulation ne modélise pas le choc d'un transfert : `transferFish` (`sim/tank-transfer.ts`)
 * ne refuse que l'eau hors de la plage tolérée de l'espèce. Le scénario s'en tient donc à ce qui
 * existe : rapprocher l'eau du départ de celle d'arrivée **avant** de transférer, l'animal encore
 * au départ. Un transfert fait trop tôt sort l'animal du bac de départ : la condition reste
 * fausse tant qu'il n'y est pas ramené. Les bacs posés sont figés (ADR 0061, lot 2) : l'eau du
 * bac de transfert ne bouge pas ; on règle celle du bac affiché (chauffage, régulateur de pH).
 *
 * Aucun champ n'est ajouté au monde ni à la sauvegarde : l'eau des bacs de transfert est lue sur
 * la vue de la liste des bacs (`QuarantineEntry.water`), comme la quarantaine (#1177).
 * Fonctions pures et déterministes.
 */

/** Eau d'un bac, réduite à ce que l'acclimatation compare. */
export interface TransferWater {
  /** Température, en °C. */
  readonly temperature: number;
  readonly ph: number;
}

/** Écart entre l'eau du bac affiché et celle d'un bac de transfert, en valeurs absolues. */
export interface TransferGap {
  /** Écart de température, en °C. */
  readonly temperature: number;
  readonly ph: number;
}

/** Relevé lu par `transfer-acclimated`. */
export interface TransferFacts {
  /** Espèces présentes dans le bac affiché, sans doublon, dans l'ordre des animaux. */
  readonly speciesHere: readonly SpeciesId[];
  /** Écart avec chaque bac de transfert de la pièce, dans l'ordre de la liste ; vide sans bac. */
  readonly transferGaps: readonly TransferGap[];
}

/** Condition `transfer-acclimated`. */
export interface TransferCondition {
  readonly kind: 'transfer-acclimated';
  /** Espèce de l'animal à transférer, encore dans le bac de départ. */
  readonly species: SpeciesId;
  /** Écart de température accepté, en °C, dans ]0, `MAX_TRANSFER_TEMPERATURE_GAP`]. */
  readonly temperature: number;
  /** Écart de pH accepté, dans ]0, `MAX_TRANSFER_PH_GAP`]. */
  readonly ph: number;
}

/**
 * Plus grand écart de température accepté, en °C : au-delà, l'écart n'apprendrait plus rien
 * (la plage tolérée d'une espèce tient en une dizaine de degrés).
 */
export const MAX_TRANSFER_TEMPERATURE_GAP = 10;

/** Plus grand écart de pH accepté : au-delà, l'écart n'apprendrait plus rien. */
export const MAX_TRANSFER_PH_GAP = 2;

/**
 * Tolérance des comparaisons : un pH réglé par doses de 0,1 (7,4 − 0,1 − 0,1) tombe à
 * 7,200000000000001 en virgule flottante ; l'écart affiché de 0,2 doit compter comme 0,2.
 */
const EPSILON = 1e-9;

/** Eau `water` réduite à ce que l'acclimatation compare. */
export function transferWater(water: Pick<WaterState, 'temperature' | 'ph'>): TransferWater {
  return { temperature: water.temperature, ph: water.ph };
}

/**
 * Relevé de l'acclimatation : espèces des animaux `entities` du bac affiché d'eau `here`, et écart
 * avec l'eau de chaque bac de transfert `transfers` (aucun par défaut).
 */
export function transferFacts(
  entities: readonly Pick<Entity, 'species'>[],
  here: TransferWater,
  transfers: readonly TransferWater[] = [],
): TransferFacts {
  return {
    speciesHere: [...new Set(entities.map((entity) => entity.species))],
    transferGaps: transfers.map((water) => ({
      temperature: Math.abs(here.temperature - water.temperature),
      ph: Math.abs(here.ph - water.ph),
    })),
  };
}

/**
 * Vrai si un animal de l'espèce `species` est encore dans le bac affiché et qu'un bac de
 * transfert au moins a une eau à moins de `temperature` °C et de `ph` de la sienne. Un écart non
 * fini ne la rend jamais vraie.
 */
export function transferAcclimated(
  condition: Pick<TransferCondition, 'species' | 'temperature' | 'ph'>,
  facts: TransferFacts,
): boolean {
  return (
    facts.speciesHere.includes(condition.species) &&
    facts.transferGaps.some(
      (gap) =>
        gap.temperature <= condition.temperature + EPSILON && gap.ph <= condition.ph + EPSILON,
    )
  );
}

/**
 * Raison pour laquelle `transfer-acclimated` ne peut jamais devenir vraie, `null` si elle le peut :
 * espèce du catalogue, écart de température dans ]0, `MAX_TRANSFER_TEMPERATURE_GAP`] et écart de
 * pH dans ]0, `MAX_TRANSFER_PH_GAP`] (à 0, il faudrait deux eaux exactement égales).
 */
export function transferUnreachable(
  condition: Pick<TransferCondition, 'species' | 'temperature' | 'ph'>,
): string | null {
  if (!isSpeciesId(condition.species)) {
    return `espèce inconnue (${String(condition.species)})`;
  }
  return (
    aboveOutOf(condition.temperature, 0, MAX_TRANSFER_TEMPERATURE_GAP, 'écart de température') ??
    aboveOutOf(condition.ph, 0, MAX_TRANSFER_PH_GAP, 'écart de pH')
  );
}
