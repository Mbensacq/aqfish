import { describe, expect, it } from 'vitest';
import {
  advanceEcosystemInPlace,
  ECOSYSTEM_STEP_SECONDS,
  ecosystemLiters,
  feedAnimalsInPlace,
  MEAN_PELLET_MASS,
} from './ecosystem-step';
import { environmentWater } from './environment';
import { PELLET_SATIATION } from './feeding';
import { EATEN_FOOD_AMMONIA } from './food-decay';
import { waterLiters } from './water';
import { cloneWorld, createDefaultWorld, createWorld } from './world';
import type { Entity, Mutable, MutableWorld } from './world-types';

function tropical(seed = 7): MutableWorld {
  return cloneWorld(createDefaultWorld(seed, 'tropical'));
}

function setHunger(world: MutableWorld, hunger: number): void {
  for (const animal of world.entities as Mutable<Entity>[]) {
    animal.hunger = hunger;
  }
}

describe('avance écosystème à gros pas (#799)', () => {
  it('même monde, même résultat, au bit près', () => {
    const a = tropical(11);
    const b = tropical(11);

    advanceEcosystemInPlace(a, 5000);
    advanceEcosystemInPlace(b, 5000);

    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('une graine différente ne change que ce qui dépend du tirage (eau identique)', () => {
    const a = tropical(1);
    const b = tropical(2);

    advanceEcosystemInPlace(a, 5000);
    advanceEcosystemInPlace(b, 5000);

    expect(a.water.nitrate).toBe(b.water.nitrate);
  });

  it('une durée nulle ne change rien', () => {
    const world = tropical();
    const before = JSON.stringify(world);

    advanceEcosystemInPlace(world, 0);

    expect(JSON.stringify(world)).toBe(before);
  });

  it('le dernier pas, plus court, finit la durée exactement', () => {
    const world = tropical();

    advanceEcosystemInPlace(world, 30 * ECOSYSTEM_STEP_SECONDS + 2);

    expect(world.time).toBe(30 * ECOSYSTEM_STEP_SECONDS + 2);
    expect(world.tick).toBe(0);
  });

  it('découper la durée en pas longs entiers ne change rien', () => {
    const once = tropical();
    const twice = tropical();

    advanceEcosystemInPlace(once, 2 * ECOSYSTEM_STEP_SECONDS * 10);
    advanceEcosystemInPlace(twice, ECOSYSTEM_STEP_SECONDS * 10);
    advanceEcosystemInPlace(twice, ECOSYSTEM_STEP_SECONDS * 10);

    expect(JSON.stringify(twice)).toBe(JSON.stringify(once));
  });

  it('en mode décor, seul le temps avance', () => {
    const world = tropical();
    world.careMode = 'decor';
    const water = JSON.stringify(world.water);
    const hunger = world.entities.map((animal) => animal.hunger);

    advanceEcosystemInPlace(world, 3600);

    expect(world.time).toBe(3600);
    expect(JSON.stringify(world.water)).toBe(water);
    expect(world.entities.map((animal) => animal.hunger)).toEqual(hunger);
  });

  it('un volume imposé plus petit concentre la pollution', () => {
    const large = tropical();
    const small = tropical();

    advanceEcosystemInPlace(large, 1200);
    advanceEcosystemInPlace(small, 1200, { liters: 30 });

    expect(small.water.nitrate).toBeGreaterThan(5 * large.water.nitrate);
  });

  it('un bac vide garde une eau sans azote', () => {
    const world = cloneWorld(createWorld(5, [], [], [], 'tropical'));

    advanceEcosystemInPlace(world, 10 * 1200);

    expect(world.water.ammonia).toBe(0);
    expect(world.water.nitrate).toBe(0);
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])('refuse la durée %s', (duration) => {
    const world = tropical();
    const before = JSON.stringify(world);

    expect(() => advanceEcosystemInPlace(world, duration)).toThrow(RangeError);
    expect(JSON.stringify(world)).toBe(before);
  });

  it.each([0, -60, Number.NaN])('refuse le pas %s', (stepSeconds) => {
    expect(() => advanceEcosystemInPlace(tropical(), 60, { stepSeconds })).toThrow(RangeError);
  });

  it.each([0, -10, Number.NaN, Number.POSITIVE_INFINITY])('refuse le volume %s', (liters) => {
    expect(() => advanceEcosystemInPlace(tropical(), 60, { liters })).toThrow(RangeError);
    expect(() => feedAnimalsInPlace(tropical(), liters)).toThrow(RangeError);
  });

  it('sans volume imposé, prend celui de la boîte d’eau du monde', () => {
    const world = tropical();

    expect(ecosystemLiters(world)).toBe(waterLiters(environmentWater(world)));
  });
});

describe('repas sans nage (#799)', () => {
  it('chaque animal affamé mange jusqu’à ne plus avoir faim, et l’eau reçoit l’ammoniaque des repas', () => {
    const world = cloneWorld(createWorld(5, [{ species: 'guppy', count: 2 }], [], [], 'tropical'));
    setHunger(world, 1);
    const liters = ecosystemLiters(world);

    const mass = feedAnimalsInPlace(world);

    // 1 → 0,75 → 0,5 → 0,25 : trois granulés chacun.
    expect(mass).toBeCloseTo(6 * MEAN_PELLET_MASS, 12);
    expect(world.entities.every((animal) => animal.hunger < PELLET_SATIATION + 0.05)).toBe(true);
    expect(world.water.ammonia).toBeCloseTo((EATEN_FOOD_AMMONIA * mass) / liters, 12);
  });

  it('un animal rassasié ne mange rien et l’eau ne change pas', () => {
    const world = tropical();
    setHunger(world, 0);

    expect(feedAnimalsInPlace(world)).toBe(0);
    expect(world.water.ammonia).toBe(0);
  });

  it('l’axolotl mange comme les poissons et l’eau reçoit l’ammoniaque de ses repas (#1411)', () => {
    const world = cloneWorld(createDefaultWorld(5, 'eaufroide'));
    setHunger(world, 1);
    const before = world.water.ammonia;
    const mass = feedAnimalsInPlace(world);
    // 1 → 0,75 → 0,5 → 0,25 : trois pastilles chacun.
    expect(mass).toBeCloseTo(3 * world.entities.length * MEAN_PELLET_MASS, 12);
    expect(world.entities.every((animal) => animal.hunger === PELLET_SATIATION)).toBe(true);
    expect(world.water.ammonia - before).toBeCloseTo(
      (EATEN_FOOD_AMMONIA * mass) / ecosystemLiters(world),
      12,
    );
  });

  it('les amphibiens ne mangent pas de granulés', () => {
    const world = cloneWorld(createDefaultWorld(5, 'paludarium'));
    setHunger(world, 1);

    expect(feedAnimalsInPlace(world)).toBe(0);
    expect(world.entities.every((animal) => animal.hunger === 1)).toBe(true);
  });

  it('la masse moyenne d’un granulé est celle des trois tailles tirées', () => {
    expect(MEAN_PELLET_MASS).toBeCloseTo((0.85 ** 3 + 1 + 1.15 ** 3) / 3, 12);
  });
});
