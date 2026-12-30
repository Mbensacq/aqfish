// Simulations longues de `mortality.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { STARVING_HUNGER } from './wellbeing';
import { HEALTH_FLOOR } from './health-scale';
import { advanceInPlace, cloneWorld, createWorld, setWorldMortalityInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Bac de néons affamés au plancher dans une eau toxique : la mortalité y est maximale. */
function neglected(seed: number, count = 12): MutableWorld {
  const world = cloneWorld(createWorld(seed, [{ species: 'neon', count }]));
  for (const fish of world.entities as unknown as { hunger: number; health: number }[]) {
    fish.hunger = STARVING_HUNGER;
    fish.health = HEALTH_FLOOR;
  }
  (world.water as { ammonia: number }).ammonia = 8;
  return world;
}

describe('mortalité dans le monde', { timeout: 60_000 }, () => {
  it('option absente : aucun décès, même dans un bac négligé', () => {
    const world = neglected(3);
    advanceInPlace(world, 12_000);
    expect(world.entities).toHaveLength(12);
    expect(world.dead).toBeUndefined();
  });

  it('option active : un bac négligé perd des animaux, de façon déterministe', () => {
    const run = (seed: number): MutableWorld => {
      const world = neglected(seed);
      setWorldMortalityInPlace(world, true);
      advanceInPlace(world, 12_000);
      return world;
    };
    const a = run(11);
    expect(a.dead?.length ?? 0).toBeGreaterThan(0);
    expect(a.entities.length + (a.dead?.length ?? 0)).toBe(12);
    expect(run(11)).toEqual(a);
    const ids = (w: MutableWorld): number[] => (w.dead ?? []).map((body) => body.id);
    expect(ids(run(12))).not.toEqual(ids(a));
  });

  it('option active : un bac sain ne perd aucun animal', () => {
    const world = cloneWorld(createWorld(5, [{ species: 'neon', count: 12 }]));
    setWorldMortalityInPlace(world, true);
    advanceInPlace(world, 12_000);
    expect(world.entities).toHaveLength(12);
    expect(world.dead).toBeUndefined();
  });

  it('mode décor : aucun décès', () => {
    const world = neglected(11);
    world.careMode = 'decor';
    setWorldMortalityInPlace(world, true);
    advanceInPlace(world, 12_000);
    expect(world.dead).toBeUndefined();
  });
});
