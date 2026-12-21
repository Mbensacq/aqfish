// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { rinseFilterInPlace } from './filter-rinse';
import { advanceEcosystemInPlace } from './ecosystem-step';
import {
  CLOGGED_FILTER_FLOOR,
  DECAYED_FOOD_DIRT_FACTOR,
  SPONGE_CLOGGED_ALERT,
  SPONGE_DIRT_BASE_PER_DAY,
  addFoodDirtInPlace,
  cloggingFactor,
  effectiveFilter,
  isSpongeClogged,
  stepSpongeDirtInPlace,
} from './sponge-clogging';
import { SIM_DT } from './constants';
import { copyWater, freshWater, stepWaterInPlace, type MutableWaterState } from './water';
import { createDefaultWorld } from './world';
import { stepWaterLifeInPlace } from './world-step-life';
import type { MutableWorld } from './world-types';

const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Eau d'un bac tropical au filtre mûr, éponge propre. */
function matureWater(): MutableWaterState {
  return copyWater(freshWater('tropical'));
}

/** Eau d'un bac tropical chargée en ammoniaque et nitrites, éponge encrassée de `dirt`. */
function loadedWater(dirt?: number): MutableWaterState {
  const water = matureWater();
  water.ammonia = 1;
  water.nitrite = 0.2;
  if (dirt !== undefined) {
    water.spongeDirt = dirt;
  }
  return water;
}

describe('encrassement de l’éponge : croissance (#1163)', () => {
  it('croît avec le temps, même sans animal (taux de fond)', () => {
    const water = matureWater();
    stepSpongeDirtInPlace(water, DAY, 0, 100);
    expect(water.spongeDirt).toBeCloseTo(1 - Math.exp(-SPONGE_DIRT_BASE_PER_DAY), 12);
  });

  it('croît plus vite avec plus d’animaux par litre', () => {
    const few = matureWater();
    const many = matureWater();
    const small = matureWater();
    stepSpongeDirtInPlace(few, DAY, 5, 100);
    stepSpongeDirtInPlace(many, DAY, 10, 100);
    stepSpongeDirtInPlace(small, DAY, 5, 50);
    expect(many.spongeDirt!).toBeGreaterThan(few.spongeDirt!);
    expect(small.spongeDirt).toBeCloseTo(many.spongeDirt!, 12);
  });

  it('croît avec la nourriture, d’autant plus qu’il y en a par litre', () => {
    const some = matureWater();
    const more = matureWater();
    const concentrated = matureWater();
    addFoodDirtInPlace(some, 50, 100);
    addFoodDirtInPlace(more, 100, 100);
    addFoodDirtInPlace(concentrated, 50, 50);
    expect(some.spongeDirt!).toBeGreaterThan(0);
    expect(more.spongeDirt!).toBeGreaterThan(some.spongeDirt!);
    expect(concentrated.spongeDirt).toBeCloseTo(more.spongeDirt!, 12);
  });

  it('pas fin du monde : la nourriture pourrie encrasse deux fois plus que la mangée', () => {
    const eaten = createDefaultWorld(1, 'tropical') as MutableWorld;
    const decayed = createDefaultWorld(1, 'tropical') as MutableWorld;
    const none = createDefaultWorld(1, 'tropical') as MutableWorld;
    stepWaterLifeInPlace(eaten, SIM_DT, 0, 2 * DECAYED_FOOD_DIRT_FACTOR);
    stepWaterLifeInPlace(decayed, SIM_DT, 2, 0);
    stepWaterLifeInPlace(none, SIM_DT, 0, 0);
    expect(eaten.water.spongeDirt!).toBeGreaterThan(none.water.spongeDirt!);
    expect(decayed.water.spongeDirt).toBeCloseTo(eaten.water.spongeDirt!, 12);
  });

  it('un pas long donne le même encrassement que les pas courts qui le composent', () => {
    const once = matureWater();
    const many = matureWater();
    stepSpongeDirtInPlace(once, 10 * DAY, 7, 100);
    for (let i = 0; i < 1000; i++) {
      stepSpongeDirtInPlace(many, DAY / 100, 7, 100);
    }
    expect(many.spongeDirt).toBeCloseTo(once.spongeDirt!, 10);
  });

  it.each([
    ['pas énorme', 1e9, 1e6, 1],
    ['charge extrême', DAY, 1e9, 1],
    ['pas minuscule', 1e-9, 1, 100],
  ])('reste dans [0, 1] : %s', (_name, dt, load, liters) => {
    const water = matureWater();
    stepSpongeDirtInPlace(water, dt, load, liters);
    expect(water.spongeDirt!).toBeGreaterThanOrEqual(0);
    expect(water.spongeDirt!).toBeLessThanOrEqual(1);
    addFoodDirtInPlace(water, 1e12, 1);
    expect(water.spongeDirt!).toBeLessThanOrEqual(1);
    stepSpongeDirtInPlace(water, dt, load, liters);
    expect(water.spongeDirt!).toBeLessThanOrEqual(1);
  });

  it('un encrassement hors bornes ou non fini est relu dans [0, 1] avant de croître', () => {
    for (const bad of [-3, 7, Number.NaN, Number.POSITIVE_INFINITY]) {
      const water = matureWater();
      water.spongeDirt = bad;
      stepSpongeDirtInPlace(water, DAY, 5, 100);
      expect(water.spongeDirt!).toBeGreaterThanOrEqual(0);
      expect(water.spongeDirt!).toBeLessThanOrEqual(1);
    }
  });

  it('sans filtre, pas d’éponge : rien ne change, le champ reste absent', () => {
    const water = matureWater();
    water.filter = 0;
    stepSpongeDirtInPlace(water, DAY, 5, 100);
    addFoodDirtInPlace(water, 100, 100);
    expect(water.spongeDirt).toBeUndefined();
  });

  it('nourriture nulle, négative ou volume invalide : rien ne change', () => {
    const water = matureWater();
    addFoodDirtInPlace(water, 0, 100);
    addFoodDirtInPlace(water, -5, 100);
    addFoodDirtInPlace(water, Number.NaN, 100);
    addFoodDirtInPlace(water, 5, 0);
    expect(water.spongeDirt).toBeUndefined();
  });

  it('le bac de départ s’encrasse avec les jours de jeu, le rinçage le remet à zéro', () => {
    const world = createDefaultWorld(1, 'tropical') as MutableWorld;
    advanceEcosystemInPlace(world, 10 * DAY);
    const tenDays = world.water.spongeDirt!;
    advanceEcosystemInPlace(world, 10 * DAY);
    expect(tenDays).toBeGreaterThan(0.05);
    expect(world.water.spongeDirt!).toBeGreaterThan(tenDays);
    const water = world.water as MutableWaterState;
    rinseFilterInPlace(water, 'bac');
    expect(water.spongeDirt).toBeUndefined();
    expect(water.filter).toBe(1);
  });

  it('le pas d’eau seul n’encrasse pas : l’éponge s’encrasse en fin des étapes de l’eau', () => {
    const water = matureWater();
    stepWaterInPlace(water, DAY, 5, 100, water.temperature);
    expect(water.spongeDirt).toBeUndefined();
  });
});

