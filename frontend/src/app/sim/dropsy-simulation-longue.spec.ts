// Simulations longues de `dropsy.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { DROPSY_HEAL_SPEED, DROPSY_MAX, DROPSY_VISIBLE_AT } from './dropsy';
import { FIN_ROT_NITRITE } from './fin-rot';
import { type MutableWaterState } from './water';
import { advanceInPlace, cloneWorld, createWorld, dropsyWorldInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Progressions (`null` : sain), dans l'ordre des animaux. */
function progress(list: readonly { readonly dropsy?: number }[]): (number | null)[] {
  return list.map((a) => a.dropsy ?? null);
}

/** Pas pour `seconds` secondes simulées. */
const steps = (seconds: number): number => Math.round(seconds / SIM_DT);

describe('monde : hydropisie dans la boucle à pas fixe', () => {
  const tank = (seed = 42): MutableWorld =>
    cloneWorld(createWorld(seed, [{ species: 'neon', count: 12 }]));

  it('eau chargée longtemps : les poissons affaiblis finissent atteints, de façon reproductible', () => {
    const once = (): (number | null)[] => {
      // Douze néons suffisent (des cas, reproductibles) : vingt-quatre doublaient le coût (#1313).
      const world = tank();
      for (const fish of world.entities) {
        (fish as { health: number }).health = 0.2;
      }
      // Eau entretenue mauvaise (le filtre ferait baisser les nitrites) : remise à chaque minute.
      for (let minute = 0; minute < 10; minute++) {
        (world.water as MutableWaterState).nitrite = 10 * FIN_ROT_NITRITE;
        (world.water as MutableWaterState).ammonia = 10;
        advanceInPlace(world, steps(60));
      }
      return progress(world.entities);
    };
    const first = once();
    expect(first.some((p) => p !== null)).toBe(true);
    expect(once()).toEqual(first);
  }, 300_000);

  it('eau propre : un cas pris tôt guérit, un cas avancé reste', () => {
    const world = tank();
    dropsyWorldInPlace(world, DROPSY_VISIBLE_AT);
    (world.entities[0] as { dropsy?: number }).dropsy = DROPSY_MAX;
    advanceInPlace(world, steps((DROPSY_VISIBLE_AT / DROPSY_HEAL_SPEED) * 1.05));
    expect(world.entities[0].dropsy).toBe(DROPSY_MAX);
    expect(world.entities.slice(1).every((f) => f.dropsy === undefined)).toBe(true);
  }, 180_000);
});
