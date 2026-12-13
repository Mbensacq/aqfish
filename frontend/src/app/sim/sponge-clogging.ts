import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { spongeDirt } from './filter-rinse';
import type { MutableWaterState, WaterState } from './water';

/**
 * Encrassement de l'éponge du filtre (issue #1163, lot 2 de l'épopée v1.52, après l'état
 * `WaterState.spongeDirt` du lot 1, #1162). Fonctions pures, sans hasard ni horloge, sans
 * allocation.
 *
 * - **Croissance** : les déchets des animaux (charge du bac par litre, `waterLoad`) et la
 *   nourriture (mangée ou pourrie) colmatent l'éponge. La part encore propre décroît en
 *   exponentielle (`1 − e^(−taux × durée)`) : l'encrassement reste dans [0, 1] quel que soit le
 *   pas, même à gros pas, et n'atteint jamais tout à fait 1.
 * - **Effet** : une éponge colmatée laisse passer moins d'eau vers ses bactéries ; l'efficacité
 *   effective du filtre (`effectiveFilter`) baisse en ligne droite avec l'encrassement, jusqu'au
 *   plancher `CLOGGED_FILTER_FLOOR` (éponge bouchée : l'eau contourne le média, mais le reste du
 *   filtre et les surfaces du bac convertissent encore). À encrassement 0, le facteur vaut
 *   exactement 1 : le cycle de l'azote est celui d'avant #1163.
 * - **Remise à zéro** : seul le rinçage (`rinseFilterInPlace`, `sim/filter-rinse.ts`).
 *
 * Toutes les constantes sont des **hypothèses de jeu** : aucune source ne chiffre la vitesse de
 * colmatage d'une éponge. Elles sont choisies pour retrouver le conseil courant de rincer
 * l'éponge toutes les deux à quatre semaines (`MAINTENANCE_PERIOD_DAYS.filter` : 30 jours) :
 * le bac tropical de départ, nourri une fois par jour, atteint environ la moitié de
 * l'encrassement en un mois de jeu (`docs/ECOSYSTEME.md` § 4, S12).
 */

/**
 * Taux d'encrassement de fond, par jour de jeu, sans animal ni nourriture (poussière, biofilm,
 * débris de plantes). Hypothèse de jeu.
 */
export const SPONGE_DIRT_BASE_PER_DAY = 0.004;

/**
 * Taux d'encrassement par unité de charge par litre (`waterLoad / litres`), par jour de jeu.
 * Hypothèse de jeu : le bac tropical de départ (charge ≈ 0,07 par litre) y gagne environ
 * 0,008 par jour.
 */
export const SPONGE_DIRT_PER_LOAD_LITER_DAY = 0.12;

/**
 * Encrassement apporté par la nourriture, par mg de nourriture et par litre (exposant de
 * l'exponentielle). Une nourriture qui pourrit compte double (`DECAYED_FOOD_DIRT_FACTOR`).
 * Hypothèse de jeu.
 */
export const SPONGE_DIRT_PER_FOOD_MG_LITER = 0.0006;

/** Facteur de la nourriture non mangée, qui se défait en particules dans l'éponge. Hypothèse. */
export const DECAYED_FOOD_DIRT_FACTOR = 2;

/**
 * Part de l'efficacité du filtre gardée par une éponge entièrement bouchée (encrassement 1).
 * Hypothèse de jeu : l'eau contourne le média, mais il reste des bactéries ailleurs.
 */
export const CLOGGED_FILTER_FLOOR = 0.25;

/**
 * Encrassement à partir duquel le joueur est prévenu (issue #1164) : alerte « Filtre encrassé »
 * du tableau de bord, ligne du calendrier d'entretien et état de l'éponge dans la séance.
 * Hypothèse de jeu : à la moitié, le filtre a perdu plus d'un tiers de son efficacité
 * (`cloggingFactor(0.5)` ≈ 0,63) et le bac tropical de départ, nourri une fois par jour, y arrive
 * vers l'échéance du calendrier (`MAINTENANCE_PERIOD_DAYS.filter`, 30 jours).
 */
export const SPONGE_CLOGGED_ALERT = 0.5;

/**
 * Vrai si l'éponge encrassée de `dirt` mérite d'être rincée : `dirt` ≥ `SPONGE_CLOGGED_ALERT`.
 * Une valeur non finie n'est jamais rassurante : elle compte comme encrassée.
 */
export function isSpongeClogged(dirt: number): boolean {
  return !Number.isFinite(dirt) || dirt >= SPONGE_CLOGGED_ALERT;
}

/**
 * Facteur d'efficacité d'une éponge encrassée de `dirt` (borné dans [0, 1], non fini : 0),
 * dans [`CLOGGED_FILTER_FLOOR`, 1] : 1 à encrassement nul, le plancher à encrassement 1.
 */
export function cloggingFactor(dirt: number): number {
  const d = Number.isFinite(dirt) ? Math.min(1, Math.max(0, dirt)) : 0;
  return 1 - (1 - CLOGGED_FILTER_FLOOR) * d;
}

/**
 * Efficacité effective du filtre de `water` : `filter` (borné dans [0, 1]) multiplié par le
 * facteur de son encrassement (`cloggingFactor`). Éponge propre : `filter` inchangé.
 */
export function effectiveFilter(water: Pick<WaterState, 'filter' | 'spongeDirt'>): number {
  const filter = Number.isFinite(water.filter) ? Math.min(1, Math.max(0, water.filter)) : 0;
  return filter * cloggingFactor(spongeDirt(water));
}

/** Encrassement après une exposition `exponent` (≥ 0) : la part propre est multipliée par e^(−exposant). */
function dirtAfter(dirt: number, exponent: number): number {
  return 1 - (1 - dirt) * Math.exp(-exponent);
}

/**
 * Encrasse l'éponge de `water` pendant `dt` secondes, charge `load` dans `liters` litres,
 * **en le modifiant**. Sans filtre (efficacité nulle), il n'y a pas d'éponge : rien ne change.
 * `dt`, `load` et `liters` sont validés par les appelants (pas du monde, avance à gros pas).
 */
export function stepSpongeDirtInPlace(
  water: MutableWaterState,
  dt: number,
  load: number,
  liters: number,
): void {
  if (!(water.filter > 0)) {
    return;
  }
  const perDay = SPONGE_DIRT_BASE_PER_DAY + (SPONGE_DIRT_PER_LOAD_LITER_DAY * load) / liters;
  water.spongeDirt = dirtAfter(spongeDirt(water), (perDay * dt) / DEFAULT_DAY_LENGTH_SECONDS);
}

/**
 * Encrasse l'éponge de `water` par `foodMg` mg de nourriture dans `liters` litres, **en le
 * modifiant** (nourriture non mangée : l'appelant multiplie par `DECAYED_FOOD_DIRT_FACTOR`).
 * Sans filtre, quantité nulle ou invalide : rien ne change.
 */
export function addFoodDirtInPlace(water: MutableWaterState, foodMg: number, liters: number): void {
  if (!(water.filter > 0) || !(foodMg > 0) || !(liters > 0)) {
    return;
  }
  water.spongeDirt = dirtAfter(
    spongeDirt(water),
    (SPONGE_DIRT_PER_FOOD_MG_LITER * foodMg) / liters,
  );
}