describe('encrassement de l’éponge : efficacité effective du filtre (#1163)', () => {
  it('facteur 1 à encrassement nul, plancher à encrassement 1, décroissant entre les deux', () => {
    expect(cloggingFactor(0)).toBe(1);
    expect(cloggingFactor(1)).toBe(CLOGGED_FILTER_FLOOR);
    let previous = cloggingFactor(0);
    for (let d = 0.1; d <= 1; d += 0.1) {
      const f = cloggingFactor(d);
      expect(f).toBeLessThan(previous);
      expect(f).toBeGreaterThanOrEqual(CLOGGED_FILTER_FLOOR);
      previous = f;
    }
  });

  it.each([
    [-1, 1],
    [5, CLOGGED_FILTER_FLOOR],
    [Number.NaN, 1],
  ])('encrassement %s relu dans [0, 1] : facteur %s', (dirt, factor) => {
    expect(cloggingFactor(dirt)).toBe(factor);
  });

  it('éponge propre (champ absent ou 0) : efficacité égale au filtre', () => {
    expect(effectiveFilter({ filter: 0.7 })).toBe(0.7);
    expect(effectiveFilter({ filter: 0.7, spongeDirt: 0 })).toBe(0.7);
    expect(effectiveFilter({ filter: 0.7, spongeDirt: 1 })).toBeCloseTo(
      0.7 * CLOGGED_FILTER_FLOOR,
      12,
    );
    expect(effectiveFilter({ filter: Number.NaN })).toBe(0);
  });

  it('à encrassement 0, le pas d’eau donne exactement les conversions d’une éponge propre', () => {
    const absent = loadedWater();
    const zero = loadedWater(0);
    stepWaterInPlace(absent, 60, 5, 100, absent.temperature);
    stepWaterInPlace(zero, 60, 5, 100, zero.temperature);
    expect(zero.ammonia).toBe(absent.ammonia);
    expect(zero.nitrite).toBe(absent.nitrite);
    expect(zero.nitrate).toBe(absent.nitrate);
  });

  it('une éponge encrassée convertit moins d’ammoniaque et de nitrites, jamais moins que le plancher', () => {
    const clean = loadedWater(0);
    const dirty = loadedWater(0.6);
    const clogged = loadedWater(1);
    const floor = loadedWater();
    floor.filter = CLOGGED_FILTER_FLOOR;
    for (const water of [clean, dirty, clogged, floor]) {
      stepWaterInPlace(water, 60, 0, 100, water.temperature);
    }
    expect(dirty.ammonia).toBeGreaterThan(clean.ammonia);
    expect(clogged.ammonia).toBeGreaterThan(dirty.ammonia);
    expect(dirty.nitrate).toBeLessThan(clean.nitrate);
    // Éponge bouchée : exactement un filtre réduit au plancher (même départ, même pas).
    expect(clogged.ammonia).toBe(floor.ammonia);
    expect(clogged.nitrate).toBe(floor.nitrate);
  });

  it('le filtre lui-même (bactéries) n’est pas touché par l’encrassement', () => {
    const water = loadedWater(1);
    stepWaterInPlace(water, DAY, 5, 100, water.temperature);
    expect(water.filter).toBe(1);
  });
});

describe('seuil d’alerte de l’éponge encrassée (#1164)', () => {
  it('prévient à partir du seuil compris, jamais en dessous', () => {
    expect(isSpongeClogged(0)).toBe(false);
    expect(isSpongeClogged(SPONGE_CLOGGED_ALERT - 1e-9)).toBe(false);
    expect(isSpongeClogged(SPONGE_CLOGGED_ALERT)).toBe(true);
    expect(isSpongeClogged(1)).toBe(true);
  });

  it('une valeur non finie n’est jamais rassurante', () => {
    expect(isSpongeClogged(Number.NaN)).toBe(true);
    expect(isSpongeClogged(Number.POSITIVE_INFINITY)).toBe(true);
  });

  it('au seuil, le filtre a perdu une part sensible de son efficacité, sans toucher le plancher', () => {
    const factor = cloggingFactor(SPONGE_CLOGGED_ALERT);
    expect(factor).toBeLessThan(0.7);
    expect(factor).toBeGreaterThan(CLOGGED_FILTER_FLOOR);
  });
});
