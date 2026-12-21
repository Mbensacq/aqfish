// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { feedingLine, recommendedKinds } from './feeding-advice';
import { DIET_MATCH_SATIATION, kindSatiation } from './food-kind';
import { FOOD_KIND_INFO, FOOD_KINDS, type FoodKind } from './food-kind-catalog';
import { expiryAge, landingAge, type FoodPellet } from './food';
import { starvesWithoutFood } from './grazing';
import { parseWorld, serializeWorld } from './save';
import type { SpeciesId } from './species';
import { advanceInPlace, createWorld, feedInPlace, ticksFor } from './world';
import type { Entity, Mutable, MutableWorld } from './world-types';

/**
 * Nourriture des crevettes et des escargots (issue #959, partie B de #913) : famille spéciale
 * invertébrés, broutage des restes, pénurie et complément calcium.
 */

/** Délai des tests qui font vivre un bac plusieurs minutes simulées, en millisecondes. */
const LONG = 120_000;
/** Intervalle des rations, en secondes simulées. */
const PERIOD = 30;

interface Animal {
  readonly species: SpeciesId;
  readonly health: number;
  readonly hunger: number;
}

function animalsOf(world: MutableWorld, species: SpeciesId): Animal[] {
  return (world.entities as readonly Animal[]).filter((a) => a.species === species);
}

function meanOf(world: MutableWorld, species: SpeciesId, key: 'health' | 'hunger'): number {
  const animals = animalsOf(world, species);
  return animals.reduce((sum, a) => sum + a[key], 0) / animals.length;
}

/** Bac de `count` animaux de `species` seuls, sans algues ni nourriture (graine fixe). */
function tankOf(species: SpeciesId, count: number, seed = 7): MutableWorld {
  const world = createWorld(seed, count > 0 ? [{ species, count }] : []) as MutableWorld;
  expect(world.water.algae).toBeUndefined();
  // Animaux déjà affamés au maximum : la faim, recalée sur le jour de jeu (#964, ADR 0203),
  // mettrait plusieurs jours de jeu à y monter, trop long au pas fin.
  for (const animal of world.entities as Mutable<Entity>[]) {
    animal.hunger = 1;
  }
  return world;
}

/** Fait vivre `world` `minutes` minutes, avec un dépôt de `kind` toutes les `PERIOD` s. */
function liveFor(world: MutableWorld, minutes: number, kind?: FoodKind): void {
  for (let t = 0; t < minutes * 60; t += PERIOD) {
    if (kind !== undefined) {
      feedInPlace(world, 0, 0, kind);
    }
    advanceInPlace(world, ticksFor(PERIOD));
  }
}

describe('famille spéciale invertébrés (#959)', () => {
  it('nourriture pour crevettes et complément calcium : coulent aussitôt, au fond', () => {
    const info = (kind: FoodKind) => FOOD_KIND_INFO[kind];
    expect(FOOD_KINDS.filter((k) => info(k).family === 'invertebres')).toEqual([
      'crevettes',
      'calcium',
    ]);
    for (const kind of ['crevettes', 'calcium'] as const) {
      expect(info(kind).layer, kind).toBe('fond');
      expect(info(kind).floatsFirst, kind).toBe(false);
      expect(info(kind).sinkSpeed, kind).toBeGreaterThan(0);
    }
    // Le complément tient au fond plus longtemps que tout autre type.
    const pellet = (kind: FoodKind): FoodPellet => ({
      id: 0,
      x: 0,
      y: 0.3,
      z: 0,
      vy: 0,
      age: 0,
      floatY: 0.3,
      floatTime: 2,
      restY: 0.05,
      kind,
    });
    const calcium = pellet('calcium');
    for (const kind of FOOD_KINDS) {
      if (kind !== 'calcium') {
        expect(info('calcium').groundSeconds, kind).toBeGreaterThan(info(kind).groundSeconds);
      }
    }
    expect(expiryAge(calcium) - landingAge(calcium)).toBe(info('calcium').groundSeconds);
    // Le calcium nourrit l'escargot herbivore comme sa nourriture ; la crevette, omnivore, mange tout.
    expect(kindSatiation('herbivore', 'calcium')).toBe(DIET_MATCH_SATIATION);
    expect(kindSatiation('omnivore', 'crevettes')).toBe(kindSatiation('omnivore', 'paillettes'));
  });

  it('cartels : quoi donner aux crevettes et aux escargots, en une ligne, sans dosage imposé', () => {
    expect(recommendedKinds('cerise')).toEqual(['crevettes', 'pastilles']);
    expect(recommendedKinds('neritine')).toEqual(['pastilles', 'calcium']);
    expect(feedingLine('cerise')).toBe(
      'À donner : nourriture pour crevettes ou pastilles végétales, ce qui est mangé en deux minutes, deux à trois fois par semaine.',
    );
    expect(feedingLine('neritine')).toContain('complément calcium');
    expect(feedingLine('neritine')).not.toContain('\n');
  });
});

