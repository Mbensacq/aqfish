/**
 * Granulé tombé sur le décor (#1344) : posé sur le dessus d'un rocher ou d'un bois, 2 à 10 cm
 * au-dessus du sable, il était **dans** la forme de collision de l'élément (plus large que ses
 * voxels). Les poissons ne le voyaient pas (`hasLineOfSight`) et ne pouvaient pas l'approcher à
 * moins de `EAT_DISTANCE` : il pourrissait sans être mangé. Il glisse donc, dès le dépôt,
 * jusqu'au sable libre le plus proche, hors de cette forme, comme le point d'arrivée du
 * distributeur (`sim/feeder-landing.ts`). Le sable au pied d'un rocher, sous la forme de
 * collision qui déborde des voxels, est aussi hors d'atteinte : un granulé n'y reste pas. Pur et
 * déterministe : aucun hasard, seulement le décor, le sol et l'eau. **Approximation de jeu** :
 * le granulé ne roule pas, il est déplacé au dépôt, de quelques centimètres.
 */

/**
 * Hauteur au-dessus du sol nu au-delà de laquelle un granulé est « posé sur le décor », en
 * mètres. Un rocher bas ou le bord d'un bois sous ce seuil laisse le granulé à portée des
 * poissons du fond. **Approximation de jeu.**
 */
export const DECOR_REST_TOLERANCE = 0.01;

/**
 * Distance minimale entre un granulé et la forme de collision des rochers et des bois, en
 * mètres, pour que les poissons le voient et l'atteignent. Mesures au bac de « Chacun son
 * régime » (six otocinclus carencés, trois jours au pas fin) : les pastilles des quatre points
 * de #1344, posées sur le rocher ou contre lui (-1,5 à +0,4 cm), ne nourrissaient aucun
 * otocinclus ; glissées à 3 cm, 2, 6, 6 et 5 sur six ; à 4 cm, 3, 6, 6 et 6. Les pastilles
 * mangées au pied du décor (#1315) en étaient à 3,7 cm et plus. **Approximation de jeu.**
 */
export const DECOR_FOOD_CLEARANCE = 0.04;

/**
 * Hauteurs au-dessus du granulé posé où `DECOR_FOOD_CLEARANCE` est vérifiée, en mètres : le
 * poisson vise le granulé ramené à son plancher de nage, quelques centimètres plus haut.
 */
export const DECOR_CLEARANCE_HEIGHTS: readonly number[] = [0, 0.02, 0.04];

/** Pas entre deux cercles de recherche du sable libre, en mètres. */
export const PELLET_SLIDE_STEP = 0.01;

/** Nombre de cercles de recherche : le granulé glisse de 20 cm au plus. */
export const PELLET_SLIDE_RINGS = 20;

/** Points testés sur chaque cercle, répartis régulièrement à partir de l'axe +X. */
export const PELLET_SLIDE_ANGLES = 16;

/** Surface où se pose un granulé : altitudes de pose, forme de collision du décor, eau. */
export interface RestSurface {
  /** Altitude de pose à la verticale de (x, z), décor compris (`restHeightAt`). */
  readonly restAt: (x: number, z: number) => number;
  /** Altitude de pose sur le sol nu (sable ou berge), sans décor. */
  readonly bareAt: (x: number, z: number) => number;
  /** Distance signée de (x, y, z) à la forme de collision des rochers et des bois. */
  readonly clearAt: (x: number, y: number, z: number) => number;
  /** Vrai si le granulé peut se poser en (x, z) : dans l'eau, à un rayon des vitres. */
  readonly accepts: (x: number, z: number) => boolean;
}

/**
 * Vrai si un granulé posé en (x, z) est hors d'atteinte à cause du décor : il dépasse le sol nu
 * de plus de `DECOR_REST_TOLERANCE` (posé sur un rocher ou un bois), ou il est à moins de
 * `DECOR_FOOD_CLEARANCE` de leur forme de collision à l'une des `DECOR_CLEARANCE_HEIGHTS`.
 */
export function isBlockedByDecor(surface: RestSurface, x: number, z: number): boolean {
  const restY = surface.restAt(x, z);
  if (restY - surface.bareAt(x, z) > DECOR_REST_TOLERANCE) {
    return true;
  }
  return DECOR_CLEARANCE_HEIGHTS.some(
    (height) => surface.clearAt(x, restY + height, z) < DECOR_FOOD_CLEARANCE,
  );
}

/**
 * Point de sable libre le plus proche de (x, z) : sur des cercles de rayon croissant
 * (`PELLET_SLIDE_STEP`, jusqu'à `PELLET_SLIDE_RINGS` pas), le premier point accepté par
 * `surface` (dans l'eau) que le décor ne bloque pas (`isBlockedByDecor`), dans l'ordre des angles. Renvoie
 * (x, z) s'il est déjà libre, et `null` si rien n'est libre à portée (fond couvert de décor :
 * le granulé reste où il est tombé).
 */
export function slideOffDecor(
  surface: RestSurface,
  x: number,
  z: number,
): { readonly x: number; readonly z: number } | null {
  if (!isBlockedByDecor(surface, x, z)) {
    return { x, z };
  }
  for (let ring = 1; ring <= PELLET_SLIDE_RINGS; ring++) {
    const point = freePointOnRing(surface, x, z, ring * PELLET_SLIDE_STEP);
    if (point !== null) {
      return point;
    }
  }
  return null;
}

/** Premier point libre du cercle de rayon `radius` autour de (x, z), ou `null`. */
function freePointOnRing(
  surface: RestSurface,
  x: number,
  z: number,
  radius: number,
): { readonly x: number; readonly z: number } | null {
  for (let j = 0; j < PELLET_SLIDE_ANGLES; j++) {
    const angle = (2 * Math.PI * j) / PELLET_SLIDE_ANGLES;
    const px = x + radius * Math.cos(angle);
    const pz = z + radius * Math.sin(angle);
    if (surface.accepts(px, pz) && !isBlockedByDecor(surface, px, pz)) {
      return { x: px, z: pz };
    }
  }
  return null;
}
