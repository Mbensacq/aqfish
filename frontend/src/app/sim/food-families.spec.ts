// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  DEFICIENCY_STEP,
  DEFICIENCY_STRESS,
  DEFICIENCY_THRESHOLD,
  deficiencyAfter,
  deficiencyHealthStress,
  eatForDeficiencyInPlace,
  isDeficiencyValue,
} from './food-deficiency';
import { feedingLine, isBottomFeeder, recommendedKinds } from './feeding-advice';
import { DIET_MISMATCH_SATIATION, dietOf, kindSatiation } from './food-kind';
import {
  FOOD_FAMILIES,
  FOOD_KINDS,
  FOOD_KIND_INFO,
  MAX_FOOD_SINK_SPEED,
  type FoodKind,
} from './food-kind-catalog';
import {
  FOOD_GROUND_SECONDS,
  FOOD_SINK_SPEED,
  expiryAge,
  floatSeconds,
  isLanded,
  landingAge,
  pelletMass,
  stepFoodInPlace,
  type FoodPellet,
} from './food';
import { parseWorld, serializeWorld } from './save';
import { SPECIES, type SpeciesId } from './species';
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

function pellet(kind?: FoodKind, id = 0): FoodPellet {
  const base = { id, x: 0, y: 0.3, z: 0, vy: 0, age: 0, floatY: 0.3, floatTime: 2, restY: 0.05 };
  return kind === undefined ? base : { ...base, kind };
}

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

describe('catalogue des familles (#943)', () => {
  it('chaque type a une famille, une couche, une chute et un cartel d’une ligne', () => {
    for (const kind of FOOD_KINDS) {
      const info = FOOD_KIND_INFO[kind];
      expect(FOOD_FAMILIES, kind).toContain(info.family);
      expect(['surface', 'colonne', 'fond'], kind).toContain(info.layer);
      expect(info.sinkSpeed, kind).toBeGreaterThanOrEqual(0);
      expect(info.groundSeconds, kind).toBeGreaterThan(0);
      expect(info.rotLoad, kind).toBeGreaterThanOrEqual(1);
      expect(info.cartel, kind).not.toContain('\n');
      expect(info.cartel.length, kind).toBeLessThan(100);
    }
    for (const family of FOOD_FAMILIES) {
      expect(
        FOOD_KINDS.some((k) => FOOD_KIND_INFO[k].family === family),
        family,
      ).toBe(true);
    }
    expect(MAX_FOOD_SINK_SPEED).toBe(
      Math.max(...FOOD_KINDS.map((k) => FOOD_KIND_INFO[k].sinkSpeed)),
    );
  });

  it('les paillettes gardent la chute d’avant (#892) : mêmes âges de pose et de pourriture', () => {
    const flake = pellet();
    expect(FOOD_KIND_INFO.paillettes.sinkSpeed).toBe(FOOD_SINK_SPEED);
    expect(FOOD_KIND_INFO.paillettes.groundSeconds).toBe(FOOD_GROUND_SECONDS);
    expect(floatSeconds(flake)).toBe(2);
    expect(landingAge(flake)).toBe(2 + 0.25 / FOOD_SINK_SPEED);
    expect(expiryAge(flake)).toBe(landingAge(flake) + FOOD_GROUND_SECONDS);
  });

  it('un granulé coulant coule aussitôt et se pose avant une paillette', () => {
    const sinking = pellet('granules-coulants');
    expect(floatSeconds(sinking)).toBe(0);
    expect(landingAge(sinking)).toBeLessThan(landingAge(pellet()));
    const food = [sinking];
    stepFoodInPlace(food, 0.5);
    expect(food[0].y).toBeLessThan(0.3);
    expect(food[0].vy).toBe(-FOOD_KIND_INFO['granules-coulants'].sinkSpeed);
  });

  it('un granulé flottant reste à la surface, ne se pose jamais, puis pourrit', () => {
    const floating = pellet('granules-flottants');
    expect(landingAge(floating)).toBe(Number.POSITIVE_INFINITY);
    const food = [floating];
    stepFoodInPlace(food, 10);
    expect(food[0].y).toBe(0.3);
    expect(food[0].vy).toBe(0);
    expect(isLanded(food[0])).toBe(false);
    const decayed = stepFoodInPlace(food, FOOD_KIND_INFO['granules-flottants'].groundSeconds);
    expect(food).toEqual([]);
    expect(decayed).toBe(pelletMass(floating));
  });

  it('les proies pourries chargent l’eau plus qu’une paillette de même taille', () => {
    const wormDecay = stepFoodInPlace([pellet('proies')], 1000);
    const flakeDecay = stepFoodInPlace([pellet()], 1000);
    expect(wormDecay).toBe(flakeDecay * FOOD_KIND_INFO.proies.rotLoad);
    expect(wormDecay).toBeGreaterThan(flakeDecay);
  });
});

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
  it('deficiencyAfter : monte avec l’inadapté, redescend avec l’adapté, bornée à [0, 1]', () => {
    expect(deficiencyAfter(undefined, 'herbivore', 'pastilles')).toBeUndefined();
    expect(deficiencyAfter(undefined, 'herbivore', 'paillettes')).toBeUndefined();
    expect(deficiencyAfter(undefined, 'omnivore', 'proies')).toBeUndefined();
    expect(deficiencyAfter(undefined, 'herbivore', 'proies')).toBe(DEFICIENCY_STEP);
    expect(deficiencyAfter(undefined, 'carnivore', 'spiruline')).toBe(DEFICIENCY_STEP);
    expect(deficiencyAfter(DEFICIENCY_STEP, 'herbivore', 'legumes')).toBe(0);
    expect(deficiencyAfter(0, 'herbivore', 'granules-coulants')).toBe(0);
    expect(deficiencyAfter(1, 'herbivore', 'daphnies')).toBe(1);
    expect(deficiencyAfter(Number.NaN, 'herbivore', 'artemias')).toBe(DEFICIENCY_STEP);
  });

  it('au seuil, la carence est une cause de souffrance ; en dessous, aucune', () => {
    expect(deficiencyHealthStress(undefined)).toBe(0);
    expect(deficiencyHealthStress(DEFICIENCY_THRESHOLD - 0.01)).toBe(0);
    expect(deficiencyHealthStress(DEFICIENCY_THRESHOLD)).toBe(DEFICIENCY_STRESS);
    const animal: { deficiency?: number } = {};
    eatForDeficiencyInPlace(animal, 'herbivore', 'pastilles');
    expect('deficiency' in animal).toBe(false);
    eatForDeficiencyInPlace(animal, 'herbivore', 'proies');
    expect(animal.deficiency).toBe(DEFICIENCY_STEP);
  });

  it('isDeficiencyValue n’accepte qu’un nombre fini dans [0, 1]', () => {
    expect(isDeficiencyValue(0)).toBe(true);
    expect(isDeficiencyValue(1)).toBe(true);
    expect(isDeficiencyValue(1.01)).toBe(false);
    expect(isDeficiencyValue(-0.1)).toBe(false);
    expect(isDeficiencyValue(Number.NaN)).toBe(false);
    expect(isDeficiencyValue('0.5')).toBe(false);
  });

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

