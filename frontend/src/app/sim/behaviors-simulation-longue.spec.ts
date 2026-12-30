// Simulations longues de `behaviors.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { activeBehavior, TERRITORY_RADIUS, territoryHome } from './behaviors';
import { SIM_DT } from './constants';
import { environmentWater } from './environment';
import { SPECIES, type SpeciesId } from './species';
import { swimBounds, type SwimBounds } from './swimmer';
import { advanceInPlace, createWorld, feedInPlace } from './world';
import type { MutableWorld, World } from './world-types';
import { MAX_TOTAL_FISH } from './population';

function bounds(species: SpeciesId, env: 'tropical' | 'recif' = 'tropical'): SwimBounds {
  return swimBounds(SPECIES[species], environmentWater(env));
}

function runWorld(world: MutableWorld, steps: number, each: (w: World) => void): void {
  for (let i = 0; i < steps; i++) {
    advanceInPlace(world, 1);
    each(world);
  }
}

describe('comportements dans le monde (#427)', () => {
  it('broutage : collé à la vitre pendant l’épisode, plus loin hors épisode', () => {
    for (const seed of [1, 42, 777]) {
      const world = createWorld(seed, [
        { species: 'ancistrus', count: 2 },
        { species: 'otocinclus', count: 6 },
      ]) as MutableWorld;
      let inSum = 0;
      let inN = 0;
      let outSum = 0;
      let outN = 0;
      runWorld(world, Math.round(120 / SIM_DT), (w) => {
        for (const f of w.entities) {
          const b = bounds(f.species);
          const d = Math.min(
            f.x - b.hard.minX,
            b.hard.maxX - f.x,
            f.z - b.hard.minZ,
            b.hard.maxZ - f.z,
          );
          if (activeBehavior(f, w.seed, w.time, false) !== null) {
            inSum += d;
            inN++;
          } else {
            outSum += d;
            outN++;
          }
        }
      });
      expect(inN).toBeGreaterThan(0);
      expect(inSum / inN).toBeLessThan(0.025);
      expect(outSum / outN).toBeGreaterThan(2 * (inSum / inN));
    }
  }, 30_000);

  it('territoire : le gourami reste près de son centre, sans blesser ses voisins', () => {
    for (const seed of [1, 42, 777]) {
      const world = createWorld(seed, [
        { species: 'gourami', count: 2 },
        { species: 'neon', count: 10 },
      ]) as MutableWorld;
      // Repus au départ : seule une blessure due au comportement pourrait baisser la santé.
      for (const f of world.entities as unknown as { hunger: number }[]) {
        f.hunger = 0;
      }
      let near = 0;
      let n = 0;
      runWorld(world, Math.round(120 / SIM_DT), (w) => {
        for (const f of w.entities) {
          if (f.species !== 'gourami') {
            continue;
          }
          const home = territoryHome(w.seed, f.id, bounds('gourami'), w.obstacles, 0.04, {
            x: 0,
            y: 0,
            z: 0,
          })!;
          n++;
          if (Math.hypot(f.x - home.x, f.y - home.y, f.z - home.z) < 1.2 * TERRITORY_RADIUS) {
            near++;
          }
        }
      });
      expect(near / n).toBeGreaterThan(0.7);
      for (const f of world.entities) {
        expect(f.health).toBe(1);
      }
    }
  }, 30_000);

  it('déterminisme : même graine et mêmes actions, même monde', () => {
    const make = () => {
      const w = createWorld(11, [
        { species: 'corydora', count: 6 },
        { species: 'ancistrus', count: 1 },
        { species: 'gourami', count: 2 },
        { species: 'neon', count: 6 },
      ]) as MutableWorld;
      advanceInPlace(w, 300);
      feedInPlace(w, 0, 0);
      advanceInPlace(w, 2400);
      return JSON.stringify(w);
    };
    expect(make()).toBe(make());
  }, 30_000);

  it('bac vide et bac plein : aucun état invalide', () => {
    const empty = createWorld(1, []) as MutableWorld;
    advanceInPlace(empty, 120);
    expect(empty.entities.length).toBe(0);
    const each = Math.floor(MAX_TOTAL_FISH / 5);
    const full = createWorld(2, [
      { species: 'corydora', count: each },
      { species: 'ancistrus', count: each },
      { species: 'otocinclus', count: each },
      { species: 'gourami', count: each },
      { species: 'neon', count: MAX_TOTAL_FISH - 4 * each },
    ]) as MutableWorld;
    feedInPlace(full, 0, 0);
    advanceInPlace(full, 1200);
    const water = environmentWater('tropical');
    for (const f of full.entities) {
      expect(Number.isFinite(f.x + f.y + f.z + f.yaw + f.pitch)).toBe(true);
      expect(f.y).toBeGreaterThanOrEqual(water.minY);
      expect(f.y).toBeLessThanOrEqual(water.maxY);
    }
  }, 30_000);
});
