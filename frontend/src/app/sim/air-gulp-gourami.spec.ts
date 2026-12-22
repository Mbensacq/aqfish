import { airGulpNod, GULP_NOD, gulpsAir, SURFACE_TOUCH } from './air-gulp';
import { SIM_DT } from './constants';
import { environmentById, environmentWater } from './environment';
import { CORYDORA, GOURAMI, MIEL, SPECIES, type SpeciesId } from './species';
import { createFish, stepFish, swimBounds, type Fish } from './swimmer';
import { advanceInPlace, createWorld } from './world';
import { behaviorTargetInto, computeBehaviorTargets } from './world-behavior-targets';
import type { MutableWorld } from './world-types';

/**
 * Issue #1325 : les gouramis nain et miel (organe labyrinthe) montent régulièrement toucher la
 * surface pour respirer l'air, puis reprennent leur nage. Même excursion que le corydora
 * (`sim/air-gulp.ts`, #1324) ; le territoire du gourami nain attend la fin de l'excursion.
 * Mesures en temps simulé, graines fixes ; une simulation par graine (`beforeAll`).
 */

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** Deux graines seulement : job unitaire de la CI au bord de son délai (#1313). */
const SEEDS = [1, 3] as const;
const WATER = environmentWater('tropical');
const LABYRINTH: readonly SpeciesId[] = ['gourami', 'miel'];

interface Tally {
  started: number;
  surfaced: number;
}

/** Bac tropical décoré : deux gouramis nains, deux gouramis miel, quatre néons (intrus). */
function labyrinthWorld(seed: number): MutableWorld {
  return createWorld(
    seed,
    [
      { species: 'gourami', count: 2 },
      { species: 'miel', count: 2 },
      { species: 'neon', count: 4 },
    ],
    [],
    environmentById('tropical').decor,
    { environment: 'tropical' },
  ) as MutableWorld;
}

/** Excursions commencées et terminées, et celles qui ont touché la surface, par espèce. */
function tally(world: MutableWorld, seconds: number): Map<SpeciesId, Tally> {
  const out = new Map<SpeciesId, Tally>(LABYRINTH.map((id) => [id, { started: 0, surfaced: 0 }]));
  const open = new Map<number, boolean>();
  for (let i = 0; i < Math.round(seconds / SIM_DT); i++) {
    advanceInPlace(world, 1);
    for (const f of world.entities) {
      const t = out.get(f.species);
      if (t === undefined) {
        continue;
      }
      const top = swimBounds(SPECIES[f.species], WATER).hard.maxY - SURFACE_TOUCH;
      if (f.ascent > 0) {
        open.set(f.id, (open.get(f.id) ?? false) || f.y >= top);
      } else if (open.has(f.id)) {
        t.started += 1;
        t.surfaced += open.get(f.id) ? 1 : 0;
        open.delete(f.id);
      }
    }
  }
  return out;
}

describe('gouramis : montée à l’air jusqu’à la surface (#1325)', () => {
  const runs = new Map<number, Map<SpeciesId, Tally>>();

  // Deux bacs, 10 min simulées chacun.
  beforeAll(() => {
    for (const seed of SEEDS) {
      runs.set(seed, tally(labyrinthWorld(seed), 600));
    }
  }, 180_000);

  it('les gouramis nain et miel avalent de l’air, comme le corydora', () => {
    expect(gulpsAir(GOURAMI)).toBe(true);
    expect(gulpsAir(MIEL)).toBe(true);
  });

  it.each(SEEDS)(
    'graine %s, 10 min : chaque espèce monte au moins 4 fois, et 8 fois sur 10 au moins jusqu’à la surface',
    (seed) => {
      for (const species of LABYRINTH) {
        const { started, surfaced } = runs.get(seed)!.get(species)!;
        expect(started, species).toBeGreaterThanOrEqual(4);
        expect(surfaced / started, species).toBeGreaterThanOrEqual(0.8);
      }
    },
  );

  it('déterministe : même graine et même temps, même bac au bit près', () => {
    const a = labyrinthWorld(7);
    const b = labyrinthWorld(7);
    advanceInPlace(a, Math.round(40 / SIM_DT));
    advanceInPlace(b, Math.round(40 / SIM_DT));
    expect(b).toEqual(a);
  }, 60_000);
});

describe('gourami nain : un pas à la fois (#1325)', () => {
  const bounds = swimBounds(GOURAMI, WATER);
  const duration = GOURAMI.depth!.ascentDuration;

  function climbing(): Mutable<Fish> {
    const fish = structuredClone(createFish(5, 0, 'gourami', bounds)) as Mutable<Fish>;
    fish.ascent = duration;
    return fish;
  }

  it('touche la surface pendant la montée, puis redescend sous sa hauteur préférée', () => {
    const fish = climbing();
    let top = -Infinity;
    while (fish.ascent > 0) {
      stepFish(fish, SIM_DT, bounds);
      top = Math.max(top, fish.y);
    }
    expect(top).toBeGreaterThanOrEqual(bounds.hard.maxY - SURFACE_TOUCH);
    expect(top).toBeLessThanOrEqual(bounds.hard.maxY);
    expect(fish.y).toBeLessThanOrEqual(bounds.preferredMaxY);
  });

  it('la nourriture en vue garde la priorité : l’excursion s’arrête aussitôt', () => {
    const fish = climbing();
    stepFish(fish, SIM_DT, bounds, 0, 0, 0, [], { x: fish.x, y: fish.y, z: fish.z + 0.1 });
    expect(fish.ascent).toBe(0);
  });
});

describe('gourami nain : le territoire attend la fin de l’excursion (#1325)', () => {
  it('pendant la montée, aucun point visé de territoire ; ensuite, le retour au centre', () => {
    const world = labyrinthWorld(3);
    const gourami = world.entities.find((e) => e.species === 'gourami')! as Mutable<Fish>;
    // Loin de tout centre de territoire possible : contre la vitre de gauche, en surface.
    const hard = swimBounds(GOURAMI, WATER).hard;
    gourami.x = hard.minX;
    gourami.y = hard.maxY;
    const point = { x: 0, y: 0, z: 0 };
    const index = world.entities.indexOf(gourami);
    const boundsOf = (f: Fish) => swimBounds(SPECIES[f.species], WATER);

    gourami.ascent = GOURAMI.depth!.ascentDuration;
    expect(computeBehaviorTargets(world, world.entities, boundsOf)).toBe(true);
    expect(behaviorTargetInto(index, point)).toBeNull();

    gourami.ascent = 0;
    computeBehaviorTargets(world, world.entities, boundsOf);
    expect(behaviorTargetInto(index, point)).not.toBeNull();
  });
});

describe('geste de rendu de la montée à l’air (#1325)', () => {
  const climbing = { id: 3, ascent: GOURAMI.depth!.ascentDuration - 1 };
  const times = Array.from({ length: 40 }, (_, i) => i * 0.05);

  it('hochement museau vers le haut pendant la montée, borné par GULP_NOD', () => {
    const nods = times.map((t) => airGulpNod(GOURAMI, climbing, t, 1));
    expect(Math.max(...nods)).toBeGreaterThan(GULP_NOD / 2);
    for (const nod of nods) {
      expect(nod).toBeGreaterThanOrEqual(0);
      expect(nod).toBeLessThanOrEqual(GULP_NOD);
    }
  });

  it('« Réduire les mouvements » l’atténue (moitié) puis le coupe (0)', () => {
    for (const t of times) {
      const full = airGulpNod(MIEL, climbing, t, 1);
      expect(airGulpNod(MIEL, climbing, t, 0.5)).toBeCloseTo(full / 2, 12);
      expect(airGulpNod(MIEL, climbing, t, 0)).toBe(0);
    }
  });

  it('nul hors montée (descente, nage), et pour le corydora', () => {
    const half = GOURAMI.depth!.ascentDuration / 2;
    for (const t of times) {
      expect(airGulpNod(GOURAMI, { id: 3, ascent: half }, t, 1)).toBe(0);
      expect(airGulpNod(GOURAMI, { id: 3, ascent: 0 }, t, 1)).toBe(0);
      expect(airGulpNod(CORYDORA, { id: 3, ascent: 20 }, t, 1)).toBe(0);
    }
  });

  it('sans effet sur la simulation : le poisson lu n’est pas modifié', () => {
    const fish = Object.freeze({ ...climbing });
    expect(() => airGulpNod(GOURAMI, fish, 1, 1)).not.toThrow();
    expect(fish).toEqual(climbing);
  });
});