describe('sauvegarde (#943)', () => {
  it('types nouveaux et carence relus ; une carence hors bornes est refusée', () => {
    const world = createWorld(3, [{ species: 'otocinclus', count: 2 }]) as MutableWorld;
    feedInPlace(world, 0, 0, 'granules-coulants');
    advanceInPlace(world, ticksFor(1));
    (world.entities[0] as { deficiency?: number }).deficiency = 0.4;
    const text = serializeWorld(world);
    const result = parseWorld(text);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.world.food.length).toBeGreaterThan(0);
      expect(result.world.food.map((p) => p.kind)).toEqual(world.food.map((p) => p.kind));
      expect((result.world.entities[0] as { deficiency?: number }).deficiency).toBe(0.4);
    }
    expect(parseWorld(text.replace('"deficiency":0.4', '"deficiency":3')).ok).toBe(false);
  });
});

describe('conseil de nourrissage des cartels (#943)', () => {
  it('poisson de fond : de quoi couler ; nageur de pleine eau : de quoi flotter', () => {
    expect(isBottomFeeder('corydora')).toBe(true);
    expect(recommendedKinds('corydora')[0]).toBe('granules-coulants');
    expect(isBottomFeeder('neon')).toBe(false);
    expect(recommendedKinds('neon')).toEqual(['paillettes', 'granules-flottants']);
    expect(recommendedKinds('otocinclus')).toEqual(['spiruline', 'pastilles']);
    expect(recommendedKinds('kuhli')).toEqual(['proies', 'granules-coulants']);
  });

  it('chaque espèce a une ligne « quoi et combien », adaptée à son régime', () => {
    for (const id of Object.keys(SPECIES) as SpeciesId[]) {
      const line = feedingLine(id);
      expect(line, id).toMatch(/^À donner : .+, ce qui est mangé en deux minutes, .+\.$/);
      expect(line, id).not.toContain('\n');
      for (const kind of recommendedKinds(id)) {
        expect(kindSatiation(dietOf(id), kind), `${id} ${kind}`).not.toBe(DIET_MISMATCH_SATIATION);
      }
    }
    expect(feedingLine('corydora')).toBe(
      'À donner : granulés coulants ou pastilles végétales, ce qui est mangé en deux minutes, une à deux fois par jour.',
    );
    expect(feedingLine('axolotl')).toContain('deux à trois fois par semaine');
  });
});
