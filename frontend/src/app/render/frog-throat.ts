import { deriveSeed } from '../core/random/prng';
import type { Fish } from '../sim/swimmer';

/**
 * Gorge de la grenouille qui bat au repos (issue #1379) : rendu seul, sans état de simulation.
 * La gorge se gonfle et se dégonfle environ une fois par seconde simulée ; dans les
 * `THROAT_AFTER_HOP` secondes qui suivent un saut, le battement s'accélère (jusqu'à
 * `1 + THROAT_BOOST` fois juste après l'atterrissage), puis revient en douceur au rythme de repos.
 *
 * La phase intègre ce rythme : elle reste continue quand le battement ralentit, la gorge ne
 * saute pas d'un état à l'autre. Valeurs de jeu (approximations, pas des mesures).
 */

/** Battements par seconde simulée au repos. */
export const THROAT_RATE = 1;
/** Accélération juste après un saut : rythme multiplié par `1 + THROAT_BOOST`. */
export const THROAT_BOOST = 0.8;
/** Durée de l'accélération après un saut, en secondes simulées. */
export const THROAT_AFTER_HOP = 5;
/**
 * Profondeur sous la surface au-delà de laquelle la grenouille est en plongée, en mètres : à la
 * nage, elle flotte à 8 mm sous la surface (`floatDepth`), tête hors de l'eau, et respire.
 */
export const THROAT_DIVE_DEPTH = 0.015;

/** Sel du décalage de phase propre à chaque individu (les grenouilles ne battent pas en chœur). */
const THROAT_SALT = 0x6a09e667;
const UINT32_RANGE = 4294967296;
const TWO_PI = Math.PI * 2;

/**
 * Rythme du battement, en battements par seconde, `sinceHop` secondes après la fin du dernier
 * saut (`Infinity` : aucun saut récent).
 */
export function throatRate(sinceHop: number): number {
  const s = sinceHop >= 0 ? sinceHop : Infinity;
  return THROAT_RATE * (1 + THROAT_BOOST * Math.max(0, 1 - s / THROAT_AFTER_HOP));
}

/** Avance supplémentaire due à l'accélération, en secondes de repos (intégrale de `throatRate`). */
function hopLead(sinceHop: number): number {
  const s = sinceHop >= 0 ? Math.min(sinceHop, THROAT_AFTER_HOP) : THROAT_AFTER_HOP;
  return THROAT_BOOST * (s - (s * s) / (2 * THROAT_AFTER_HOP));
}

/**
 * Gonflement de la gorge, dans [0, 1] (0 : à plat, 1 : gonflée), au temps simulé `time`,
 * `sinceHop` secondes après le dernier saut, pour l'individu `id` du monde de graine `seed`.
 */
export function throatSwell(time: number, sinceHop: number, seed: number, id: number): number {
  const offset = deriveSeed((seed ^ THROAT_SALT) >>> 0, id) / UINT32_RANGE;
  const cycles = THROAT_RATE * (time + hopLead(sinceHop)) + offset;
  return 0.5 - 0.5 * Math.cos(TWO_PI * cycles);
}

/**
 * Vrai si la gorge de `fish` bat : grenouille vivante (les corps, `World.dead`, ne passent pas
 * ici), ni en plein saut ni en plongée (centre à plus de `THROAT_DIVE_DEPTH` sous la surface
 * `surfaceY`).
 */
export function throatBeats(fish: Fish, surfaceY: number): boolean {
  return (
    fish.species === 'grenouille' && fish.ascent <= 0 && fish.y >= surfaceY - THROAT_DIVE_DEPTH
  );
}
