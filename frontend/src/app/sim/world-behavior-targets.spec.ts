import { BURROW_CANDIDATES } from './behaviors';
import { burrowEntryOf } from './burrow-holds';
import { BURROW_REACH } from './burrow-watch';
import { boundsFor } from './world-place-tables';
import { advanceInPlace, cloneWorld, createWorld } from './world';
import { behaviorTargetInto, burrowInto, computeBehaviorTargets } from './world-behavior-targets';
import type { Entity, MutableWorld } from './world-types';

/** Récif d'un seul gobie, avancé jusqu'à ce qu'il se tienne à son terrier. */
function watchingWorld(): MutableWorld {
  const population = [{ species: 'gobie', count: 1 }] as const;
  const world = createWorld(25, population, [], [], 'recif') as MutableWorld;
  for (let s = 0; s < 300 && burrowEntryOf(world.entities[0]) === null; s++) {
    advanceInPlace(world, 60);
  }
  return world;
}

function boundsOf(world: MutableWorld) {
  return (fish: Entity) => boundsFor(fish.species, world);
}

describe('guet au terrier au pas du monde (#1389)', () => {
  it('la simulation expose l’entrée où le gobie se tient, celle de sa nage', () => {
    const world = watchingWorld();
    const fish = world.entities[0];
    const entry = burrowEntryOf(fish);
    expect(entry).not.toBeNull();
    expect(Math.hypot(fish.x - entry!.x, fish.z - entry!.z)).toBeLessThan(BURROW_REACH);
    computeBehaviorTargets(world, world.entities, boundsOf(world));
    expect(burrowInto(0)).toMatchObject({ ...entry });
    expect(behaviorTargetInto(0, { x: 0, y: 0, z: 0 })).toEqual({ ...entry });
  });

  it('terrier cherché une seule fois par pas : un parcours des obstacles par candidat', () => {
    const world = watchingWorld();
    let walks = 0;
    // Obstacles dont chaque parcours est compté (`clearAt`, un par candidat).
    const counted = new Proxy([...world.obstacles], {
      get(target, key, receiver) {
        walks += key === Symbol.iterator ? 1 : 0;
        return Reflect.get(target, key, receiver) as unknown;
      },
    });
    const probed = { ...world, obstacles: counted };
    // Premier calcul : centres tirés puis gardés (`cachedTerritoryHome`).
    computeBehaviorTargets(probed, probed.entities, boundsOf(world));
    walks = 0;
    computeBehaviorTargets(probed, probed.entities, boundsOf(world));
    expect(burrowInto(0)).not.toBeNull();
    expect(walks).toBeGreaterThan(0);
    expect(walks).toBeLessThanOrEqual(BURROW_CANDIDATES);
  });

  it('la nuit, le guet exposé s’efface au pas suivant', () => {
    const world = watchingWorld();
    computeBehaviorTargets(world, world.entities, boundsOf(world), 0);
    expect(burrowEntryOf(world.entities[0])).toBeNull();
    expect(burrowInto(0)).toBeNull();
  });

  it('un monde copié garde ses guets, sans rien ajouter à l’état', () => {
    const world = watchingWorld();
    const copy = cloneWorld(world);
    expect(burrowEntryOf(copy.entities[0])).toEqual(burrowEntryOf(world.entities[0]));
    expect(JSON.stringify(copy)).toBe(JSON.stringify(world));
  });
});
