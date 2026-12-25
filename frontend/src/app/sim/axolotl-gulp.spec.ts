import { describe, expect, it } from 'vitest';

import { SIM_DT } from './constants';
import { createWalker, stepWalker, type WalkerGround } from './axolotl';
import {
  GILL_BUBBLE_SECONDS,
  GULP_DURATION,
  GULP_MIN_GAP,
  GULP_MOUTH_SECONDS,
  GULP_RISE_SECONDS,
  GULP_TOUCH,
  gillBubbleRise,
  gulpAt,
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
const QUIET = { foodInTank: false, rest: 0 };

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

describe('bouffée d’air de l’axolotl : calendrier (#1378)', () => {
  it('déterministe pour une graine donnée, différent d’une graine à l’autre', () => {
    expect(gulpStarts(42, 0, 6000)).toEqual(gulpStarts(42, 0, 6000));
    expect(gulpStarts(42, 0, 6000)).not.toEqual(gulpStarts(43, 0, 6000));
    expect(gulpStarts(42, 0, 6000)).not.toEqual(gulpStarts(42, 1, 6000));
  });

  it('au plus une montée par 2 minutes simulées et par axolotl, quelques-unes par jour', () => {
    for (const seed of [0, 1, 42, 0xffffffff]) {
      for (const id of [0, 1, 2, 3]) {
        const starts = gulpStarts(seed, id, 12_000);
        for (let i = 1; i < starts.length; i++) {
          expect(starts[i] - starts[i - 1]).toBeGreaterThanOrEqual(GULP_MIN_GAP - 1e-6);
        }
        // Dix jours simulés de 1 200 s : entre une et six bouffées par jour en moyenne.
        expect(starts.length).toBeGreaterThanOrEqual(10);
        expect(starts.length).toBeLessThanOrEqual(60);
      }
    }
  });

  it('montée, gobée puis descente, dans cet ordre et pour les durées prévues', () => {
    const start = firstStart(42, 0);
    const at = (t: number) => ({ ...scheduledGulpAt(42, 0, t) });
    expect(at(start + 0.1).stage).toBe('montee');
    expect(at(start + GULP_RISE_SECONDS + 0.1).stage).toBe('gobee');
    expect(at(start + GULP_RISE_SECONDS + GULP_MOUTH_SECONDS + 0.1).stage).toBe('descente');
    expect(at(start + GULP_DURATION + 0.1).stage).toBe('aucune');
  });

  it('jamais pendant un repas ni pendant le repos, jamais pour une autre espèce', () => {
    const t = firstStart(42, 0) + 1;
    expect(gulpAt({ id: 0, species: 'axolotl' }, 42, t, QUIET).stage).toBe('montee');
    expect(gulpAt({ id: 0, species: 'axolotl' }, 42, t, { foodInTank: true, rest: 0 }).stage).toBe(
      'aucune',
    );
    expect(
      gulpAt({ id: 0, species: 'axolotl' }, 42, t, { foodInTank: false, rest: 0.2 }).stage,
    ).toBe('aucune');
    expect(gulpAt({ id: 0, species: 'crevette' }, 42, t, QUIET).stage).toBe('aucune');
  });

  it('refuse un temps négatif ou non fini et une graine invalide', () => {
    expect(() => scheduledGulpAt(42, 0, -1)).toThrow(RangeError);
    expect(() => scheduledGulpAt(42, 0, Number.NaN)).toThrow(RangeError);
    expect(() => scheduledGulpAt(-1, 0, 0)).toThrow(RangeError);
    expect(
      gulpMouth({ id: 0, species: 'axolotl', y: SURFACE, pitch: 0 }, 42, -1, SURFACE, HALF),
    ).toBe(0);
  });
});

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

  it('déterministe : deux marches de même graine sont identiques', () => {
    const a = createWalker(42, 0, 'axolotl', BOUNDS, GROUND);
    const b = createWalker(42, 0, 'axolotl', BOUNDS, GROUND);
    walkUntil(a, start + 12, false);
    walkUntil(b, start + 12, false);
    expect(b).toEqual(a);
  });

  it('pendant un repas, le museau ne touche jamais la surface', () => {
    const fish = createWalker(42, 0, 'axolotl', BOUNDS, GROUND);
    walkUntil(fish, start + GULP_DURATION, true, (time) => {
      expect(snout(fish)).toBeLessThan(SURFACE - GULP_TOUCH);
      expect(gulpMouth(fish, 42, time, SURFACE, HALF)).toBe(0);
    });
  });

  it('bulle des branchies : seulement au début de la descente, près de la surface', () => {
    const pose = { id: 0, species: 'axolotl' as const, y: SURFACE - HALF, pitch: 0 };
    const dive = start + GULP_RISE_SECONDS + GULP_MOUTH_SECONDS;
    expect(gillBubbleRise(pose, 42, dive + 1, SURFACE, HALF)).toBeCloseTo(0.05, 5);
    expect(gillBubbleRise(pose, 42, dive + GILL_BUBBLE_SECONDS + 0.1, SURFACE, HALF)).toBe(-1);
    expect(gillBubbleRise(pose, 42, start + 1, SURFACE, HALF)).toBe(-1);
    expect(gillBubbleRise({ ...pose, y: SURFACE - 4 * HALF }, 42, dive + 1, SURFACE, HALF)).toBe(
      -1,
    );
  });
});
