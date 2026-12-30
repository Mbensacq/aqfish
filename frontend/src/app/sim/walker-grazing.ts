import { assertSeed, deriveSeed } from '../core/random/prng';
import type { SpeciesId } from './species';
import type { Box3 } from './tank';

/**
 * Broutage sur place des marcheurs du fond (crevette cerise, issue #1365) : au début de chaque
 * créneau de marche (`walkerPhaseAt`, `sim/axolotl.ts`), l'animal s'arrête presque (vitesse
 * minimale) pour grignoter le dépôt là où il se trouve ; le rendu montre ses pattes avant
 * (`sim/shrimp-grazing.ts`). Les autres marcheurs marchent comme avant, au bit près.
 */

/** Phase d'un marcheur lue par le broutage (`WalkerPhase`). */
export interface GrazingPhase {
  readonly mode: string;
  /** Avancement dans le créneau, dans [0, 1[. */
  readonly progress: number;
}

/**
 * Part du début de chaque créneau de marche passée à brouter, dans ]0, 1[, par espèce ; absente :
 * jamais. Crevette cerise : 3,6 s sur 9 (approximation de jeu ; elle passe l'essentiel de son
 * temps à picorer le dépôt des surfaces).
 */
export const GRAZE_PAUSE: Readonly<Partial<Record<SpeciesId, number>>> = Object.freeze({
  cerise: 0.4,
});

/** Vrai si un marcheur de l'espèce `species` broute sur place dans la phase `phase`. */
export function walkerGrazesAt(species: SpeciesId, phase: GrazingPhase): boolean {
  const pause = GRAZE_PAUSE[species];
  return pause !== undefined && phase.mode === 'marche' && phase.progress < pause;
}

/**
 * Broutage **contre la vitre** (issue #1374) : pour une part des pauses de broutage, tirée par
 * créneau (hachage pur de la graine, de l'identifiant et du créneau, sans toucher au flux de
 * l'individu), la crevette proche d'une vitre y va, s'y dresse et grimpe un peu pour gratter le
 * film qui la couvre ; à la fin de la pause, elle redescend et repart. Les autres pauses se font
 * au sol, comme avant. Absente : jamais (autres marcheurs, au bit près).
 */
export const GLASS_GRAZE_SHARE: Readonly<Partial<Record<SpeciesId, number>>> = Object.freeze({
  cerise: 0.6,
});

/** Distance horizontale à la vitre (bornes du centre) en deçà de laquelle elle y va, en mètres. */
export const GLASS_APPROACH = 0.08;
/** Vitesse de l'approche de la vitre, en m/s (trottinement, au plus `maxSpeed`). */
export const GLASS_APPROACH_SPEED = 0.05;
/** Distance à laquelle elle est arrivée contre la vitre, en mètres. */
export const GLASS_CONTACT = 0.004;
/**
 * Hauteur gagnée sur la vitre, au-dessus du sol, en mètres, et vitesse de la montée, en m/s
 * (approximations de jeu) : à mi-pause, elle est en haut, dressée (sa queue, à une longueur du
 * centre, borne son inclinaison au-dessus du sol : `walkerPitchInPlace`).
 */
export const GLASS_CLIMB = 0.08;
export const GLASS_CLIMB_SPEED = 0.06;

/** Sel du tirage des pauses contre la vitre (flux séparé de tous les autres tirages). */
const GLASS_SALT = 0x510e527f;
const UINT32_RANGE = 4294967296;

/**
 * Vrai si la pause de broutage du créneau `slot` de l'individu `id` se fait contre la vitre :
 * fonction pure, vraie pour une part `GLASS_GRAZE_SHARE` des créneaux.
 */
export function grazesOnGlassAt(
  species: SpeciesId,
  seed: number,
  id: number,
  slot: number,
): boolean {
  const share = GLASS_GRAZE_SHARE[species];
  if (share === undefined) {
    return false;
  }
  const individual = deriveSeed((assertSeed(seed) ^ GLASS_SALT) >>> 0, id);
  return deriveSeed(individual, slot >>> 0) / UINT32_RANGE < share;
}

/** Vitre la plus proche d'un point : cap horizontal vers elle et distance, en mètres. */
export interface NearestGlass {
  heading: number;
  distance: number;
}

/**
 * Vitre la plus proche du point (`x`, `z`) parmi les quatre côtés de `hard` (bornes du centre) :
 * cap (0 : +X, π/2 : +Z) et distance, écrits dans `out` (aucune allocation). À égalité, l'ordre
 * −X, +X, −Z, +Z.
 */
export function nearestGlass(x: number, z: number, hard: Box3, out: NearestGlass): NearestGlass {
  out.heading = Math.PI;
  out.distance = x - hard.minX;
  pick(out, hard.maxX - x, 0);
  pick(out, z - hard.minZ, -Math.PI / 2);
  pick(out, hard.maxZ - z, Math.PI / 2);
  out.distance = Math.max(0, out.distance);
  return out;
}

function pick(out: NearestGlass, distance: number, heading: number): void {
  if (distance < out.distance) {
    out.distance = distance;
    out.heading = heading;
  }
}
