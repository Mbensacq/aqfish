import { describe, expect, it } from 'vitest';

import { feederSpot } from './auto-feeder';
import { setCareModeInPlace } from './care-mode';
import { createDayClock, DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { environmentWater } from './environment';
import { feederFlakePoint } from './feeder-landing';
import {
  ANTICIPATION_HOVER_RADIUS,
  ANTICIPATION_SECONDS,
  anticipatesMeal,
  anticipationTargetInto,
  feedingAnticipation,
  mealAnticipationInto,
  secondsToNextRation,
  type MealAnticipation,
} from './feeding-anticipation';
import type { Vec3 } from './flocking';
import { SPECIES, type SpeciesId } from './species';
import { createFish, swimBounds, type Fish } from './swimmer';
import { advance, createWorld, setWorldFeederInPlace } from './world';
import { groundFor } from './world-place-tables';
import type { MutableWorld, World } from './world-types';

/** Horloge figée à `hour`, journée par défaut (20 minutes). */
const frozenAt = (hour: number) => createDayClock(hour, DEFAULT_DAY_LENGTH_SECONDS, true);
/** Heure figée 5 s simulées avant la ration de midi : facteur presque plein. */
const JUST_BEFORE_NOON = 11.9;

function meal(factor: number, x = 0, z = 0): MealAnticipation {
  return { factor, x, z };
}

function out(): Vec3 {
  return { x: 0, y: 0, z: 0 };
}

/** Poisson `species` d'identifiant `id`, posé en (x, z) au milieu de la hauteur d'eau. */
function fishAt(species: SpeciesId, id: number, x: number, z: number): Fish {
  const world = createWorld(1);
  const fish = createFish(1, id, species, swimBounds(SPECIES[species], environmentWater(world)));
  return { ...fish, x, z };
}

/** Bac tropical peuplé de `population`, avec (ou sans) distributeur à midi. */
function tank(
  population: readonly { species: SpeciesId; count: number }[],
  withFeeder: boolean,
  seed = 1,
): MutableWorld {
  const world = structuredClone(createWorld(seed, population)) as MutableWorld;
  if (withFeeder) {
    expect(setWorldFeederInPlace(world, [12])).toBe(true);
  }
  return world;
}

/** Distance horizontale moyenne des `species` de `world` au point d'arrivée des paillettes. */
function meanDistanceToSpot(world: World, species: SpeciesId): number {
  const spot = feederFlakePoint(world.decor, groundFor(world));
  const fishes = world.entities.filter((fish) => fish.species === species);
  const total = fishes.reduce((sum, f) => sum + Math.hypot(f.x - spot.x, f.z - spot.z), 0);
  return total / fishes.length;
}

describe('anticipation du repas au distributeur (#906)', () => {
  describe('facteur feedingAnticipation', () => {
    it('nul à l’ouverture de la fenêtre, plein à l’heure du repas (bornes incluses)', () => {
      expect(feedingAnticipation(1000 - ANTICIPATION_SECONDS, 1000)).toBe(0);
      expect(feedingAnticipation(1000, 1000)).toBe(1);
      expect(feedingAnticipation(1000 - ANTICIPATION_SECONDS / 2, 1000)).toBeCloseTo(0.5, 12);
    });

    it('nul hors de la fenêtre : trop tôt ou après la distribution', () => {
      expect(feedingAnticipation(1000 - ANTICIPATION_SECONDS - 0.001, 1000)).toBe(0);
      expect(feedingAnticipation(0, 1000)).toBe(0);
      expect(feedingAnticipation(1000.001, 1000)).toBe(0);
    });

    it('monte sans jamais redescendre dans la fenêtre', () => {
      let previous = 0;
      for (let t = 1000 - ANTICIPATION_SECONDS; t <= 1000; t += 1) {
        const factor = feedingAnticipation(t, 1000);
        expect(factor).toBeGreaterThanOrEqual(previous);
        expect(factor).toBeLessThanOrEqual(1);
        previous = factor;
      }
    });

    it('valeurs non finies ou fenêtre non positive : 0', () => {
      expect(feedingAnticipation(Number.NaN, 1000)).toBe(0);
      expect(feedingAnticipation(1000, Number.POSITIVE_INFINITY)).toBe(0);
      expect(feedingAnticipation(1000, 1000, 0)).toBe(0);
      expect(feedingAnticipation(1000, 1000, -5)).toBe(0);
      expect(feedingAnticipation(1000, 1000, Number.NaN)).toBe(0);
    });
  });

  describe('prochaine ration', () => {
    const day = DEFAULT_DAY_LENGTH_SECONDS;

    it('écart à la prochaine heure, en secondes simulées', () => {
      expect(secondsToNextRation(createDayClock(8, day), 0, [9])).toBeCloseTo(day / 24, 9);
      expect(secondsToNextRation(createDayClock(8, day), 0, [20, 10])).toBeCloseTo(day / 12, 9);
    });

    it('passage de minuit et heure atteinte', () => {
      expect(secondsToNextRation(createDayClock(23, day), 0, [1])).toBeCloseTo(day / 12, 9);
      expect(secondsToNextRation(createDayClock(9, day), 0, [9])).toBe(0);
      expect(secondsToNextRation(createDayClock(8, day), day / 24, [9])).toBeCloseTo(0, 9);
    });

    it('horloge figée : l’écart reste celui de l’heure figée', () => {
      const clock = frozenAt(8);
      expect(secondsToNextRation(clock, 500, [9])).toBeCloseTo(day / 24, 9);
    });
  });

  describe('attente dans le bac', () => {
    it('sans distributeur, sans horloge ou en mode décor : facteur nul', () => {
      const clock = frozenAt(JUST_BEFORE_NOON);
      expect(mealAnticipationInto(tank([], false), clock, meal(1)).factor).toBe(0);
      expect(mealAnticipationInto(tank([], true), null, meal(1)).factor).toBe(0);
      const decor = tank([], true);
      setCareModeInPlace(decor, 'decor');
      expect(mealAnticipationInto(decor, clock, meal(1)).factor).toBe(0);
    });

    it('juste avant la ration : facteur presque plein, point d’arrivée des paillettes (#1296, #1308)', () => {
      const world = tank([], true);
      const state = mealAnticipationInto(world, frozenAt(JUST_BEFORE_NOON), meal(0));
      const spot = feederFlakePoint(world.decor, groundFor(world));
      expect(state.factor).toBeGreaterThan(0.99);
      expect(state.factor).toBeLessThanOrEqual(1);
      expect(state.x).toBe(spot.x);
      expect(state.z).toBe(spot.z);
    });

    it('loin de la ration : facteur nul', () => {
      expect(mealAnticipationInto(tank([], true), frozenAt(9), meal(1)).factor).toBe(0);
    });
  });

  describe('espèces qui attendent', () => {
    it('poissons diurnes de surface : oui', () => {
      for (const species of ['neon', 'guppy', 'koi', 'tetra', 'platy'] as const) {
        expect(anticipatesMeal(species), species).toBe(true);
      }
    });

    it('fond, nocturnes, marcheurs, amphibies et poissons d’anémone : non', () => {
      for (const species of [
        'corydora',
        'kuhli',
        'ancistrus',
        'otocinclus',
        'axolotl',
        'grenouille',
        'clown',
      ] as const) {
        expect(anticipatesMeal(species), species).toBe(false);
      }
    });
  });

  describe('place sous le distributeur', () => {
    const world = createWorld(1);
    const water = environmentWater(world);
    const bounds = swimBounds(SPECIES.neon, water);
    const spot = feederSpot(water);

    it('facteur nul ou espèce qui n’attend pas : aucune place', () => {
      expect(anticipationTargetInto(fishAt('neon', 3, 0, 0), meal(0), bounds, out())).toBeNull();
      const cory = fishAt('corydora', 3, 0, 0);
      const corySpot = meal(1, spot.x, spot.z);
      expect(anticipationTargetInto(cory, corySpot, bounds, out())).toBeNull();
    });

    it('à l’heure : chaque poisson vise une place proche du point de chute, sous la surface', () => {
      for (let id = 0; id < 40; id++) {
        const target = anticipationTargetInto(
          fishAt('neon', id, 0.4, 0.2),
          meal(1, spot.x, spot.z),
          bounds,
          out(),
        );
        expect(target, `poisson ${id}`).not.toBeNull();
        const { hard } = bounds;
        expect(target!.x).toBeGreaterThanOrEqual(hard.minX);
        expect(target!.x).toBeLessThanOrEqual(hard.maxX);
        expect(target!.z).toBeGreaterThanOrEqual(hard.minZ);
        expect(target!.z).toBeLessThanOrEqual(hard.maxZ);
        expect(Math.hypot(target!.x - spot.x, target!.z - spot.z)).toBeLessThan(0.25);
        expect(target!.y).toBeGreaterThan((hard.minY + hard.maxY) / 2);
      }
    });

    it('le groupe se forme peu à peu : plus de poissons à mesure que l’heure approche', () => {
      const joined = (factor: number) =>
        Array.from({ length: 100 }, (_, id) => fishAt('neon', id, 0.4, 0.2)).filter((fish) =>
          anticipationTargetInto(fish, meal(factor, spot.x, spot.z), bounds, out()),
        ).length;
      expect(joined(0.1)).toBeLessThan(joined(0.5));
      expect(joined(0.5)).toBeLessThan(joined(1));
      expect(joined(1)).toBe(100);
    });

    it('déjà à sa place : nage libre dans le groupe', () => {
      const far = anticipationTargetInto(fishAt('neon', 5, 0.4, 0.2), meal(1), bounds, out());
      const near = fishAt('neon', 5, far!.x + ANTICIPATION_HOVER_RADIUS / 2, far!.z);
      expect(anticipationTargetInto(near, meal(1), bounds, out())).toBeNull();
    });

    it('bac trop étroit pour l’écart aux vitres : place au milieu', () => {
      const narrow = { ...bounds, hard: { ...bounds.hard, minX: 0, maxX: 0.1 } };
      const target = anticipationTargetInto(fishAt('neon', 1, 0.4, 0.2), meal(1), narrow, out());
      expect(target!.x).toBeCloseTo(0.05, 12);
    });
  });

  describe('dans le monde', () => {
    const population = [
      { species: 'neon', count: 15 },
      { species: 'guppy', count: 4 },
      { species: 'corydora', count: 4 },
    ] as const;
    const steps = 1200; // 20 s simulées
    /**
     * Bacs avec et sans distributeur après `steps` pas juste avant la ration, calculés une fois
     * par graine et partagés entre les tests (#952) : c'est le coût de ce fichier.
     */
    const runs = new Map<number, { readonly waiting: World; readonly free: World }>();
    const runFor = (seed: number) => {
      let run = runs.get(seed);
      if (run === undefined) {
        const clock = frozenAt(JUST_BEFORE_NOON);
        run = {
          waiting: advance(tank(population, true, seed), steps, clock),
          free: advance(tank(population, false, seed), steps, clock),
        };
        runs.set(seed, run);
      }
      return run;
    };

    // Délai explicite (#952) : trois graines × deux bacs × 1 200 pas, ~0,5 s en local mais
    // jusqu'à 5,6 s sur un runner chargé de la CI (`docs/PIEGES.md`, délai de 5 s de Vitest).
    it('juste avant la ration, néons et guppys se rassemblent sous le distributeur', () => {
      for (const seed of [1, 7, 42]) {
        const { waiting, free } = runFor(seed);
        for (const species of ['neon', 'guppy'] as const) {
          expect(meanDistanceToSpot(waiting, species), `${species}, graine ${seed}`).toBeLessThan(
            0.6 * meanDistanceToSpot(free, species),
          );
          expect(meanDistanceToSpot(waiting, species)).toBeLessThan(0.2);
        }
      }
    }, 30_000);

    it('les corydoras (fond, nocturnes) nagent exactement comme sans distributeur', () => {
      const { waiting, free } = runFor(1);
      const corydoras = (world: World) => world.entities.filter((f) => f.species === 'corydora');
      expect(corydoras(waiting)).toEqual(corydoras(free));
    });

    it('loin de l’heure du repas : nage identique à celle d’un bac sans distributeur', () => {
      const clock = createDayClock(8, DEFAULT_DAY_LENGTH_SECONDS);
      const withFeeder = advance(tank(population, true), 600, clock);
      const without = advance(tank(population, false), 600, clock);
      expect(withFeeder.entities).toEqual(without.entities);
    });

    it('le groupe ne viole pas l’espacement du banc : aucun néon collé à un autre sur 600 pas', () => {
      const clock = frozenAt(JUST_BEFORE_NOON);
      const { minDistance } = SPECIES.neon.schooling!;
      let world: World = advance(tank([{ species: 'neon', count: 25 }], true), steps, clock);
      let closest = Number.POSITIVE_INFINITY;
      for (let step = 0; step < 600; step++) {
        world = advance(world, 1, clock);
        const neons = world.entities;
        for (let i = 0; i < neons.length; i++) {
          for (let j = i + 1; j < neons.length; j++) {
            const a = neons[i];
            const b = neons[j];
            closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
          }
        }
      }
      expect(closest).toBeGreaterThan(0.9 * minDistance);
    });
  });
});
