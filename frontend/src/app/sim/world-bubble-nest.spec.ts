// @vitest-environment node
import {
  NEST_ABANDON_HUNGER,
  NEST_DISSOLVE_SECONDS,
  NEST_MAX_BUILD_SECONDS,
  NEST_MIN_BUILD_SECONDS,
  bubbleNestState,
  type BubbleNest,
  type BubbleNestState,
} from './bubble-nest';
import { hungerPerSecond } from './feeding';
import { journalText, observeJournal, watchJournal } from './journal';
import { parseWorld, serializeWorld } from './save';
import { SPECIES } from './species';
import { applySpeciesCountsInPlace } from './species-counts';
import { advance, cloneWorld, createDefaultWorld, setWorldCurrentInPlace } from './world';
import {
  NEST_GUARD_RADIUS,
  NEST_GUARD_TURN_RATE,
  NEST_SAMPLE_CELSIUS,
  guardNestInPlace,
  readyNestWorldInPlace,
} from './world-bubble-nest';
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
    'le nid est bâti par un mâle (identifiant pair) au-dessous de lui, dans le bac',
    () => {
      const world = advance(gouramiWorld(), 600);
      const nest = world.bubbleNest!;
      expect(nest.builder % 2).toBe(0);
      expect(gouramis(world).some((fish) => fish.id === nest.builder)).toBe(true);
      expect(Math.abs(nest.x)).toBeLessThan(0.5);
      expect(Math.abs(nest.z)).toBeLessThan(0.25);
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

  it(
    'eau du bac tropical par défaut (24 °C) : pas assez chaude pour commencer',
    () => {
      const world = gouramiWorld({ ready: false });
      for (const fish of world.entities as Mutable<Entity>[]) {
        fish.hunger = 0;
      }
      expect(world.water.temperature).toBeLessThan(NEST_SAMPLE_CELSIUS);
      expect(timeline(world, 120).states.every((s) => s === 'absent')).toBe(true);
    },
    SIM_TIMEOUT_MS,
  );

  it(
    'sauvegardé et restauré : même nid, puis même évolution au bit près',
    () => {
      const building = advance(gouramiWorld(), 40 * 60);
      expect(bubbleNestState(building.bubbleNest)).toBe('construction');
      const parsed = parseWorld(serializeWorld(building));
      expect(parsed.ok).toBe(true);
      if (!parsed.ok) {
        return;
      }
      expect(parsed.world.bubbleNest).toEqual(building.bubbleNest);
      const later = (world: World) => JSON.stringify(advance(world, 120 * 60).bubbleNest);
      expect(later(parsed.world)).toBe(later(building));
      expect(serializeWorld(createDefaultWorld(42, 'tropical'))).not.toContain('bubbleNest');
    },
    SIM_TIMEOUT_MS,
  );

  it(
    'une sauvegarde au nid invalide est refusée avec un message précis',
    () => {
      const building = advance(gouramiWorld(), 40 * 60);
      const data = JSON.parse(serializeWorld(building)) as { bubbleNest: BubbleNest };
      const broken = (patch: Record<string, unknown>) =>
        parseWorld(JSON.stringify({ ...data, bubbleNest: { ...data.bubbleNest, ...patch } }));
      const cases: [Record<string, unknown>, string][] = [
        [{ phase: 'eclos' }, 'état inconnu'],
        [{ builder: -1 }, 'bâtisseur invalide'],
        [{ x: Number.NaN }, 'position invalide'],
        [{ buildSeconds: 10 }, 'durée de construction hors bornes'],
        [{ built: 1e6 }, 'construction hors de [0, durée]'],
        [{ since: -1 }, 'temps d’état invalide'],
      ];
      for (const [patch, message] of cases) {
        const result = broken(patch);
        expect(result.ok).toBe(false);
        expect(result.ok ? '' : result.error).toContain(message);
      }
      const notObject = parseWorld(JSON.stringify({ ...data, bubbleNest: 3 }));
      expect(notObject.ok ? '' : notObject.error).toContain('bubbleNest doit être un objet');
    },
    SIM_TIMEOUT_MS,
  );
});

describe('nid de bulles au journal', () => {
  it(
    'une ligne quand le nid est achevé, une seule ; rien au premier regard',
    () => {
      const start = advance(gouramiWorld(), 30 * 60);
      const watch = watchJournal(start);
      expect(observeJournal(watch, start)).toEqual([]);
      const done = advance(start, 90 * 60);
      expect(bubbleNestState(done.bubbleNest)).toBe('acheve');
      const entries = observeJournal(watch, done);
      expect(entries).toEqual([{ time: done.time, kind: 'nid', detail: 'gourami' }]);
      expect(journalText(entries[0]!)).toBe('Nid de bulles construit : Gourami nain');
      expect(observeJournal(watch, advance(done, 60))).toEqual([]);
      // Rechargement d'un bac au nid déjà achevé : rien de nouveau.
      const reloaded = watchJournal(done);
      expect(observeJournal(reloaded, advance(done, 60))).toEqual([]);
    },
    SIM_TIMEOUT_MS,
  );
});

describe('garde du nid par son bâtisseur', () => {
  const nest: BubbleNest = {
    builder: 4,
    x: 0,
    z: 0,
    phase: 'acheve',
    buildSeconds: 100,
    built: 100,
    since: 0,
  };
  const fishAt = (x: number, yaw: number, id = 4) =>
    ({ id, x, z: 0, yaw }) as unknown as Mutable<Entity>; // champs lus par la garde seulement

  it('loin du nid, le bâtisseur vire vers lui, borné par la vitesse de virage', () => {
    const fish = fishAt(0.3, 0); // dos au nid (cap +X, nid en −X)
    expect(guardNestInPlace(fish, nest, 0.1)).toBe(true);
    expect(Math.abs(fish.yaw)).toBeCloseTo(NEST_GUARD_TURN_RATE * 0.1, 10);
  });

  it('aucun effet près du nid, pour un autre poisson, sans nid ou nid abandonné', () => {
    const cases: [Mutable<Entity>, BubbleNest | undefined][] = [
      [fishAt(NEST_GUARD_RADIUS * 0.9, 1), nest],
      [fishAt(0.3, 1, 6), nest],
      [fishAt(0.3, 1), undefined],
      [fishAt(0.3, 1), { ...nest, phase: 'abandonne' }],
    ];
    for (const [fish, state] of cases) {
      expect(guardNestInPlace(fish, state, 0.1)).toBe(false);
      expect(fish.yaw).toBe(1);
    }
  });
});
