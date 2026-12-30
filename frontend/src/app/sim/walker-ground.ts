import type { BubbleSource } from './bubbles';
import { diffuserRelief } from './diffuser';
import type { Box3 } from './tank';
import { terrainHeightAt, type TerrainSettings } from './terrain';

/*
 * Sol des animaux qui marchent sur le fond ou sur la berge, sorti de `sim/axolotl.ts` (#62), qui
 * le réexporte.
 */

/** Sol et eau de l'environnement, lus par le déplacement sur le fond. */
export interface WalkerGround {
  /** Volume d'eau de l'environnement (surface : `maxY`). */
  readonly water: Box3;
  /** Sol à berge (`Environment.terrain`), ou `null` : fond plat à `water.minY`. */
  readonly terrain: TerrainSettings | null;
  /** Diffuseur d'air posé sur un fond plat, enjambé (#62) ; absent ou `null` : aucun. */
  readonly diffuser?: BubbleSource | null;
}

/**
 * Hauteur du sol en (x, z) : carte de hauteurs de l'environnement, ou fond plat, relevé sur le
 * diffuseur (`diffuserRelief`, #62).
 */
export function groundHeight(x: number, z: number, ground: WalkerGround): number {
  if (ground.terrain !== null) {
    return terrainHeightAt(x, z, ground.terrain, ground.water);
  }
  const relief = ground.diffuser ? diffuserRelief(x, z, ground.diffuser) : 0;
  return ground.water.minY + relief;
}
