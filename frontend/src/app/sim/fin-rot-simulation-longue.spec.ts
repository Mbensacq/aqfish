// Simulations longues de `fin-rot.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { FIN_ROT_AMMONIA, FIN_ROT_HEAL_SPEED, FIN_ROT_MAX } from './fin-rot';
import { type MutableWaterState } from './water';
import { advanceInPlace, cloneWorld, createWorld, rotWorldFinsInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Progressions (`null` : sain), dans l'ordre des animaux. */
function progress(list: readonly { readonly finRot?: number }[]): (number | null)[] {
  return list.map((a) => a.finRot ?? null);
}

describe('monde : pourriture des nageoires dans la boucle à pas fixe', () => {
  const neons = (seed = 42): MutableWorld =>
    cloneWorld(createWorld(seed, [{ species: 'neon', count: 12 }]));

  it('ammoniaque haute (filtre arrêté) : des cas, identiques d’une exécution à l’autre', () => {
    const once = (): (number | null)[] => {
      const world = neons(7);
      const water = world.water as MutableWaterState;
      water.filter = 0;
      water.ammonia = 3 * FIN_ROT_AMMONIA;
      advanceInPlace(world, 36_000);
      return progress(world.entities);
    };
    const first = once();
    expect(first.some((p) => p !== null)).toBe(true);
    expect(once()).toEqual(first);
  }, 60_000);

  it('pourriture=1 puis eau bonne : tous guéris en une journée de jeu', () => {
    const world = neons();
    rotWorldFinsInPlace(world);
    expect(world.entities.every((f) => f.finRot === FIN_ROT_MAX)).toBe(true);
    advanceInPlace(world, Math.round(FIN_ROT_MAX / FIN_ROT_HEAL_SPEED / SIM_DT) + 10);
    expect(world.entities.every((f) => f.finRot === undefined)).toBe(true);
  }, 60_000);
});
