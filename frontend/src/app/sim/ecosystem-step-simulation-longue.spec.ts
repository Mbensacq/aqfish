// Simulations longues de `ecosystem-step.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';

import { SIM_DT } from './constants';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { DEFAULT_DECOR } from './decor';
import { environmentById } from './environment';
import { startFilterCyclingInPlace } from './filter-maturation';
import { type MutableWaterState } from './water';
import { NITROGEN_DAY_SCALE } from './water-units';
import { advance, cloneWorld, createDefaultWorld, createWorld } from './world';
import type { MutableWorld, World } from './world-types';

/**
 * Écart relatif toléré entre le pas long (`ECOSYSTEM_STEP_SECONDS`, 5 s) et le pas fin
 * (`SIM_DT`) : 3 % (mesuré : 2,1 % sur l'ammoniaque d'un bac nourri, 0,4 % en cyclage).
 */
const COARSE_TOLERANCE = 0.03;

/** Pas fins du monde complet comparé (30 s simulées : la nage coûte cher sous couverture en CI). */
const FULL_WORLD_STEPS = 1800;

/** Délai des tests au pas fin : 72 000 pas, lents sous couverture en CI. */
const FINE_STEP_TIMEOUT_MS = 30_000;

function tropical(seed = 7): MutableWorld {
  return cloneWorld(createDefaultWorld(seed, 'tropical'));
}

function relativeGap(a: number, b: number): number {
  return Math.abs(a - b) / Math.max(Math.abs(b), 1e-9);
}

/** Écart relatif le plus grand sur les composés azotés, le pH, la température et la santé. */
function largestGap(coarse: World, fine: World): number {
  const keys = ['ammonia', 'nitrite', 'nitrate', 'ph', 'temperature', 'filter'] as const;
  let gap = 0;
  for (const key of keys) {
    gap = Math.max(gap, relativeGap(coarse.water[key], fine.water[key]));
  }
  coarse.entities.forEach((animal, i) => {
    gap = Math.max(gap, relativeGap(animal.health, fine.entities[i].health));
    gap = Math.max(gap, relativeGap(animal.hunger, fine.entities[i].hunger));
  });
  return gap;
}

describe('avance écosystème à gros pas (#799)', () => {
  it(
    'le pas long suit le pas fin à 3 % près sur un jour de bac peuplé, nourri au départ',
    () => {
      // Décor d'avant #963 (sans radeaux de salvinia, qui retirent une part des nitrates) :
      // le seuil de signification ci-dessous porte sur l'azote produit, pas sur les plantes.
      const population = environmentById('tropical').population;
      const coarse = cloneWorld(createWorld(7, population, [], DEFAULT_DECOR, 'tropical'));
      feedAnimalsInPlace(coarse);
      const fine = cloneWorld(coarse);

      advanceEcosystemInPlace(coarse, 1200);
      advanceEcosystemInPlace(fine, 1200, { stepSeconds: SIM_DT });

      // Seuils de signification ramenés au cycle de l'azote ralenti (#805) : en un jour, les
      // nitrates se forment déjà (≈ 0,04 mg/L), à comparer à leur huitième d'avant (1 mg/L).
      expect(coarse.water.nitrate).toBeGreaterThan(0.25 * NITROGEN_DAY_SCALE);
      expect(largestGap(coarse, fine)).toBeLessThan(COARSE_TOLERANCE);
    },
    FINE_STEP_TIMEOUT_MS,
  );

  it(
    'le pas long suit le pas fin à 3 % près pendant le premier jour de cyclage d’un bac neuf',
    () => {
      const coarse = tropical();
      startFilterCyclingInPlace(coarse.water as MutableWaterState);
      const fine = cloneWorld(coarse);

      advanceEcosystemInPlace(coarse, 1200);
      advanceEcosystemInPlace(fine, 1200, { stepSeconds: SIM_DT });

      expect(coarse.water.ammonia).toBeGreaterThan(0.5 * NITROGEN_DAY_SCALE);
      expect(largestGap(coarse, fine)).toBeLessThan(COARSE_TOLERANCE);
    },
    FINE_STEP_TIMEOUT_MS,
  );

  it(
    'au pas fin, l’eau d’un bac jamais nourri suit celle du monde complet (nage comprise)',
    () => {
      const world = createDefaultWorld(3, 'tropical');
      const eco = cloneWorld(world);

      const full = advance(world, FULL_WORLD_STEPS);
      advanceEcosystemInPlace(eco, FULL_WORLD_STEPS * SIM_DT, { stepSeconds: SIM_DT });

      for (const key of ['ammonia', 'nitrite', 'nitrate', 'ph', 'temperature'] as const) {
        expect(eco.water[key]).toBeCloseTo(full.water[key], 9);
      }
      expect(eco.time).toBeCloseTo(full.time, 9);
    },
    FINE_STEP_TIMEOUT_MS,
  );
});
