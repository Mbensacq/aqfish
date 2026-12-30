// Simulations longues de `world-bubble-nest.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import {
  NEST_ABANDON_HUNGER,
  NEST_DISSOLVE_SECONDS,
  NEST_MAX_BUILD_SECONDS,
  NEST_MIN_BUILD_SECONDS,
  bubbleNestState,
  type BubbleNestState,
} from './bubble-nest';
import { hungerPerSecond } from './feeding';
import { SPECIES } from './species';
import { applySpeciesCountsInPlace } from './species-counts';
import { advance, cloneWorld, createDefaultWorld, setWorldCurrentInPlace } from './world';
import { readyNestWorldInPlace } from './world-bubble-nest';
import type { Entity, Mutable, MutableWorld, World } from './world-types';

/**
 * Délai des tests qui avancent le bac plusieurs minutes simulées : un runner de CI chargé, avec
 * la couverture, ralentit d'un facteur ~10 (`docs/PIEGES.md`, « Tests unitaires lourds »).
 */
const SIM_TIMEOUT_MS = 60_000;

/** Bac tropical avec deux gouramis nains seuls (ceux de la capture `nid=1`). */
function gouramiWorld(options: { ready?: boolean; gouramis?: number } = {}): MutableWorld {
  const world = createDefaultWorld(42, 'tropical') as MutableWorld;
  applySpeciesCountsInPlace(world, [
    { species: 'neon', count: 0 },
    { species: 'guppy', count: 0 },
    { species: 'corydora', count: 0 },
    { species: 'gourami', count: options.gouramis ?? 2 },
  ]);
  if (options.ready ?? true) {
    readyNestWorldInPlace(world);
  }
  return world;
}

/** États du nid relevés chaque seconde pendant `seconds` secondes, et le monde final. */
function timeline(start: World, seconds: number): { states: BubbleNestState[]; world: World } {
  const states: BubbleNestState[] = [];
  let world = start;
  for (let s = 0; s < seconds; s++) {
    world = advance(world, 60);
    states.push(bubbleNestState(world.bubbleNest));
  }
  return { states, world };
}

function gouramis(world: World): Entity[] {
  return world.entities.filter((fish) => fish.species === 'gourami');
}

describe('nid de bulles dans le bac', () => {
  it(
    'eau chaude, gourami rassasié : construction, achèvement en 1 à 3 min, abandon à la faim, puis absent',
    () => {
      const built = timeline(gouramiWorld(), NEST_MAX_BUILD_SECONDS + 10);
      // La faim, recalée sur le jour de jeu (#964, ADR 0203), mettrait une vingtaine de minutes
      // simulées à atteindre le seuil d'abandon : on la pose juste en dessous, nid achevé.
      const hungry = cloneWorld(built.world);
      for (const fish of gouramis(hungry) as Mutable<Entity>[]) {
        fish.hunger = NEST_ABANDON_HUNGER - 5 * hungerPerSecond(SPECIES.gourami);
      }
      const states = [...built.states, ...timeline(hungry, 120).states];
      expect(states[0]).toBe('construction');
      const done = states.indexOf('acheve');
      expect(done + 1).toBeGreaterThanOrEqual(NEST_MIN_BUILD_SECONDS);
      expect(done + 1).toBeLessThanOrEqual(NEST_MAX_BUILD_SECONDS + 1);
      const left = states.indexOf('abandonne');
      expect(left).toBeGreaterThan(done);
      const gone = states.indexOf('absent', left);
      expect(gone - left).toBeGreaterThanOrEqual(NEST_DISSOLVE_SECONDS - 1);
      expect(gone - left).toBeLessThanOrEqual(NEST_DISSOLVE_SECONDS + 1);
      // Ordre des états : jamais de retour en arrière.
      expect(states.slice(0, done).every((s) => s === 'construction')).toBe(true);
      expect(states.slice(done, left).every((s) => s === 'acheve')).toBe(true);
    },
    SIM_TIMEOUT_MS,
  );

  it(
    'jamais sans mâle adulte : femelles seules (identifiants impairs) ou alevins',
    () => {
      const females = gouramiWorld();
      let next = 1001;
      females.entities = females.entities.map((fish) =>
        fish.species === 'gourami' ? { ...fish, id: (next += 2) } : fish,
      );
      expect(timeline(females, 200).states.every((s) => s === 'absent')).toBe(true);
      const young = gouramiWorld();
      young.entities = young.entities.map((fish) =>
        fish.species === 'gourami' ? { ...fish, growth: 0 } : fish,
      );
      expect(timeline(young, 200).states.every((s) => s === 'absent')).toBe(true);
      expect(timeline(gouramiWorld({ gouramis: 0 }), 200).world.bubbleNest).toBeUndefined();
    },
    SIM_TIMEOUT_MS,
  );

  it(
    'jamais avec un courant fort ; défait si le courant forcit',
    () => {
      const strong = gouramiWorld();
      setWorldCurrentInPlace(strong, 'fort');
      expect(timeline(strong, 200).states.every((s) => s === 'absent')).toBe(true);
      const building = advance(gouramiWorld(), 30 * 60) as MutableWorld;
      expect(bubbleNestState(building.bubbleNest)).toBe('construction');
      setWorldCurrentInPlace(building, 'fort');
      expect(bubbleNestState(advance(building, 1).bubbleNest)).toBe('abandonne');
    },
    SIM_TIMEOUT_MS,
  );
});