describe('pénurie et rétablissement (#959)', () => {
  it(
    'crevettes sans algues ni restes : elles maigrissent ; nourries pour crevettes : rétablies (même graine, même durée)',
    () => {
      expect(starvesWithoutFood('cerise')).toBe(true);
      const starved = tankOf('cerise', 6);
      liveFor(starved, 12);
      const fed = tankOf('cerise', 6);
      liveFor(fed, 12, 'crevettes');

      expect(meanOf(starved, 'cerise', 'hunger')).toBe(1);
      expect(meanOf(starved, 'cerise', 'health')).toBeLessThan(0.8);
      expect(meanOf(fed, 'cerise', 'hunger')).toBeLessThan(1);
      expect(meanOf(fed, 'cerise', 'health')).toBeGreaterThan(meanOf(starved, 'cerise', 'health'));

      // Les affaiblies se rétablissent dès qu'on leur donne de quoi manger.
      const weak = meanOf(starved, 'cerise', 'health');
      liveFor(starved, 12, 'crevettes');
      expect(meanOf(starved, 'cerise', 'health')).toBeGreaterThan(weak);
      expect(animalsOf(starved, 'cerise').every((c) => c.hunger < 1)).toBe(true);
    },
    LONG,
  );

  it(
    'néritines sans algues : affaiblies sans complément, nourries de calcium elles ne meurent pas de faim',
    () => {
      const without = tankOf('neritine', 2);
      liveFor(without, 14);
      const withCalcium = tankOf('neritine', 2);
      liveFor(withCalcium, 14, 'calcium');

      expect(meanOf(without, 'neritine', 'hunger')).toBe(1);
      expect(meanOf(without, 'neritine', 'health')).toBeLessThan(0.8);
      expect(animalsOf(withCalcium, 'neritine')).toHaveLength(2);
      expect(animalsOf(withCalcium, 'neritine').every((n) => n.hunger < 1)).toBe(true);
      expect(meanOf(withCalcium, 'neritine', 'health')).toBeGreaterThan(
        meanOf(without, 'neritine', 'health'),
      );
    },
    LONG,
  );
});

describe('broutage des restes (#959)', () => {
  it(
    'des restes au fond disparaissent plus vite avec des crevettes, et l’ammoniaque en dérive moins',
    () => {
      // Crevettes affamées (5 min sans rien), puis une ration trop forte de paillettes.
      const shrimps = tankOf('cerise', 8);
      const empty = tankOf('cerise', 0);
      for (const world of [shrimps, empty]) {
        advanceInPlace(world, ticksFor(300));
        for (let i = 0; i < 6; i++) {
          feedInPlace(world, -0.2 + 0.08 * i, 0, 'granules-coulants');
        }
      }
      const ammoniaBefore = shrimps.water.ammonia;
      const emptyBefore = empty.water.ammonia;
      advanceInPlace(shrimps, ticksFor(20));
      advanceInPlace(empty, ticksFor(20));
      expect(shrimps.food.length).toBeLessThan(empty.food.length);

      // Une fois les restes mangés ou pourris, l'eau des crevettes a moins reçu de la ration.
      advanceInPlace(shrimps, ticksFor(60));
      advanceInPlace(empty, ticksFor(60));
      expect(empty.food).toEqual([]);
      expect(shrimps.water.ammonia - ammoniaBefore).toBeLessThan(empty.water.ammonia - emptyBefore);
    },
    LONG,
  );

  it(
    'compétition : des corydoras, poissons de fond rapides, prennent la nourriture pour crevettes',
    () => {
      const mixed = createWorld(5, [
        { species: 'corydora', count: 4 },
        { species: 'cerise', count: 6 },
      ]) as MutableWorld;
      advanceInPlace(mixed, ticksFor(300));
      const before = meanOf(mixed, 'corydora', 'hunger');
      for (let i = 0; i < 4; i++) {
        feedInPlace(mixed, -0.1 + 0.07 * i, 0, 'crevettes');
      }
      advanceInPlace(mixed, ticksFor(30));
      expect(meanOf(mixed, 'corydora', 'hunger')).toBeLessThan(before);
    },
    LONG,
  );
});

describe('sauvegarde (#959)', () => {
  it('une ancienne sauvegarde se charge sans perte ; les nouveaux types sont relus', () => {
    const old = createWorld(3, [
      { species: 'cerise', count: 4 },
      { species: 'neritine', count: 2 },
    ]) as MutableWorld;
    feedInPlace(old, 0, 0, 'pastilles');
    advanceInPlace(old, ticksFor(1));
    const oldText = serializeWorld(old);
    expect(oldText).not.toContain('calcium');
    const reread = parseWorld(oldText);
    expect(reread.ok).toBe(true);
    if (reread.ok) {
      expect(reread.world.entities.map((e) => e.species)).toEqual(
        old.entities.map((e) => e.species),
      );
      expect(reread.world.food.map((p) => p.kind)).toEqual(old.food.map((p) => p.kind));
    }

    feedInPlace(old, 0.1, 0, 'calcium');
    feedInPlace(old, -0.1, 0, 'crevettes');
    advanceInPlace(old, ticksFor(1));
    const result = parseWorld(serializeWorld(old));
    expect(result.ok).toBe(true);
    if (result.ok) {
      const kinds = result.world.food.map((p) => p.kind);
      expect(kinds).toContain('calcium');
      expect(kinds).toContain('crevettes');
    }
  });
});
