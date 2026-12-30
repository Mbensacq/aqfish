import { describe, expect, it } from 'vitest';

import {
  createWalker,
  groundHeight,
  stepWalker,
  walkerPhaseAt,
  type WalkerGround,
} from './axolotl';
import { SIM_DT } from './constants';
import { environmentWater, TROPICAL_TANK } from './environment';
import { GRAZE_PICK_HZ, grazePose } from './shrimp-grazing';
import { CERISE, SPECIES, type SpeciesId } from './species';
import type { Fish } from './swimmer';
import { GRAZE_PAUSE, walkerGrazesAt } from './walker-grazing';
import { boundsFor } from './world';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const WALKER = CERISE.walker!;
const PAUSE = GRAZE_PAUSE.cerise!;
const BOUNDS = boundsFor('cerise', 'tropical');
const GROUND: WalkerGround = {
  water: environmentWater('tropical'),
  terrain: TROPICAL_TANK.terrain,
};
/** Pas de la sonde d'instant, en secondes. */
const PROBE = 0.01;

/** Début du premier créneau de marche de l'individu `id` après `from` (sonde d'instant). */
function grazeStart(seed: number, id: number, from = 0): number {
  for (let t = from; t < from + 50 * WALKER.slotDuration; t += PROBE) {
    const phase = walkerPhaseAt(WALKER, seed, id, t);
    if (phase.mode === 'marche' && phase.progress < PROBE / WALKER.slotDuration) {
      return t + PROBE;
    }
  }
  throw new Error('aucun créneau de marche');
}

describe('broutage de la crevette cerise (#1365)', () => {
  it('pause déclarée pour la seule crevette cerise, marcheuse, dans ]0, 1[', () => {
    for (const id of Object.keys(SPECIES) as SpeciesId[]) {
      expect(GRAZE_PAUSE[id], id).toBe(id === 'cerise' ? PAUSE : undefined);
    }
    expect(CERISE.walker).toBeDefined();
    expect(PAUSE).toBeGreaterThan(0);
    expect(PAUSE).toBeLessThan(1);
  });

  it('broute au début de la marche seulement, jamais en nage', () => {
    const marche = { mode: 'marche' as const, slot: 3, progress: 0, height: 0.5 };
    expect(walkerGrazesAt('cerise', marche)).toBe(true);
    expect(walkerGrazesAt('cerise', { ...marche, progress: PAUSE - 1e-9 })).toBe(true);
    expect(walkerGrazesAt('cerise', { ...marche, progress: PAUSE })).toBe(false);
    expect(walkerGrazesAt('cerise', { ...marche, progress: 0.99 })).toBe(false);
    expect(walkerGrazesAt('cerise', { ...marche, mode: 'nage' })).toBe(false);
    expect(walkerGrazesAt('crevette', marche)).toBe(false);
  });

  it('pendant le broutage, elle s’arrête presque puis repart (sonde d’instant)', () => {
    const seed = 42;
    const shrimp = createWalker(seed, 0, 'cerise', BOUNDS, GROUND) as Mutable<Fish>;
    shrimp.x = (BOUNDS.hard.minX + BOUNDS.hard.maxX) / 2;
    shrimp.z = (BOUNDS.hard.minZ + BOUNDS.hard.maxZ) / 2;
    shrimp.y = groundHeight(shrimp.x, shrimp.z, GROUND) + WALKER.clearance;
    shrimp.speed = WALKER.walkSpeed;
    const start = grazeStart(seed, 0);
    const pauseEnd = start + PAUSE * WALKER.slotDuration;
    let time = start;
    let grazingSpeed = Infinity;
    let walkingSpeed = 0;
    while (time < start + WALKER.slotDuration * 0.95) {
      time += SIM_DT;
      stepWalker(shrimp, SIM_DT, seed, time, BOUNDS, GROUND);
      if (time > start + 3 && time < pauseEnd) {
        grazingSpeed = Math.min(grazingSpeed, shrimp.speed);
      } else if (time > pauseEnd + 3) {
        walkingSpeed = Math.max(walkingSpeed, shrimp.speed);
      }
    }
    expect(grazingSpeed).toBeLessThan(CERISE.minSpeed * 1.2);
    expect(walkingSpeed).toBeGreaterThan(WALKER.walkSpeed * 0.9);
  });

  it('alterne deux poses de pattes avant pendant le broutage (sonde d’instant)', () => {
    const shrimp = { id: 4, species: 'cerise' as const };
    const start = grazeStart(7, 4);
    const poses: number[] = [];
    for (let t = start; t < start + PAUSE * WALKER.slotDuration - 3 * PROBE; t += PROBE) {
      const pose = grazePose(shrimp, 7, t);
      expect(pose).not.toBeNull();
      if (poses.at(-1) !== pose) {
        poses.push(pose!);
      }
    }
    // Une pose par demi-période : au moins quatre changements sur la pause de 3,6 s.
    expect(poses.length).toBeGreaterThan(2 * GRAZE_PICK_HZ * PAUSE * WALKER.slotDuration - 2);
    expect(new Set(poses)).toEqual(new Set([0, 1]));
    for (let i = 1; i < poses.length; i++) {
      expect(poses[i]).not.toBe(poses[i - 1]);
    }
  });

  it('aucune pose hors broutage : fin de la marche, nage, autres espèces', () => {
    const seed = 11;
    const start = grazeStart(seed, 2);
    const shrimp = { id: 2, species: 'cerise' as const };
    let outside = 0;
    for (let t = start; t < start + 20 * WALKER.slotDuration; t += PROBE * 7) {
      const grazing = walkerGrazesAt('cerise', walkerPhaseAt(WALKER, seed, 2, t));
      if (!grazing) {
        outside++;
        expect(grazePose(shrimp, seed, t)).toBeNull();
      }
    }
    expect(outside).toBeGreaterThan(0);
    for (const species of ['crevette', 'neritine', 'axolotl', 'corydora', 'otocinclus'] as const) {
      expect(grazePose({ id: 2, species }, seed, start + 0.5), species).toBeNull();
    }
  });

  it('temps négatif ou non fini : aucune pose', () => {
    const shrimp = { id: 1, species: 'cerise' as const };
    for (const t of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(grazePose(shrimp, 3, t)).toBeNull();
    }
  });
});
