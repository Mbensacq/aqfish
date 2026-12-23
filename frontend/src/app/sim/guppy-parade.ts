import type { Vec3 } from './flocking';
import { isFemale, isFry } from './fry';
import type { Fish, SwimBounds } from './swimmer';

/**
 * Parade du guppy mâle (issue #1327) : de temps en temps, un mâle adulte rejoint la femelle
 * adulte la plus proche, se place à son flanc et frémit, caudale déployée. Le calendrier des
 * épisodes est celui des autres comportements (`sim/behaviors.ts`, sans état ni tirage au
 * générateur du poisson) ; ce module ne fait que la géométrie : qui parade, devant qui, et où.
 *
 * La parade n'a aucun effet sur la reproduction (mise bas au calendrier de `sim/fry.ts`), la
 * faim ni la santé : elle ne donne qu'un point visé, comme la défense d'un territoire.
 *
 * Valeurs de jeu (approximations, pas des mesures) : rayon de recherche et écart au flanc
 * choisis pour que le geste se lise de face.
 */

/** Distance au-delà de laquelle un mâle ne voit pas de femelle à qui parader, en mètres. */
export const PARADE_RADIUS = 0.3;
/** Écart entre le mâle et le flanc de la femelle, en longueurs de corps de l'espèce. */
export const PARADE_SIDE_LENGTHS = 1.2;

/** Vrai si `fish` est un guppy mâle adulte : seul à parader (les alevins ne paradent pas). */
export function isParadingMale(fish: Fish, seed: number): boolean {
  return fish.species === 'guppy' && !isFry(fish) && !isFemale(fish, seed);
}

/**
 * Femelle adulte de guppy la plus proche de `male`, strictement à moins de `PARADE_RADIUS` ;
 * la première rencontrée à égalité ; `null` s'il n'y en a aucune.
 */
export function paradePartner(male: Fish, fishes: readonly Fish[], seed: number): Fish | null {
  let partner: Fish | null = null;
  let best = PARADE_RADIUS * PARADE_RADIUS;
  for (const other of fishes) {
    if (other.species !== 'guppy' || other === male || isFry(other) || !isFemale(other, seed)) {
      continue;
    }
    const dx = other.x - male.x;
    const dy = other.y - male.y;
    const dz = other.z - male.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < best) {
      best = d2;
      partner = other;
    }
  }
  return partner;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Point du flanc de `partner` où se place le mâle, écrit dans `out` : à
 * `PARADE_SIDE_LENGTHS` longueurs de corps de la femelle, perpendiculairement à son cap, du côté
 * où le mâle se trouve déjà (il ne la traverse pas), à sa hauteur ; borné au volume dur.
 */
export function paradeSpot(
  male: Fish,
  partner: Fish,
  bodyLength: number,
  bounds: SwimBounds,
  out: Vec3,
): Vec3 {
  // Cap mesuré de +X vers +Z (`sim/swimmer.ts`) : la normale horizontale est (-sin, cos).
  const nx = -Math.sin(partner.yaw);
  const nz = Math.cos(partner.yaw);
  const side = (male.x - partner.x) * nx + (male.z - partner.z) * nz >= 0 ? 1 : -1;
  const gap = side * PARADE_SIDE_LENGTHS * bodyLength;
  const { hard } = bounds;
  out.x = clamp(partner.x + nx * gap, hard.minX, hard.maxX);
  out.y = clamp(partner.y, hard.minY, hard.maxY);
  out.z = clamp(partner.z + nz * gap, hard.minZ, hard.maxZ);
  return out;
}
