// Simulations longues de `velvet.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { VELVET_WRONG_TREATMENT } from './treatment';
import { VELVET_MAX } from './velvet';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { type MutableWaterState } from './water';
import {
  advanceInPlace,
  cloneWorld,
  createWorld,
  setWorldHeaterInPlace,
  treatWorldInPlace,
  velvetWorldInPlace,
} from './world';
import type { MutableWorld } from './world-types';

/** Progressions (`null` : sain), dans l'ordre des animaux. */
function progress(list: readonly { readonly velvet?: number }[]): (number | null)[] {
  return list.map((a) => a.velvet ?? null);
}

describe('monde : velours dans la boucle à pas fixe', () => {
  const tank = (seed = 42, count = 12): MutableWorld =>
    cloneWorld(createWorld(seed, [{ species: 'neon', count }]));

  it('choc de température : des cas, identiques d’une exécution à l’autre', () => {
    const once = (): (number | null)[] => {
      const world = tank();
      setWorldHeaterInPlace(world, 32);
      advanceInPlace(world, 36_000);
      return progress(world.entities);
    };
    const first = once();
    expect(first.some((p) => p !== null)).toBe(true);
    expect(once()).toEqual(first);
  }, 60_000);

  it('médicament donné au bon moment : guérison ; redosé tous les deux jours', () => {
    // Trois néons suffisent (tous malades, tous guéris) : 2,5 journées simulées à 12 néons
    // frôlaient le délai sur un runner chargé (#796).
    const world = tank(42, 3);
    velvetWorldInPlace(world);
    const outcome = treatWorldInPlace(world, 'medicament', 1);
    expect(outcome.ok).toBe(true);
    expect(outcome.ok && outcome.warning).toBeFalsy();
    const day = DEFAULT_DAY_LENGTH_SECONDS / SIM_DT;
    advanceInPlace(world, 1.5 * day);
    expect(world.entities.every((f) => f.velvet !== undefined)).toBe(true);
    expect(treatWorldInPlace(world, 'medicament', 1).ok).toBe(true);
    advanceInPlace(world, day);
    expect(world.entities.every((f) => f.velvet === undefined)).toBe(true);
  }, 60_000);

  it('erreur de traitement : le sel (remède des points blancs) n’y fait rien et le dit', () => {
    const world = tank();
    velvetWorldInPlace(world);
    const outcome = treatWorldInPlace(world, 'sel', 1);
    expect(outcome.ok).toBe(true);
    expect(outcome.ok ? outcome.warning : '').toContain(VELVET_WRONG_TREATMENT);
    (world.water as MutableWaterState).salt = 5;
    setWorldHeaterInPlace(world, 26);
    advanceInPlace(world, 1200 / SIM_DT);
    expect(world.entities.every((f) => f.velvet === VELVET_MAX)).toBe(true);
  }, 120_000);
});
