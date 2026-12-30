// Simulations longues de `food-families.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';

import { DEFICIENCY_THRESHOLD } from './food-deficiency';
import { DIET_MISMATCH_SATIATION, kindSatiation } from './food-kind';
import { type FoodKind } from './food-kind-catalog';
import { type SpeciesId } from './species';
import { advanceInPlace, createWorld, feedInPlace, ticksFor } from './world';
import type { Entity, Mutable, MutableWorld } from './world-types';

/**
 * Familles de nourriture, compétition et carences (issue #943, ADR 0196) : où chaque type
 * reste dans l'eau, qui le mange, et ce que coûtent une nourriture inadaptée ou trop
 * abondante.
 */

/** Délai des tests qui font vivre un bac plusieurs minutes simulées, en millisecondes. */
const LONG = 120_000;
/** Intervalle des rations, en secondes simulées. */
const PERIOD = 30;

interface Animal {
  readonly species: SpeciesId;
  readonly health: number;
  readonly hunger: number;
  readonly deficiency?: number;
}

function animalsOf(world: MutableWorld, species: SpeciesId): Animal[] {
  return (world.entities as readonly Animal[]).filter((a) => a.species === species);
}

function meanHealth(world: MutableWorld, species: SpeciesId): number {
  const animals = animalsOf(world, species);
  return animals.reduce((sum, a) => sum + a.health, 0) / animals.length;
}

/** Nourrit `world` de `drops` dépôts de `kind` toutes les `PERIOD` s pendant `minutes`. */
function feedFor(
  world: MutableWorld,
  kind: FoodKind,
  minutes: number,
  drops = 1,
  beforeMeal?: (world: MutableWorld) => void,
): void {
  for (let t = 0; t < minutes * 60; t += PERIOD) {
    beforeMeal?.(world);
    for (let d = 0; d < drops; d++) {
      feedInPlace(world, 0.05 * d, 0, kind);
    }
    advanceInPlace(world, ticksFor(PERIOD));
  }
}

/**
 * Néons affamés (juste sous le maximum, qui les ferait souffrir) avant chaque dépôt : chaque
 * dépôt figure le repas d'un nouveau jour de jeu (faim recalée sur le jour de jeu, #964,
 * ADR 0203), où les nageurs rapides arrivent les premiers.
 */
function starveNeons(world: MutableWorld): void {
  for (const animal of world.entities as Mutable<Entity>[]) {
    if (animal.species === 'neon') {
      animal.hunger = 0.99;
    }
  }
}

/**
 * Bac de nageurs rapides (12 néons) et de quatre corydoras, poissons de fond, ceux-ci déjà
 * affamés au maximum : la faim, recalée sur le jour de jeu (#964, ADR 0203), mettrait plus d'un
 * jour de jeu à y monter, trop long au pas fin.
 */
function fastSwimmersAndCorydoras(): MutableWorld {
  const world = createWorld(5, [
    { species: 'neon', count: 12 },
    { species: 'corydora', count: 4 },
  ]) as MutableWorld;
  for (const animal of world.entities as Mutable<Entity>[]) {
    if (animal.species === 'corydora') {
      animal.hunger = 1;
    }
  }
  return world;
}

describe('compétition (#943)', () => {
  it(
    'corydoras nourris de flottant parmi des nageurs rapides : affaiblis ; avec des granulés coulants : rétablis',
    () => {
      const flakes = fastSwimmersAndCorydoras();
      feedFor(flakes, 'paillettes', 6, 1, starveNeons);
      const floating = fastSwimmersAndCorydoras();
      feedFor(floating, 'granules-flottants', 6, 1, starveNeons);
      // Les néons, rapides, prennent ce qui flotte : rien n'arrive au fond.
      expect(meanHealth(flakes, 'corydora')).toBeLessThan(0.75);
      expect(meanHealth(floating, 'corydora')).toBeLessThan(0.75);
      expect(meanHealth(floating, 'neon')).toBeGreaterThan(0.8);

      const weak = meanHealth(floating, 'corydora');
      // Ration double : les néons, affamés à leur tour, en prennent une part au passage.
      feedFor(floating, 'granules-coulants', 10, 2, starveNeons);
      expect(meanHealth(floating, 'corydora')).toBeGreaterThan(weak + 0.2);
      expect(animalsOf(floating, 'corydora').every((c) => c.hunger < 1)).toBe(true);
    },
    LONG,
  );
});

describe('carences (#943)', () => {
  it(
    'un herbivore nourri de proies seulement montre une carence ; nourri de végétaux, aucune',
    () => {
      const preys = createWorld(9, [{ species: 'otocinclus', count: 6 }]) as MutableWorld;
      feedFor(preys, 'proies', 10);
      const greens = createWorld(9, [{ species: 'otocinclus', count: 6 }]) as MutableWorld;
      feedFor(greens, 'pastilles', 10);

      const deficient = animalsOf(preys, 'otocinclus').filter(
        (a) => (a.deficiency ?? 0) >= DEFICIENCY_THRESHOLD,
      );
      expect(deficient.length).toBeGreaterThan(0);
      expect(meanHealth(preys, 'otocinclus')).toBeLessThan(meanHealth(greens, 'otocinclus'));
      expect(animalsOf(greens, 'otocinclus').every((a) => (a.deficiency ?? 0) === 0)).toBe(true);
      expect(kindSatiation('herbivore', 'proies')).toBe(DIET_MISMATCH_SATIATION);
    },
    LONG,
  );
});

describe('suralimentation (#943)', () => {
  it(
    'une suralimentation fait monter l’ammoniaque plus qu’une ration normale (même graine)',
    () => {
      const normal = createWorld(11, [{ species: 'neon', count: 6 }]) as MutableWorld;
      feedFor(normal, 'paillettes', 5, 1);
      const over = createWorld(11, [{ species: 'neon', count: 6 }]) as MutableWorld;
      feedFor(over, 'paillettes', 5, 6);
      expect(over.water.ammonia).toBeGreaterThan(normal.water.ammonia);
    },
    LONG,
  );
});
