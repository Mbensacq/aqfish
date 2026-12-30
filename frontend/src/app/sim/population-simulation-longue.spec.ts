// Simulations longues de `population.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { MAX_TOTAL_FISH, setPopulation, SPECIES_IDS } from './population';
import { CORYDORA, GUPPY, NEON, SPECIES, type SpeciesId } from './species';
import { waterVolume } from './tank';
import { advance, createDefaultWorld } from './world';
import type { World } from './world-types';

const of = (world: World, species: SpeciesId) =>
  world.entities.filter((e) => e.species === species);

describe('déterminisme', () => {
  it('ajouter ou retirer une autre espèce ne change pas la trajectoire des néons (à l’identique)', () => {
    const start = advance(createDefaultWorld(42), 300);
    const untouched = advance(start, 600);
    let changed = setPopulation(start, 'corydora', CORYDORA.maxPopulation);
    changed = setPopulation(changed, 'guppy', 0);
    changed = advance(changed, 300);
    changed = setPopulation(changed, 'guppy', GUPPY.maxPopulation);
    changed = advance(changed, 300);
    expect(of(changed, 'neon')).toEqual(of(untouched, 'neon'));
  }, 30_000);

  it('ajouter des néons ne change pas la trajectoire des guppys ni des corydoras', () => {
    const start = advance(createDefaultWorld(42), 300);
    const untouched = advance(start, 300);
    const changed = advance(setPopulation(start, 'neon', NEON.maxPopulation), 300);
    expect(of(changed, 'guppy')).toEqual(of(untouched, 'guppy'));
    expect(of(changed, 'corydora')).toEqual(of(untouched, 'corydora'));
  });

  it('population maximale : 600 pas sans sortir de l’eau', () => {
    let world: World = createDefaultWorld(42);
    for (const id of SPECIES_IDS) {
      world = setPopulation(world, id, SPECIES[id].maxPopulation);
    }
    expect(world.entities.length).toBe(MAX_TOTAL_FISH);
    world = advance(world, 600);
    const water = waterVolume();
    for (const fish of world.entities) {
      expect(fish.x).toBeGreaterThanOrEqual(water.minX);
      expect(fish.x).toBeLessThanOrEqual(water.maxX);
      expect(fish.y).toBeGreaterThanOrEqual(water.minY);
      expect(fish.y).toBeLessThanOrEqual(water.maxY);
    }
    // Délai explicite (docs/PIEGES.md, « délai Vitest ») : aucune borne de durée mesurée.
  }, 15_000);
});
