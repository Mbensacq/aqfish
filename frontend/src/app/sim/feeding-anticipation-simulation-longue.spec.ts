// Simulations longues de `feeding-anticipation.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';
import { createDayClock, DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { feederFlakePoint } from './feeder-landing';
import { type SpeciesId } from './species';
import { advance, createWorld, setWorldFeederInPlace } from './world';
import { groundFor } from './world-place-tables';
import type { MutableWorld, World } from './world-types';

/** Horloge figée à `hour`, journée par défaut (20 minutes). */
const frozenAt = (hour: number) => createDayClock(hour, DEFAULT_DAY_LENGTH_SECONDS, true);
/** Heure figée 5 s simulées avant la ration de midi : facteur presque plein. */
const JUST_BEFORE_NOON = 11.9;

/** Bac tropical peuplé de `population`, avec (ou sans) distributeur à midi. */
function tank(
  population: readonly { species: SpeciesId; count: number }[],
  withFeeder: boolean,
  seed = 1,
): MutableWorld {
  const world = structuredClone(createWorld(seed, population)) as MutableWorld;
  if (withFeeder) {
    expect(setWorldFeederInPlace(world, [12])).toBe(true);
  }
  return world;
}

/** Distance horizontale moyenne des `species` de `world` au point d'arrivée des paillettes. */
function meanDistanceToSpot(world: World, species: SpeciesId): number {
  const spot = feederFlakePoint(world.decor, groundFor(world));
  const fishes = world.entities.filter((fish) => fish.species === species);
  const total = fishes.reduce((sum, f) => sum + Math.hypot(f.x - spot.x, f.z - spot.z), 0);
  return total / fishes.length;
}

describe('anticipation du repas au distributeur (#906)', () => {
  describe('dans le monde', () => {
    const population = [
      { species: 'neon', count: 15 },
      { species: 'guppy', count: 4 },
      { species: 'corydora', count: 4 },
    ] as const;
    const steps = 1200; // 20 s simulées
    /**
     * Bacs avec et sans distributeur après `steps` pas juste avant la ration, calculés une fois
     * par graine et partagés entre les tests (#952) : c'est le coût de ce fichier.
     */
    const runs = new Map<number, { readonly waiting: World; readonly free: World }>();
    const runFor = (seed: number) => {
      let run = runs.get(seed);
      if (run === undefined) {
        const clock = frozenAt(JUST_BEFORE_NOON);
        run = {
          waiting: advance(tank(population, true, seed), steps, clock),
          free: advance(tank(population, false, seed), steps, clock),
        };
        runs.set(seed, run);
      }
      return run;
    };

    // Délai explicite (#952) : trois graines × deux bacs × 1 200 pas, ~0,5 s en local mais
    // jusqu'à 5,6 s sur un runner chargé de la CI (`docs/PIEGES.md`, délai de 5 s de Vitest).
    it('juste avant la ration, néons et guppys se rassemblent sous le distributeur', () => {
      for (const seed of [1, 7, 42]) {
        const { waiting, free } = runFor(seed);
        for (const species of ['neon', 'guppy'] as const) {
          expect(meanDistanceToSpot(waiting, species), `${species}, graine ${seed}`).toBeLessThan(
            0.6 * meanDistanceToSpot(free, species),
          );
          expect(meanDistanceToSpot(waiting, species)).toBeLessThan(0.2);
        }
      }
    }, 30_000);
  });
});
