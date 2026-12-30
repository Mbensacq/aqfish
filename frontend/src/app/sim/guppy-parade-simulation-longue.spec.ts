// Simulations longues de `guppy-parade.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { activeBehavior, boutRemaining, speciesBehavior, type BehaviorParams } from './behaviors';
import { SIM_DT } from './constants';
import { environmentWater } from './environment';
import { paradeSpot } from './guppy-parade';
import { SPECIES, type SpeciesId } from './species';
import { swimBounds, type SwimBounds } from './swimmer';
import { advanceInPlace, createWorld, feedInPlace } from './world';
import type { Entity, MutableWorld } from './world-types';

const PARADE = speciesBehavior('guppy') as BehaviorParams;
const GUPPY_LENGTH = SPECIES.guppy.bodyLength;

function bounds(species: SpeciesId = 'guppy'): SwimBounds {
  return swimBounds(SPECIES[species], environmentWater('tropical'));
}

/** Monde d'un guppy mâle (identifiant 0) et d'une femelle (1), repus, sans nourriture. */
function pair(seed: number): MutableWorld {
  const world = createWorld(seed, [{ species: 'guppy', count: 2 }]) as MutableWorld;
  for (const f of world.entities as Entity[]) {
    (f as { hunger: number }).hunger = 0;
  }
  return world;
}

function adults(world: MutableWorld, id: number) {
  const f = world.entities.find((e) => e.id === id)!;
  return { hunger: f.hunger, health: f.health };
}

describe('parade du guppy mâle (#1327) : dans le monde', () => {
  it('le mâle rejoint le flanc de la femelle pendant ses épisodes', () => {
    for (const seed of [1, 42, 777]) {
      const world = pair(seed);
      const spot = { x: 0, y: 0, z: 0 };
      let parading = 0;
      let close = 0;
      for (let i = 0; i < Math.round(120 / SIM_DT); i++) {
        advanceInPlace(world, 1);
        const m = world.entities.find((e) => e.id === 0)!;
        const her = world.entities.find((e) => e.id === 1)!;
        if (activeBehavior(m, seed, world.time, false, world.entities) !== 'parade') {
          continue;
        }
        parading++;
        paradeSpot(m, her, GUPPY_LENGTH, bounds(), spot);
        if (Math.hypot(m.x - spot.x, m.y - spot.y, m.z - spot.z) < 2 * GUPPY_LENGTH) {
          close++;
        }
      }
      expect(parading).toBeGreaterThan(0);
      expect(close / parading).toBeGreaterThan(0.5);
    }
  }, 30_000);

  it('aucun effet sur la faim, la santé ni la mise bas : comme sans partenaire', () => {
    for (const seed of [1, 42]) {
      const withPair = pair(seed);
      const maleAlone = pair(seed);
      maleAlone.entities = maleAlone.entities.filter((e) => e.id === 0);
      const femaleAlone = pair(seed);
      femaleAlone.entities = femaleAlone.entities.filter((e) => e.id === 1);
      const steps = Math.round(320 / SIM_DT);
      advanceInPlace(withPair, steps);
      advanceInPlace(maleAlone, steps);
      advanceInPlace(femaleAlone, steps);
      expect(adults(withPair, 0)).toEqual(adults(maleAlone, 0));
      expect(adults(withPair, 1)).toEqual(adults(femaleAlone, 1));
      const fry = (w: MutableWorld) => w.entities.filter((e) => e.growth !== undefined).length;
      expect(fry(withPair)).toBe(fry(femaleAlone));
      expect(fry(withPair)).toBeGreaterThan(0);
    }
  }, 60_000);

  it('la nourriture en vue garde la priorité sur la parade', () => {
    let checked = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const run = (feed: boolean) => {
        const world = pair(seed);
        // Premier pas où le mâle parade.
        while (
          activeBehavior(world.entities[0], seed, world.time, false, world.entities) !== 'parade'
        ) {
          advanceInPlace(world, 1);
        }
        const m = world.entities[0] as Entity & { hunger: number };
        m.hunger = 1;
        // Granulés lâchés juste au-dessus du mâle.
        const inView = feed && feedInPlace(world, m.x, m.z) > 0 && pelletsInView(world, m);
        const left = Math.floor(boutRemaining(PARADE, seed, 0, world.time) / SIM_DT) - 1;
        advanceInPlace(world, Math.min(Math.round(2 / SIM_DT), left));
        expect(boutRemaining(PARADE, seed, 0, world.time)).toBeGreaterThan(0);
        const after = world.entities[0];
        return { inView, y: after.y };
      };
      const fed = run(true);
      if (!fed.inView) {
        continue;
      }
      checked++;
      // Le mâle monte vers les granulés au lieu de rester au flanc de la femelle.
      expect(fed.y, `graine ${seed}`).toBeGreaterThan(run(false).y);
    }
    expect(checked).toBeGreaterThan(5);
  }, 30_000);
});

/** Vrai si un granulé du monde est à portée de perception du poisson `m`. */
function pelletsInView(world: MutableWorld, m: Entity): boolean {
  const reach = SPECIES.guppy.feeding.perceptionRadius;
  return world.food.some((p) => Math.hypot(p.x - m.x, p.y - m.y, p.z - m.z) < reach);
}
