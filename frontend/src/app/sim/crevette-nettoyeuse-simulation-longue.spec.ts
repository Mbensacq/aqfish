// Simulations longues de `crevette-nettoyeuse.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';

import {
  cleaningTarget,
  groundHeight,
  walkerCleansAt,
  walkerPhaseAt,
  type WalkerGround,
} from './axolotl';
import { SIM_DT } from './constants';
import { environmentWater, REEF } from './environment';
import { CREVETTE } from './species';
import { type Fish } from './swimmer';
import { advanceInPlace, boundsFor, createWorld } from './world';
import type { MutableWorld } from './world-types';

const WALKER = CREVETTE.walker!;
const CLEANING = WALKER.cleaning!;
const WATER = environmentWater('recif');
const BOUNDS = boundsFor('crevette', 'recif');
const GROUND: WalkerGround = { water: WATER, terrain: REEF.terrain };

function reef(seed: number, withFish: boolean): MutableWorld {
  return createWorld(
    seed,
    withFish
      ? [
          { species: 'clown', count: 3 },
          { species: 'chirurgien', count: 4 },
          { species: 'chromis', count: 7 },
          { species: 'gobie', count: 2 },
          { species: 'blennie', count: 1 },
          { species: 'crevette', count: 2 },
        ]
      : [{ species: 'crevette', count: 2 }],
    [],
    [],
    'recif',
  ) as MutableWorld;
}

function shrimps(world: MutableWorld): Fish[] {
  return world.entities.filter((e) => e.species === 'crevette');
}

describe('crevette nettoyeuse (#656) : récif simulé', () => {
  it.each([
    [42, true],
    [7, true],
    [1234, false],
  ])(
    'graine %i (poissons : %s) : toujours sur le fond, dans le bac, hors des rochers',
    (seed, withFish) => {
      const world = reef(seed, withFish);
      for (let i = 0; i < Math.round(90 / SIM_DT); i++) {
        advanceInPlace(world, 1);
        for (const e of shrimps(world)) {
          const { hard } = BOUNDS;
          expect(e.x).toBeGreaterThanOrEqual(hard.minX);
          expect(e.x).toBeLessThanOrEqual(hard.maxX);
          expect(e.z).toBeGreaterThanOrEqual(hard.minZ);
          expect(e.z).toBeLessThanOrEqual(hard.maxZ);
          const floor = groundHeight(e.x, e.z, GROUND) + WALKER.clearance;
          expect(e.y).toBeGreaterThanOrEqual(Math.max(hard.minY, floor) - 1e-9);
          expect(e.y).toBeLessThanOrEqual(hard.maxY);
        }
      }
    },
    30_000,
  );

  it('les crevettes approchent réellement des poissons au fil du temps (graine 42)', () => {
    const world = reef(42, true);
    let approaches = 0;
    for (let i = 0; i < Math.round(120 / SIM_DT); i++) {
      advanceInPlace(world, 1);
      for (const e of shrimps(world)) {
        const phase = walkerPhaseAt(WALKER, world.seed, e.id, world.time);
        if (
          phase.mode === 'marche' &&
          walkerCleansAt(CLEANING, world.seed, e.id, phase.slot) &&
          cleaningTarget(e, world.entities, CLEANING) !== null
        ) {
          approaches++;
        }
      }
    }
    expect(approaches).toBeGreaterThan(0);
  }, 30_000);

  it('même graine, même trajectoire ; autre graine, autre trajectoire', () => {
    const a = reef(11, true);
    const b = reef(11, true);
    const c = reef(12, true);
    for (const w of [a, b, c]) {
      advanceInPlace(w, Math.round(40 / SIM_DT));
    }
    expect(a.entities).toEqual(b.entities);
    expect(shrimps(a).map((e) => e.x)).not.toEqual(shrimps(c).map((e) => e.x));
  }, 30_000);
});
