import { describe, expect, it } from 'vitest';

import {
  createWalker,
  groundHeight,
  LEVEL_PITCH,
  stepWalker,
  walkerPhaseAt,
  type WalkerGround,
} from './axolotl';
import { SIM_DT } from './constants';
import { environmentWater, TROPICAL_TANK } from './environment';
import { CERISE, SPECIES, type SpeciesId } from './species';
import type { Fish } from './swimmer';
import {
  GLASS_APPROACH,
  GLASS_CLIMB,
  GLASS_GRAZE_SHARE,
  GRAZE_PAUSE,
  grazesOnGlassAt,
  nearestGlass,
  walkerGrazesAt,
} from './walker-grazing';
import { boundsFor } from './world';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const SEED = 42;
const WALKER = CERISE.walker!;
const PAUSE = GRAZE_PAUSE.cerise!;
const BOUNDS = boundsFor('cerise', 'tropical');
const HARD = BOUNDS.hard;
const GROUND: WalkerGround = {
  water: environmentWater('tropical'),
  terrain: TROPICAL_TANK.terrain,
};
const PROBE = 0.01;

/**
 * Début de la première pause de broutage après `from` dont le créneau se fait contre la vitre
 * (`glass` vrai) ou au sol (`glass` faux), pour l'individu `id`.
 */
function pauseStart(id: number, glass: boolean, from = 0): number {
  for (let t = from; t < from + 200 * WALKER.slotDuration; t += PROBE) {
    const phase = walkerPhaseAt(WALKER, SEED, id, t);
    if (
      phase.mode === 'marche' &&
      phase.progress < PROBE / WALKER.slotDuration &&
      grazesOnGlassAt('cerise', SEED, id, phase.slot) === glass
    ) {
      return t + PROBE;
    }
  }
  throw new Error('aucune pause trouvée');
}

/** Crevette `id` posée en (`x`, `z`), cap `yaw`, sur le sol. */
function shrimpAt(id: number, x: number, z: number, yaw: number): Mutable<Fish> {
  const fish = createWalker(SEED, id, 'cerise', BOUNDS, GROUND) as Mutable<Fish>;
  fish.x = x;
  fish.z = z;
  fish.yaw = yaw;
  fish.y = groundHeight(x, z, GROUND) + WALKER.clearance;
  fish.pitch = 0;
  fish.pitchTarget = 0;
  return fish;
}

/** Avance `fish` de `from` à `to` (pas `SIM_DT`) ; rappelle `check` après chaque pas. */
function run(fish: Mutable<Fish>, from: number, to: number, check?: (t: number) => void): void {
  for (let t = from + SIM_DT; t <= to; t += SIM_DT) {
    stepWalker(fish, SIM_DT, SEED, t, BOUNDS, GROUND);
    check?.(t);
  }
}

/** Hauteur du centre au-dessus de sa position posée au sol, en mètres. */
function lift(fish: Fish): number {
  return fish.y - (groundHeight(fish.x, fish.z, GROUND) + WALKER.clearance);
}

