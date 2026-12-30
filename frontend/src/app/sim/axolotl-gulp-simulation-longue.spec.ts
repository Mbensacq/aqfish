// Simulations longues de `axolotl-gulp.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';

import { SIM_DT } from './constants';
import { createWalker, stepWalker, type WalkerGround } from './axolotl';
import {
  GULP_DURATION,
  GULP_MOUTH_SECONDS,
  GULP_RISE_SECONDS,
  GULP_TOUCH,
  gillBubbleRise,
  gulpMouth,
  scheduledGulpAt,
  type GulpMoment,
} from './axolotl-gulp';
import { COLD_TANK, environmentWater } from './environment';
import { AXOLOTL } from './species';
import type { Fish } from './swimmer';
import { boundsFor } from './world';

const WATER = environmentWater('eaufroide');
const BOUNDS = boundsFor('axolotl', 'eaufroide');
const GROUND: WalkerGround = { water: WATER, terrain: COLD_TANK.terrain };
const SURFACE = WATER.maxY;
const HALF = AXOLOTL.bodyLength / 2;

/** Débuts de bouffée prévus de l'individu `id` sur [0, `until`[, au pas `step`. */
function gulpStarts(seed: number, id: number, until: number, step = 0.5): number[] {
  const starts: number[] = [];
  const moment: GulpMoment = { stage: 'aucune', elapsed: 0 };
  let previous = 'aucune';
  for (let t = 0; t < until; t += step) {
    scheduledGulpAt(seed, id, t, moment);
    if (moment.stage === 'montee' && previous === 'aucune') {
      starts.push(t - moment.elapsed);
    }
    previous = moment.stage;
  }
  return starts;
}

/** Premier début de bouffée de l'individu `id` après `after` secondes. */
function firstStart(seed: number, id: number, after = 10): number {
  return gulpStarts(seed, id, 3000).find((t) => t > after)!;
}

/** Fait marcher `fish` jusqu'au temps `until`, avec l'entourage donné ; `check` à chaque pas. */
function walkUntil(
  fish: Fish,
  until: number,
  foodInTank: boolean,
  check?: (time: number) => void,
): void {
  for (let k = 1; k * SIM_DT <= until; k++) {
    stepWalker(fish, SIM_DT, 42, k * SIM_DT, BOUNDS, GROUND, { foodInTank });
    check?.(k * SIM_DT);
  }
}

const snout = (fish: Fish) => fish.y + HALF * Math.sin(fish.pitch);

describe('bouffée d’air de l’axolotl : marche (#1378)', () => {
  const start = firstStart(42, 0);

  it('monte tête en haut, touche la surface bouche ouverte, puis redescend', () => {
    const fish = createWalker(42, 0, 'axolotl', BOUNDS, GROUND);
    let mouthOpen = 0;
    let bubble = false;
    let atSurface = 0;
    let afterDive = 0;
    walkUntil(fish, start + GULP_DURATION, false, (time) => {
      expect(fish.y).toBeLessThanOrEqual(BOUNDS.hard.maxY + 1e-9);
      expect(snout(fish)).toBeLessThanOrEqual(SURFACE + 1e-9);
      const mid = start + GULP_RISE_SECONDS + GULP_MOUTH_SECONDS / 2;
      if (Math.abs(time - mid) < SIM_DT / 2) {
        expect(snout(fish)).toBeGreaterThan(SURFACE - GULP_TOUCH);
        expect(fish.pitch).toBeGreaterThan(0.8);
        mouthOpen = gulpMouth(fish, 42, time, SURFACE, HALF);
        atSurface = fish.y;
      }
      afterDive = fish.y;
      bubble ||= gillBubbleRise(fish, 42, time, SURFACE, HALF) >= 0;
    });
    expect(mouthOpen).toBeGreaterThan(0.9);
    expect(bubble).toBe(true);
    // Descente : 14 s à 1,5 cm/s au plus, soit au moins 15 cm sous la gobée.
    expect(atSurface - afterDive).toBeGreaterThan(0.15);
  });

  it('pendant un repas, le museau ne touche jamais la surface', () => {
    const fish = createWalker(42, 0, 'axolotl', BOUNDS, GROUND);
    walkUntil(fish, start + GULP_DURATION, true, (time) => {
      expect(snout(fish)).toBeLessThan(SURFACE - GULP_TOUCH);
      expect(gulpMouth(fish, 42, time, SURFACE, HALF)).toBe(0);
    });
  });
});
