// Simulations longues de `water-conditioner.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';

import { SIM_DT } from './constants';
import { type MutableWaterState } from './water';
import { advanceInPlace, createDefaultWorld } from './world';
import type { MutableWorld } from './world-types';

describe('chlore (#530)', () => {
  it('le chlore use la santé des animaux, pas une eau sans chlore', () => {
    const run = (chlorine: number | undefined): number => {
      const world = createDefaultWorld(7, 'tropical') as MutableWorld;
      if (chlorine !== undefined) {
        (world.water as MutableWaterState).chlorine = chlorine;
      }
      advanceInPlace(world, Math.round(120 / SIM_DT));
      return world.entities.reduce((sum, e) => sum + e.health, 0);
    };
    expect(run(0.2)).toBeLessThan(run(undefined));
  }, 30_000);
});
