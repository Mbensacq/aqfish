// Simulations longues de `frog.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';

import { groundHeight, type WalkerGround } from './axolotl';
import { environmentWater, PALUDARIUM } from './environment';
import { isOnLand } from './frog';
import { GRENOUILLE } from './species';
import { type Fish } from './swimmer';
import { advanceInPlace, boundsFor, cloneWorld, createDefaultWorld } from './world';
import type { MutableWorld, World } from './world-types';

const PARAMS = GRENOUILLE.amphibian!;
const WATER = environmentWater('paludarium');
const BOUNDS = boundsFor('grenouille', 'paludarium');
const GROUND: WalkerGround = { water: WATER, terrain: PALUDARIUM.terrain };
const EPS = 1e-9;

function frogs(world: World): Fish[] {
  return world.entities.filter((e) => e.species === 'grenouille');
}

describe('grenouille : bornes sur 20 000 pas', () => {
  it.each([1, 42, 2024, 4294967295])(
    'graine %i : dans le bac, jamais sous le sol, terre → eau et eau → terre',
    (seed) => {
      const world: MutableWorld = cloneWorld(createDefaultWorld(seed, 'paludarium'));
      const { hard } = BOUNDS;
      const state = new Map<number, { inWater: boolean; toWater: number; toLand: number }>();
      for (const f of frogs(world)) {
        state.set(f.id, { inWater: !isOnLand(f.x, f.z, GROUND), toWater: 0, toLand: 0 });
      }
      for (let t = 0; t < 20000; t++) {
        advanceInPlace(world, 1);
        for (const f of frogs(world)) {
          expect(f.x).toBeGreaterThanOrEqual(hard.minX);
          expect(f.x).toBeLessThanOrEqual(hard.maxX);
          expect(f.z).toBeGreaterThanOrEqual(hard.minZ);
          expect(f.z).toBeLessThanOrEqual(hard.maxZ);
          expect(f.y).toBeLessThanOrEqual(hard.maxY);
          expect(f.y).toBeGreaterThanOrEqual(
            groundHeight(f.x, f.z, GROUND) + PARAMS.clearance - EPS,
          );
          // Continuité : au plus la vitesse d'un saut (portée et chute) par pas.
          expect(Math.hypot(f.x - f.px, f.y - f.py, f.z - f.pz)).toBeLessThan(0.012);
          expect(Math.abs(f.pitch)).toBeLessThanOrEqual(GRENOUILLE.maxPitch);
          expect(f.speed).toBeGreaterThanOrEqual(GRENOUILLE.minSpeed);
          expect(f.speed).toBeLessThanOrEqual(GRENOUILLE.maxSpeed);
          if (f.ascent === 0) {
            const s = state.get(f.id)!;
            const inWater = !isOnLand(f.x, f.z, GROUND);
            if (inWater && !s.inWater) {
              s.toWater += 1;
            } else if (!inWater && s.inWater) {
              s.toLand += 1;
            }
            s.inWater = inWater;
          }
        }
      }
      for (const s of state.values()) {
        expect(s.toWater).toBeGreaterThanOrEqual(1);
        expect(s.toLand).toBeGreaterThanOrEqual(1);
      }
    },
    60_000,
  );
});
