/**
 * Bornes des valeurs d'un scénario guidé (ADR 0214), sorties de `sim/classroom-scenario.ts` pour
 * sa limite de taille (#1172) : chaque fonction rend `null` si la valeur est dans ses bornes, la
 * raison sinon, en français (`what` : la grandeur). Pur, sans état.
 */

/**
 * Jours de jeu qu'une condition « jours écoulés » peut viser, au plus (#1176) ; ici plutôt que
 * dans `sim/classroom-scenario.ts` pour que les conditions de soin la lisent sans cycle d'import
 * (#1200).
 */
export const MAX_SCENARIO_DAYS = 30;

/** Vrai si `value` est un entier dans [`min`, `max`]. */
function isCountIn(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}

/** `null` si `value` est un réel dans [`min`, `max`], la raison sinon. */
export function outOf(value: number, min: number, max: number, what: string): string | null {
  return Number.isFinite(value) && value >= min && value <= max
    ? null
    : `${what} dans [${min}, ${max}] attendu (reçu : ${value})`;
}

/** `null` si `value` est un entier dans [`min`, `max`], la raison sinon. */
export function countOutOf(value: number, min: number, max: number, what: string): string | null {
  return isCountIn(value, min, max)
    ? null
    : `${what} dans [${min}, ${max}] attendu (reçu : ${value})`;
}

/**
 * `null` si `value` est un seuil « au plus » dans [`min`, `max`[ (au maximum, la condition serait
 * toujours vraie), la raison sinon.
 */
export function atMostOutOf(value: number, min: number, max: number, what: string): string | null {
  return Number.isFinite(value) && value >= min && value < max
    ? null
    : `${what} dans [${min}, ${max}[ attendu (reçu : ${value})`;
}

/**
 * `null` si `value` est un seuil « au moins » dans ]`min`, `max`] (au minimum, la condition serait
 * toujours vraie), la raison sinon (#1190).
 */
export function aboveOutOf(value: number, min: number, max: number, what: string): string | null {
  return Number.isFinite(value) && value > min && value <= max
    ? null
    : `${what} dans ]${min}, ${max}] attendu (reçu : ${value})`;
}

/**
 * `null` si `value` est un seuil dans ]`min`, `max`[, la raison sinon. Pour la maturité du filtre
 * (#1172) : à 0, la condition serait toujours vraie ; à 1, il faudrait un filtre entièrement mûr,
 * des semaines de jeu, hors de portée d'une séance.
 */
export function strictlyInsideOutOf(
  value: number,
  min: number,
  max: number,
  what: string,
): string | null {
  return Number.isFinite(value) && value > min && value < max
    ? null
    : `${what} dans ]${min}, ${max}[ attendu (reçu : ${value})`;
}