describe('broutage de la crevette cerise contre la vitre (#1374)', () => {
  it('part des pauses déclarée pour la seule crevette cerise, dans ]0, 1[', () => {
    for (const id of Object.keys(SPECIES) as SpeciesId[]) {
      expect(GLASS_GRAZE_SHARE[id] !== undefined, id).toBe(id === 'cerise');
      if (id !== 'cerise') {
        expect(grazesOnGlassAt(id, SEED, 1, 3), id).toBe(false);
      }
    }
    const share = GLASS_GRAZE_SHARE.cerise!;
    expect(share).toBeGreaterThan(0);
    expect(share).toBeLessThan(1);
    expect(CERISE.maxPitch).toBeLessThan(Math.PI / 2);
  });

  it('tirage pur par créneau : même réponse à chaque appel, part attendue, graines distinctes', () => {
    let glass = 0;
    let differ = 0;
    const slots = 4000;
    for (let slot = 0; slot < slots; slot++) {
      const a = grazesOnGlassAt('cerise', SEED, 7, slot);
      expect(grazesOnGlassAt('cerise', SEED, 7, slot)).toBe(a);
      glass += a ? 1 : 0;
      differ += a !== grazesOnGlassAt('cerise', SEED + 1, 7, slot) ? 1 : 0;
    }
    expect(glass / slots).toBeCloseTo(GLASS_GRAZE_SHARE.cerise!, 1);
    expect(differ).toBeGreaterThan(slots / 4);
    expect(() => grazesOnGlassAt('cerise', -1, 7, 0)).toThrow(RangeError);
  });

  it('vitre la plus proche : cap et distance, au bord, égalités dans l’ordre −X, +X, −Z, +Z', () => {
    const box = { minX: -1, maxX: 1, minY: 0, maxY: 1, minZ: -0.5, maxZ: 0.5 };
    const out = { heading: 0, distance: 0 };
    expect(nearestGlass(0.9, 0, box, out)).toEqual({ heading: 0, distance: expect.closeTo(0.1) });
    expect(nearestGlass(-0.95, 0, box, out)).toEqual({
      heading: Math.PI,
      distance: expect.closeTo(0.05),
    });
    expect(nearestGlass(0, -0.45, box, out).heading).toBe(-Math.PI / 2);
    expect(nearestGlass(0, 0.4, box, out).heading).toBe(Math.PI / 2);
    expect(nearestGlass(0, 0, box, out)).toEqual({ heading: -Math.PI / 2, distance: 0.5 });
    expect(nearestGlass(1, 0, box, out)).toEqual({ heading: 0, distance: 0 });
    expect(nearestGlass(0, 0, { ...box, minZ: -1, maxZ: 1 }, out).heading).toBe(Math.PI);
  });

  it('pause contre la vitre : elle y va, s’y dresse et grimpe, puis redescend après la pause', () => {
    const id = 3;
    const start = pauseStart(id, true, 20);
    // À 3 cm de la vitre droite, de dos : elle fait demi-tour vers la vitre.
    const fish = shrimpAt(id, HARD.maxX - 0.03, 0, Math.PI);
    const end = start + PAUSE * WALKER.slotDuration;
    let top = 0;
    let steepest = 0;
    run(fish, start - SIM_DT, end - SIM_DT, () => {
      expect(fish.x).toBeLessThanOrEqual(HARD.maxX);
      expect(Math.abs(fish.pitch)).toBeLessThanOrEqual(CERISE.maxPitch + 1e-12);
      expect(walkerGrazesAt('cerise', walkerPhaseAt(WALKER, SEED, id, start))).toBe(true);
      top = Math.max(top, lift(fish));
      steepest = Math.max(steepest, fish.pitch);
    });
    expect(HARD.maxX - fish.x).toBeLessThan(0.005);
    expect(top).toBeGreaterThan(GLASS_CLIMB * 0.9);
    expect(top).toBeLessThanOrEqual(GLASS_CLIMB + 1e-9);
    expect(steepest).toBeGreaterThan(LEVEL_PITCH + 0.3);
    // Après la pause, elle redescend sur le sable et repart presque à plat.
    run(fish, end - SIM_DT, end + 5);
    expect(lift(fish)).toBeLessThan(0.005);
    expect(Math.abs(fish.pitch)).toBeLessThanOrEqual(LEVEL_PITCH + 1e-9);
  });

  it('pause au sol, ou vitre trop loin : elle broute sur le sable, sans grimper', () => {
    const id = 3;
    const onFloor = pauseStart(id, false, 20);
    const near = shrimpAt(id, HARD.maxX - 0.03, 0, Math.PI);
    run(near, onFloor - SIM_DT, onFloor + PAUSE * WALKER.slotDuration - SIM_DT, () => {
      expect(lift(near)).toBeLessThan(0.002);
      expect(Math.abs(near.pitch)).toBeLessThanOrEqual(LEVEL_PITCH + 1e-9);
    });
    const glass = pauseStart(id, true, 20);
    const far = shrimpAt(id, 0, 0, 0);
    expect(nearestGlass(0, 0, HARD, { heading: 0, distance: 0 }).distance).toBeGreaterThan(
      GLASS_APPROACH,
    );
    run(far, glass - SIM_DT, glass + PAUSE * WALKER.slotDuration - SIM_DT, () => {
      expect(lift(far)).toBeLessThan(0.002);
    });
  });

  it('déterministe : deux crevettes identiques font les mêmes pas, au bit près', () => {
    const start = pauseStart(5, true, 10);
    const a = shrimpAt(5, HARD.minX + 0.05, HARD.maxZ - 0.02, 0.3);
    const b = shrimpAt(5, HARD.minX + 0.05, HARD.maxZ - 0.02, 0.3);
    run(a, start - SIM_DT, start + 6);
    run(b, start - SIM_DT, start + 6);
    expect(b).toEqual(a);
  });
});
