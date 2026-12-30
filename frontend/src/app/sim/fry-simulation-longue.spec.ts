// Simulations longues de `fry.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import type { DecorItem } from './decor';
import { BROOD_TICKS, fryCover, fryPlants, isFry } from './fry';
import { broodWorldInPlace } from './fry-sample';
import type { Fish } from './swimmer';
import { cloneWorld, createDefaultWorld, createWorld, step } from './world';
import type { MutableWorld, World } from './world-types';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** Vrai si `(x, z)` est sous la couverture d'une plante (`fryCover` non nulle, sans pousse). */
function underCover(plants: readonly DecorItem[], x: number, z: number): boolean {
  return fryCover(plants, x, z, undefined, 1) > 0;
}

const PLANT: DecorItem = {
  kind: 'plant',
  form: 'tall',
  x: 0,
  z: 0,
  rotation: 0,
  scale: 1,
  seed: 6,
};

/** Bac de guppys nourris, en pleine santé, au pas qui précède la fin de la première portée. */
function fedGuppies(seed: number, count = 4, decor: readonly DecorItem[] = []): MutableWorld {
  const world = cloneWorld(createWorld(seed, [{ species: 'guppy', count }], [], decor));
  for (const fish of world.entities as Mutable<Fish>[]) {
    fish.hunger = 0.1;
    fish.health = 1;
  }
  world.tick = BROOD_TICKS - 1;
  world.time = world.tick * SIM_DT;
  return world;
}

function fryOf(world: World): Fish[] {
  return world.entities.filter(isFry);
}

describe('alevins : cachettes et prédation', () => {
  it('les alevins nagent près des plantes', () => {
    let world: World = step(fedGuppies(42, 4, [PLANT]));
    for (let i = 0; i < 60 * 40; i++) {
      world = step(world);
    }
    const fry = fryOf(world);
    expect(fry.length).toBeGreaterThan(0);
    const near = fry.filter((f) => underCover([PLANT], f.x, f.z)).length;
    expect(near / fry.length).toBeGreaterThan(0.5);
  }, 30_000);
});

describe('alevins d’exemple (`alevins=1`)', () => {
  it('nés à couvert, la plupart sont encore là et cachés après 30 s', () => {
    const world = cloneWorld(createDefaultWorld(42));
    const born = broodWorldInPlace(world);
    let next: World = world;
    for (let i = 0; i < 30 * 60; i++) {
      next = step(next);
    }
    const fry = fryOf(next);
    expect(fry.length).toBeGreaterThanOrEqual(born / 2);
    const plants = fryPlants(next.decor);
    expect(fry.filter((f) => underCover(plants, f.x, f.z)).length).toBeGreaterThanOrEqual(
      fry.length / 2,
    );
  }, 30_000);
});
