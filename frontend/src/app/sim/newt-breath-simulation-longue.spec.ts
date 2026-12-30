// Simulations longues de `newt-breath.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';

import { type WalkerGround } from './axolotl';
import { GULP_MIN_GAP } from './axolotl-gulp';
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { environmentWater, PALUDARIUM } from './environment';
import { isOnLand } from './frog';
import { TRITON } from './species';
import type { Fish } from './swimmer';
import { advanceInPlace, cloneWorld, createWorld } from './world';
import type { MutableWorld } from './world-types';
const WATER = environmentWater('paludarium');
const GROUND: WalkerGround = { water: WATER, terrain: PALUDARIUM.terrain };
const SURFACE = WATER.maxY;
const HALF = TRITON.bodyLength / 2;
const SEED = 42;

const snout = (fish: Fish) => fish.y + HALF * Math.sin(fish.pitch);

function newtWorld(seed: number, count: number): MutableWorld {
  return cloneWorld(
    createWorld(seed, [{ species: 'triton', count }], [], [], 'paludarium'),
  ) as MutableWorld;
}

describe('triton : montée pour respirer (#1393)', () => {
  it('sur plusieurs jours simulés : montées espacées de 2 min au moins, seulement dans l’eau', () => {
    const contacts = new Map<number, number[]>();
    const wasOut = new Map<number, boolean>();
    for (const seed of [1, SEED]) {
      const world = newtWorld(seed, 3);
      const steps = Math.round((3 * DEFAULT_DAY_LENGTH_SECONDS) / SIM_DT);
      for (let k = 0; k < steps; k++) {
        advanceInPlace(world, 1);
        for (const fish of world.entities) {
          const key = seed * 100 + fish.id;
          const inWater = fish.ascent <= 0 && !isOnLand(fish.x, fish.z, GROUND);
          const isOut = inWater && snout(fish) >= SURFACE && fish.pitch > 0.4;
          if (isOut && wasOut.get(key) !== true) {
            contacts.set(key, [...(contacts.get(key) ?? []), world.time]);
          }
          wasOut.set(key, isOut);
          if (!inWater) {
            expect(fish.pitch).toBeLessThan(0.2);
          }
        }
      }
    }
    // Chacun des six tritons respire au moins une fois, sans jamais recommencer aussitôt.
    expect(contacts.size).toBe(6);
    for (const times of contacts.values()) {
      expect(times.length).toBeLessThanOrEqual(15);
      for (let i = 1; i < times.length; i++) {
        expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(GULP_MIN_GAP - 1);
      }
    }
  }, 120_000);
});
