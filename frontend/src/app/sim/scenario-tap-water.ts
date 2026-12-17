import { CHLORINE_TRACE, MAX_CHLORINE } from './water-conditioner';
import type { MutableWaterState } from './water';

/**
 * Chlore de l'eau du robinet vu par les scénarios guidés (#1242, ADR 0214) : bac de départ
 * (champs `chlorine` et `untreatedTap`), condition `chlorine-at-most` et ses bornes, sans changer
 * le modèle de `sim/water-conditioner.ts` (ADR 0121). À part de `sim/classroom-scenario.ts`, qui
 * approche de la limite de taille des fichiers.
 */

/**
 * Chlore `chlorine` (mg/L) et eau du robinet non traitée `untreated` du bac de départ, appliqués
 * à `water`. Comme le modèle : sous `CHLORINE_TRACE`, le champ reste absent ; au-delà de
 * `MAX_CHLORINE`, ramené au maximum. Une valeur non finie ne pose rien.
 */
export function applyStartTapWaterInPlace(
  water: MutableWaterState,
  chlorine: number | undefined,
  untreated: boolean | undefined,
): void {
  if (chlorine !== undefined && Number.isFinite(chlorine) && chlorine >= CHLORINE_TRACE) {
    water.chlorine = Math.min(MAX_CHLORINE, chlorine);
  }
  if (untreated === true) {
    water.untreatedTap = true;
  }
}

/** Vrai si le chlore `actual` (mg/L) est au plus `wanted` ; une valeur non finie ne l'est jamais. */
export function chlorineAtMost(actual: number, wanted: number): boolean {
  return Number.isFinite(actual) && Number.isFinite(wanted) && actual <= wanted;
}

/**
 * `null` si `mgPerLiter` est un seuil que `chlorine-at-most` peut viser, la raison sinon : dans
 * [0, `MAX_CHLORINE`[ (au maximum, la condition serait toujours vraie).
 */
export function chlorineThresholdOutOf(mgPerLiter: number): string | null {
  return Number.isFinite(mgPerLiter) && mgPerLiter >= 0 && mgPerLiter < MAX_CHLORINE
    ? null
    : `chlore dans [0, ${MAX_CHLORINE}[ mg/L attendu (reçu : ${mgPerLiter})`;
}
