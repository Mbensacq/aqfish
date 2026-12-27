// Simulations longues de `eggs.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { MAX_EGGS, SPAWN_TICKS, type Egg } from './eggs';
import { isFry } from './fry';
import { MAX_TOTAL_FISH, populationCounts } from './population';
import { SPECIES } from './species';
import type { Fish } from './swimmer';
import { advanceInPlace, cloneWorld, createDefaultWorld } from './world';
import type { MutableWorld, World } from './world-types';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

function feedAll(world: MutableWorld): void {
  for (const fish of world.entities as Mutable<Fish>[]) {
    fish.hunger = 0.1;
    fish.health = 1;
  }
}

function eggsOf(world: World): readonly Egg[] {
  return world.eggs ?? [];
}

describe('œufs : éclosion et prédation', () => {
  it('20 000 pas d’un bac par défaut nourri : œufs mangés en partie, éclosions, population tenue', () => {
    const world = cloneWorld(createDefaultWorld(42));
    world.tick = SPAWN_TICKS - 1;
    world.time = world.tick * SIM_DT;
    const adults = world.entities.length;
    const startCorydoras = populationCounts(world).corydora;
    let laid = 0;
    let maxEggs = 0;
    let previous = 0;
    let lost = 0;
    let hatched = 0;
    const corydoraFry = (): number =>
      world.entities.filter((f) => isFry(f) && f.species === 'corydora').length;
    for (let n = 0; n < 20_000; n += 100) {
      feedAll(world);
      for (let k = 0; k < 100; k++) {
        const before = eggsOf(world).length;
        const fryBefore = world.entities.filter(isFry).length;
        const corydoraFryBefore = corydoraFry();
        advanceInPlace(world, 1);
        const after = eggsOf(world).length;
        const hatchedNow = world.entities.filter(isFry).length - fryBefore;
        hatched += Math.max(0, corydoraFry() - corydoraFryBefore);
        if (after > before && world.tick % SPAWN_TICKS === 0) {
          laid += after - before;
        } else if (after < before) {
          lost += before - after - Math.max(0, hatchedNow);
        }
        maxEggs = Math.max(maxEggs, after);
      }
      previous = eggsOf(world).length;
    }
    expect(previous).toBe(0);
    expect(laid).toBeGreaterThan(0);
    expect(maxEggs).toBeLessThanOrEqual(MAX_EGGS);
    // Une part mangée, une part éclose. Les éclosions sont comptées quand elles ont lieu : les
    // alevins peuvent ensuite être mangés (#1324 : sur cette graine, aucun ne survit au bout).
    expect(lost).toBeGreaterThan(0);
    expect(hatched).toBeGreaterThan(0);
    expect(lost + hatched).toBeLessThanOrEqual(laid);
    // Aucun adulte perdu, plafonds tenus.
    expect(world.entities.filter((f) => !isFry(f)).length).toBe(adults);
    expect(populationCounts(world).corydora).toBeGreaterThanOrEqual(startCorydoras);
    expect(populationCounts(world).corydora).toBeLessThanOrEqual(SPECIES.corydora.maxPopulation);
    expect(world.entities.length).toBeLessThanOrEqual(MAX_TOTAL_FISH);
  }, 120_000);
});
