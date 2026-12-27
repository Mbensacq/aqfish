import { environmentById, type Environment } from '../sim/environment';
import type { TankDimensions } from '../sim/tank';
import { OUTLINE_COLOR } from './decor-layer';
import { PALETTE } from './palette';

/**
 * Contour des plantes d'un grand bac (issue #185) : la caméra recule pour cadrer un bac agrandi,
 * un voxel de plante passe sous le pixel de scène, et le contour d'un pixel, sombre, recouvre
 * presque toutes les feuilles : la plante se lit noire. Le contour y prend un vert de la palette.
 */

/** Contour des plantes d'un grand bac : le vert de l'ombre des tiges. */
export const LARGE_TANK_PLANT_OUTLINE_COLOR = PALETTE.vegetationSombre;

/**
 * Agrandissement du bac (diagonale, par rapport aux dimensions de l'environnement) au-delà
 * duquel le contour des plantes devient vert.
 */
export const LARGE_TANK_RATIO = 1.25;

/**
 * Couleur du contour des plantes du bac `environment` (dimensions réglées comprises). Elle dépend
 * des dimensions et non du zoom : elle ne change pas pendant que l'on tourne autour du bac.
 */
export function plantOutlineColor(environment: Pick<Environment, 'id' | 'dimensions'>): string {
  const usual = diagonal(environmentById(environment.id).dimensions);
  return diagonal(environment.dimensions) > LARGE_TANK_RATIO * usual
    ? LARGE_TANK_PLANT_OUTLINE_COLOR
    : OUTLINE_COLOR;
}

function diagonal({ width, height, depth }: TankDimensions): number {
  return Math.hypot(width, height, depth);
}
