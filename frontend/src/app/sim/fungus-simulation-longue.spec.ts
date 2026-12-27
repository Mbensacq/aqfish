// Simulations longues de `fungus.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import type { EnvironmentId } from './environment';
import {
  FUNGUS_CURE_DAYS,
  FUNGUS_HEAL_SPEED,
  FUNGUS_MAX,
  FUNGUS_WEAK_HEALTH,
  stepFungusInPlace,
  type FungusSubject,
} from './fungus';
import { type SpeciesId } from './species';
import { VELVET_MAX } from './velvet';
import {
  advanceInPlace,
  cloneWorld,
  createDefaultWorld,
  createWorld,
  fungusWorldInPlace,
  treatWorldInPlace,
} from './world';
import type { Entity, Mutable, MutableWorld } from './world-types';

type Subject = FungusSubject & {
  health: number;
  ich?: number;
  finRot?: number;
  velvet?: number;
};

/** Animaux de test : identifiants consécutifs à partir de 0, santé pleine. */
function animals(species: readonly SpeciesId[], extra: Partial<Subject> = {}): Subject[] {
  return species.map((s, id) => ({ id, species: s, health: 1, ...extra }));
}

/** Progressions (`null` : sain), dans l'ordre des animaux. */
function progress(list: readonly { readonly fungus?: number }[]): (number | null)[] {
  return list.map((a) => a.fungus ?? null);
}

/** Fait avancer `list` de `steps` pas. */
function run(
  list: Subject[],
  steps: number,
  options: {
    environment?: EnvironmentId;
    seed?: number;
    treated?: boolean;
    clean?: boolean;
  } = {},
): number {
  const { environment = 'tropical', seed = 42, treated = false, clean = true } = options;
  let healed = 0;
  for (let tick = 1; tick <= steps; tick++) {
    healed += stepFungusInPlace(list, SIM_DT, environment, seed, tick, treated, clean);
  }
  return healed;
}

const neons = (count: number, extra: Partial<Subject> = {}): Subject[] =>
  animals(Array(count).fill('neon'), extra);

describe('stepFungusInPlace : apparition', () => {
  it('animaux sains en eau propre : aucun cas en 200 000 pas, toutes graines', () => {
    for (const seed of [1, 42, 0xffffffff]) {
      const list = neons(12);
      run(list, 200_000, { seed });
      expect(progress(list).every((p) => p === null)).toBe(true);
    }
  }, 30_000);
});

describe('stepFungusInPlace : maladie, traitement et guérison', () => {
  it('médicament en eau propre : recule et guérit en FUNGUS_CURE_DAYS jours au plus', () => {
    const list = neons(3, { fungus: FUNGUS_MAX });
    const steps = Math.ceil((FUNGUS_CURE_DAYS * DEFAULT_DAY_LENGTH_SECONDS) / SIM_DT) + 1;
    expect(run(list, steps / 2, { treated: true })).toBe(0);
    expect(list[0].fungus).toBeCloseTo(FUNGUS_MAX / 2, 0);
    expect(run(list, steps, { treated: true })).toBe(3);
    expect(progress(list)).toEqual([null, null, null]);
    expect(FUNGUS_HEAL_SPEED).toBeGreaterThan(0);
  }, 30_000);
});

describe('monde : champignons dans la boucle à pas fixe', () => {
  const tank = (seed = 42, count = 12): MutableWorld =>
    cloneWorld(createWorld(seed, [{ species: 'neon', count }]));

  it('bac par défaut : aucun cas tant que les animaux restent en forme', () => {
    const world = cloneWorld(createDefaultWorld(42));
    advanceInPlace(world, 15_000);
    expect(world.entities.every((f) => f.health >= FUNGUS_WEAK_HEALTH)).toBe(true);
    expect(world.entities.every((f) => f.fungus === undefined)).toBe(true);
  }, 60_000);

  it('bac par défaut jamais nourri : les animaux affaiblis par la faim finissent atteints', () => {
    const world = cloneWorld(createDefaultWorld(42));
    // Jeûne de plusieurs jours de jeu déjà passé (faim recalée sur le jour de jeu, #964) :
    // faim maximale dès le départ, comme le faisait la montée en secondes d'avant.
    for (const animal of world.entities as Mutable<Entity>[]) {
      animal.hunger = 1;
    }
    advanceInPlace(world, 36_000);
    const sick = world.entities.filter((f) => f.fungus !== undefined);
    expect(sick.length).toBeGreaterThan(0);
    expect(sick.every((f) => f.health < FUNGUS_WEAK_HEALTH)).toBe(true);
  }, 60_000);

  it('poissons blessés (velours) : des cas, identiques d’une exécution à l’autre', () => {
    const once = (): (number | null)[] => {
      const world = tank();
      for (const fish of world.entities) {
        (fish as { velvet?: number }).velvet = VELVET_MAX;
      }
      advanceInPlace(world, 36_000);
      return progress(world.entities);
    };
    const first = once();
    expect(first.some((p) => p !== null)).toBe(true);
    expect(once()).toEqual(first);
  }, 60_000);

  it('médicament en eau propre : guérison ; redosé tous les deux jours', () => {
    // Trois néons suffisent (tous malades, tous guéris) : 2,5 journées simulées à 12 néons
    // frôlaient le délai sur un runner chargé (#796).
    const world = tank(42, 3);
    fungusWorldInPlace(world);
    const outcome = treatWorldInPlace(world, 'medicament', 1);
    expect(outcome.ok).toBe(true);
    expect(outcome.ok && outcome.warning).toBeFalsy();
    const day = DEFAULT_DAY_LENGTH_SECONDS / SIM_DT;
    advanceInPlace(world, 1.5 * day);
    expect(world.entities.every((f) => f.fungus !== undefined)).toBe(true);
    expect(treatWorldInPlace(world, 'medicament', 1).ok).toBe(true);
    advanceInPlace(world, day);
    expect(world.entities.every((f) => f.fungus === undefined)).toBe(true);
  }, 60_000);
});
