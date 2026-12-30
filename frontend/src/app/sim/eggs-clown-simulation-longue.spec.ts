// Simulations longues de `eggs-clown.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { MAX_TOTAL_FISH, SIM_DT } from './constants';
import { MAX_EGGS, SPAWN_TICKS, type Egg } from './eggs';
import { SPECIES } from './species';
import type { Fish } from './swimmer';
import { cloneWorld, createDefaultWorld, stepEggsInPlace } from './world';
import type { MutableWorld, World } from './world-types';

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

function feedAll(world: MutableWorld): void {
  for (const fish of world.entities as Mutable<Fish>[]) {
    fish.hunger = 0.1;
    fish.health = 1;
  }
}

/** Récif par défaut (clowns et chirurgiens) nourri, au pas qui précède la fin de la période. */
function fedReef(seed = 42): MutableWorld {
  const world = cloneWorld(createDefaultWorld(seed, 'recif'));
  feedAll(world);
  world.tick = SPAWN_TICKS - 1;
  world.time = world.tick * SIM_DT;
  return world;
}

const clownEggs = (world: World): readonly Egg[] =>
  (world.eggs ?? []).filter((egg) => egg.species === 'clown');

describe('œufs du poisson-clown (#653)', () => {
  // Six périodes de ponte pas à pas : ~7 s sur un runner de CI chargé, au-delà des 5 s par
  // défaut de Vitest (CI de main au commit 7790fbf) ; délai explicite comme les autres longs
  // tests de simulation (`docs/PIEGES.md`).
  it('total borné : plafond de l’espèce et MAX_EGGS sur un long récif nourri', () => {
    const world = fedReef(5);
    let max = 0;
    for (let period = 0; period < 6; period++) {
      for (let k = 0; k < SPAWN_TICKS; k++) {
        if (k % 600 === 0) {
          feedAll(world);
        }
        stepEggsInPlace(world, SIM_DT);
        world.tick += 1;
        // Les œufs du clown (larves qui quittent le bac) ne comptent pas dans le plafond de
        // l'espèce (#662, ADR 0146) : seuls les clowns adultes y sont bornés ; œufs et animaux
        // restent bornés par MAX_TOTAL_FISH et MAX_EGGS.
        const clowns = world.entities.filter((f) => f.species === 'clown').length;
        expect(clowns).toBeLessThanOrEqual(SPECIES.clown.maxPopulation);
        const eggs = (world.eggs ?? []).length;
        expect(eggs).toBeLessThanOrEqual(MAX_EGGS);
        expect(world.entities.length + eggs).toBeLessThanOrEqual(MAX_TOTAL_FISH);
        max = Math.max(max, clownEggs(world).length);
      }
    }
    expect(max).toBeGreaterThan(0);
  }, 60_000);
});
