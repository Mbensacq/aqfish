// Simulations longues de `disease.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { ICH_AMMONIA } from './disease';
import type { MutableWaterState } from './water';
import { advanceInPlace, cloneWorld, createWorld, setWorldHeaterInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Âges d'infection (`null` : sain), dans l'ordre des animaux. */
function ages(list: readonly { readonly ich?: number }[]): (number | null)[] {
  return list.map((a) => a.ich ?? null);
}

describe('monde : points blancs dans la boucle à pas fixe', () => {
  const neons = (seed = 42): MutableWorld =>
    cloneWorld(createWorld(seed, [{ species: 'neon', count: 12 }]));

  it('choc de température (chauffage à 32 °C) : des cas, identiques d’une exécution à l’autre', () => {
    const run = (): (number | null)[] => {
      const world = neons();
      setWorldHeaterInPlace(world, 32);
      advanceInPlace(world, 36_000);
      return ages(world.entities);
    };
    const first = run();
    expect(first.filter((a) => a !== null).length).toBeGreaterThan(0);
    expect(run()).toEqual(first);
  }, 60_000);

  it('ammoniaque haute (filtre arrêté) : des cas', () => {
    const world = neons(7);
    const water = world.water as MutableWaterState;
    water.filter = 0;
    water.ammonia = 3 * ICH_AMMONIA;
    advanceInPlace(world, 36_000);
    expect(world.entities.some((f) => f.ich !== undefined)).toBe(true);
  }, 60_000);
});
