import { deriveSeed } from '../core/random/prng';
import {
  createRainBuffer,
  fillRain,
  MAX_RAIN_DROPS,
  RAIN_DROP_PERIOD,
  type RainBuffer,
} from '../sim/rain';
import type { Box3 } from '../sim/tank';
import type { Vec3 } from './camera-presets';
import { POND_GROUND_MARGIN } from './pond-ground';
import { STONE_BORDER_THICKNESS } from './stone-border';

/**
 * Pluie vue de biais (issue #128) : rideau de gouttes sur tout le terrain, et opacité d'une
 * goutte selon ce qu'il y a derrière elle à l'écran. Purement visuel : `sim/rain.ts` ne connaît
 * que les gouttes de l'eau, qui font les ronds.
 */

/** Flux de hasard du rideau de pluie, dérivé de la graine du monde. */
export const RAIN_CURTAIN_STREAM = 0x4a1f;
/**
 * Averses superposées du rideau, chacune à la cadence de `RAIN_DROP_RATE` sur tout le terrain.
 * De trois-quarts, les gouttes hautes ont le fond derrière elles et sont effacées : il en faut
 * 6 pour garder en général plus de 12 gouttes lisibles.
 */
export const RAIN_CURTAIN_SHOWERS = 6;
/** Nombre maximal de gouttes du rideau à un instant. */
export const MAX_CURTAIN_DROPS = RAIN_CURTAIN_SHOWERS * MAX_RAIN_DROPS;
/** Largeur du fondu au bord du terrain, mesurée au sol, en mètres. */
export const RAIN_EDGE_FADE = 0.05;

/** Boîte du terrain autour de l'eau `water` : margelle et herbe, à la hauteur de la surface. */
export function rainGround(water: Box3): Box3 {
  const margin = STONE_BORDER_THICKNESS + POND_GROUND_MARGIN;
  return {
    ...water,
    minX: water.minX - margin,
    maxX: water.maxX + margin,
    minZ: water.minZ - margin,
    maxZ: water.maxZ + margin,
  };
}

/**
 * Opacité d'un point de goutte vu de `camera`, dans [0, 1]. Le rayon qui passe par le point est
 * prolongé jusqu'au plan du terrain `ground` (`ground.maxY`) : 0 s'il tombe au bord ou dehors
 * (la goutte se détacherait sur le fond), 1 à `RAIN_EDGE_FADE` du bord et plus loin, linéaire
 * entre les deux. Un point plus haut que la caméra n'a pas de terrain derrière lui : 0.
 */
export function rainGroundAlpha(
  x: number,
  y: number,
  z: number,
  camera: Vec3,
  ground: Box3,
): number {
  const drop = camera[1] - y;
  if (!(drop > 0)) {
    return 0;
  }
  // Point déjà sous le plan du terrain : il est son propre appui.
  const reach = Math.max(1, (camera[1] - ground.maxY) / drop);
  const hitX = camera[0] + (x - camera[0]) * reach;
  const hitZ = camera[2] + (z - camera[2]) * reach;
  const inside = Math.min(
    hitX - ground.minX,
    ground.maxX - hitX,
    hitZ - ground.minZ,
    ground.maxZ - hitZ,
  );
  return inside > 0 ? Math.min(1, inside / RAIN_EDGE_FADE) : 0;
}

const showerBuffer: RainBuffer = createRainBuffer(MAX_RAIN_DROPS, 0);

/**
 * Écrit dans `out` le bas (x, y, z) de chaque goutte du rideau au temps simulé `time` et renvoie
 * leur nombre (au plus `MAX_CURTAIN_DROPS`). Averses de `fillRain` sur `ground`, de flux séparés ;
 * sans état ni allocation, comme la pluie de la simulation. Ces gouttes ne font pas de rond.
 */
export function fillRainCurtain(
  seed: number,
  time: number,
  ground: Box3,
  out: Float64Array,
): number {
  const curtainSeed = deriveSeed(seed, RAIN_CURTAIN_STREAM);
  let count = 0;
  for (let shower = 0; shower < RAIN_CURTAIN_SHOWERS; shower++) {
    // Décalage d'une fraction de période : les averses ne tombent pas en rangs.
    const shift = ((shower + 1) / (RAIN_CURTAIN_SHOWERS + 1)) * RAIN_DROP_PERIOD;
    fillRain(deriveSeed(curtainSeed, shower), time + shift, ground, showerBuffer);
    for (let i = 0; i < 3 * showerBuffer.dropCount; i++) {
      out[3 * count + i] = showerBuffer.drops[i];
    }
    count += showerBuffer.dropCount;
  }
  return count;
}
