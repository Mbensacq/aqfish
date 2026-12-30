import { environmentWater } from '../sim/environment';
import { RAIN_START_HEIGHT } from '../sim/rain';
import type { Vec3 } from './camera-presets';
import { POND_GROUND_MARGIN } from './pond-ground';
import {
  fillRainCurtain,
  MAX_CURTAIN_DROPS,
  RAIN_EDGE_FADE,
  rainGround,
  rainGroundAlpha,
} from './rain-ground';
import { STONE_BORDER_THICKNESS } from './stone-border';

const WATER = environmentWater('bassin');
const GROUND = rainGround(WATER);
const Y = GROUND.maxY;
/** Caméra à 1 m au-dessus de la surface, vers +Z. */
const CAMERA: Vec3 = [0, Y + 1, 2];

describe('rainGround (#128)', () => {
  it('couvre l’eau, la margelle et l’herbe, à la hauteur de la surface', () => {
    expect(GROUND.maxX).toBeCloseTo(WATER.maxX + STONE_BORDER_THICKNESS + POND_GROUND_MARGIN, 12);
    expect(GROUND.minZ).toBeCloseTo(WATER.minZ - STONE_BORDER_THICKNESS - POND_GROUND_MARGIN, 12);
    expect(GROUND.maxY).toBe(WATER.maxY);
  });
});

describe('rainGroundAlpha (#128)', () => {
  const atSurface = (z: number): number => rainGroundAlpha(0, Y, z, CAMERA, GROUND);

  it('fondu au bord : nul au bord et dehors, moitié au milieu, plein à la fin du fondu', () => {
    expect(atSurface(GROUND.minZ)).toBe(0);
    expect(atSurface(GROUND.minZ - 1)).toBe(0);
    expect(atSurface(GROUND.minZ + RAIN_EDGE_FADE / 2)).toBeCloseTo(0.5, 9);
    expect(atSurface(GROUND.minZ + RAIN_EDGE_FADE + 1e-9)).toBe(1);
    expect(atSurface(0)).toBe(1);
  });

  it('même goutte : pleine en bas de sa chute, effacée quand le fond est derrière elle', () => {
    // À mi-hauteur de la caméra, le rayon touche le sol deux fois plus loin : z = 2 − 2 × 2.
    expect(rainGroundAlpha(0, Y + 0.1, 0, CAMERA, GROUND)).toBe(1);
    expect(rainGroundAlpha(0, Y + 0.5, 0, CAMERA, GROUND)).toBe(0);
  });

  it('à la hauteur de la caméra ou plus haut : 0 ; sous la surface : son propre appui', () => {
    expect(rainGroundAlpha(0, CAMERA[1], 0, CAMERA, GROUND)).toBe(0);
    expect(rainGroundAlpha(0, CAMERA[1] + 1, 0, CAMERA, GROUND)).toBe(0);
    expect(rainGroundAlpha(0, Y - 0.1, 0, CAMERA, GROUND)).toBe(1);
    expect(rainGroundAlpha(0, Number.NaN, 0, CAMERA, GROUND)).toBe(0);
  });
});

describe('fillRainCurtain (#128)', () => {
  it('déterministe, bornée, sur le terrain, à toute graine et tout instant', () => {
    const drops = new Float64Array(3 * MAX_CURTAIN_DROPS);
    const again = new Float64Array(3 * MAX_CURTAIN_DROPS);
    for (const seed of [0, 42, 0xffffffff]) {
      for (const time of [0, 0.01, 30, 12345.678]) {
        const count = fillRainCurtain(seed, time, GROUND, drops);
        expect(count).toBeGreaterThan(0);
        expect(count).toBeLessThanOrEqual(MAX_CURTAIN_DROPS);
        for (let i = 0; i < count; i++) {
          const [x, y, z] = drops.subarray(3 * i, 3 * i + 3);
          expect(x > GROUND.minX && x < GROUND.maxX).toBe(true);
          expect(z > GROUND.minZ && z < GROUND.maxZ).toBe(true);
          expect(y >= Y && y <= Y + RAIN_START_HEIGHT).toBe(true);
        }
        expect(fillRainCurtain(seed, time, GROUND, again)).toBe(count);
        expect(again.subarray(0, 3 * count)).toEqual(drops.subarray(0, 3 * count));
      }
    }
  });

  it('graines différentes : gouttes différentes', () => {
    const a = new Float64Array(3 * MAX_CURTAIN_DROPS);
    const b = new Float64Array(3 * MAX_CURTAIN_DROPS);
    fillRainCurtain(1, 30, GROUND, a);
    fillRainCurtain(2, 30, GROUND, b);
    expect(a).not.toEqual(b);
  });
});
