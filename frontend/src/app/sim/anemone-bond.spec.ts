import { describe, expect, it } from 'vitest';

import { bondTarget, bondedSightObstacles, isLeashReturn } from './anemone-bond';
import { feederMealPoint } from './feeder-meal-point';
import { foodTarget, feedingBand } from './feeding';
import { environmentWater } from './environment';
import type { FoodPellet } from './food';
import { SPECIES } from './species';
import { advanceInPlace, cloneWorld, createDefaultWorld } from './world';
import { worldAnemoneHomes, worldFeatures } from './world-features';
import { boundsFor, groundFor } from './world-place-tables';

describe('obstacles qui cachent la nourriture au poisson-clown (#1343)', () => {
  it('récif, graines 1 à 10 : tous les obstacles sauf les pieds d’anémone', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const world = createDefaultWorld(seed, 'recif');
      const { anemones } = worldFeatures(world);
      const sight = bondedSightObstacles(world);
      expect(anemones.length).toBeGreaterThan(0);
      expect(sight).toHaveLength(world.obstacles.length - anemones.length);
      for (const a of anemones) {
        expect(sight.some((o) => o.shape === 'box' && o.x === a.x && o.z === a.z)).toBe(false);
      }
      // Rochers, coraux et décor restent.
      expect(world.obstacles.filter((o) => !sight.includes(o))).toHaveLength(anemones.length);
    }
  });

  it('calculé une fois par tableau d’obstacles', () => {
    const world = createDefaultWorld(6, 'recif');
    expect(bondedSightObstacles(world)).toBe(bondedSightObstacles(world));
    expect(bondedSightObstacles(cloneWorld(world))).toEqual(bondedSightObstacles(world));
  });

  it('bac sans anémone : les obstacles du bac, tels quels', () => {
    const world = createDefaultWorld(1);
    expect(bondedSightObstacles(world)).toBe(world.obstacles);
  });

  it('récif, graine 6 : la paillette posée au point du repas, cachée par l’anémone, ne l’est plus', () => {
    const world = createDefaultWorld(6, 'recif');
    const meal = feederMealPoint(world, groundFor(world));
    const bounds = boundsFor('clown', 'recif');
    const clown = world.entities.find((animal) => animal.species === 'clown')!;
    const hungry = { ...clown, hunger: 1, x: meal.x, y: bounds.hard.minY + 0.06, z: meal.z };
    // Paillette posée sur le sable (relevé au pas fin, graine 6, cycle 525 : y = 0,06).
    const pellet: FoodPellet = {
      id: 0,
      x: meal.x,
      y: 0.06,
      z: meal.z,
      vy: 0,
      age: 30,
      floatY: 0.58,
      floatTime: 5,
      restY: 0.06,
    };
    const band = feedingBand(SPECIES.clown.feeding, environmentWater('recif'));
    const out = { x: 0, y: 0, z: 0 };
    const args = [hungry, SPECIES.clown, [pellet], band, bounds.hard, out] as const;
    expect(foodTarget(...args, world.obstacles)).toBeNull();
    expect(foodTarget(...args, bondedSightObstacles(world))).not.toBeNull();
  });
});

describe('retour du poisson-clown vers son anémone (#1356)', () => {
  const bond = SPECIES.clown.anemone!;
  const home = { x: 0, z: 0, hoverY: 0.16, refugeY: 0.13 };
  const pellet = (age: number, x: number): FoodPellet => ({
    id: 0,
    x,
    y: 0.3,
    z: 0,
    vy: 0,
    age,
    floatY: 0.58,
    floatTime: 5,
    restY: 0.06,
  });
  const fishAt = (x: number) => ({
    ...createDefaultWorld(1, 'recif').entities[0]!,
    x,
    y: 0.16,
    z: 0,
  });

  it('au-delà de la laisse, sans nourriture : retour vers l’anémone', () => {
    const target = bondTarget(fishAt(bond.leashRadius + 0.01), bond, home, [], null);
    expect(target).toEqual({ x: 0, y: 0.16, z: 0 });
    expect(isLeashReturn(target)).toBe(true);
  });

  it('refuge pendant la chute, nourriture, nage libre ou sans anémone : pas un retour', () => {
    const far = fishAt(0.3);
    const refuge = bondTarget(far, bond, home, [pellet(1, 0.05)], null);
    expect(refuge).toEqual({ x: 0, y: 0.13, z: 0 });
    expect(isLeashReturn(refuge)).toBe(false);
    const food = { x: 0.1, y: 0.1, z: 0 };
    expect(isLeashReturn(bondTarget(far, bond, home, [], food))).toBe(false);
    expect(bondTarget(fishAt(0.01), bond, home, [], null)).toBeNull();
    expect(isLeashReturn(bondTarget(far, bond, null, [], null))).toBe(false);
    expect(isLeashReturn(null)).toBe(false);
  });

  // Graine 25 : les trois clowns, partis de l'autre côté d'un corail, restaient des jours nez
  // contre sa face (à 24 cm de l'anémone, faim à 1,00), l'évitement et le retour se contrant.
  it('récif, graine 25 : après 5 min, chaque clown est revenu à moins de 15 cm de son anémone', () => {
    const world = cloneWorld(createDefaultWorld(25, 'recif'));
    advanceInPlace(world, 5 * 60 * 60);
    const homes = worldAnemoneHomes(world);
    const clowns = world.entities.filter((animal) => animal.species === 'clown');
    expect(clowns).toHaveLength(3);
    for (const clown of clowns) {
      const nearest = Math.min(...homes.map((h) => Math.hypot(clown.x - h.x, clown.z - h.z)));
      expect(nearest).toBeLessThan(0.15);
    }
  }, 30_000);

  // Graine 25, après la première ration : un clown nez contre la face d'un bloc collé à la vitre
  // (x = 0,705), à 24 cm de l'anémone. Le bout de sa prospection, dans le bloc, était plus près
  // de la face de la vitre : l'obstacle le poussait vers la vitre, il restait des jours sur place.
  it('récif, graine 25 : le clown au contact d’un bloc collé à la vitre en repart vers son anémone', () => {
    const world = cloneWorld(createDefaultWorld(25, 'recif'));
    const clown = world.entities.filter((animal) => animal.species === 'clown')[2]!;
    Object.assign(clown, { x: 0.6633, y: 0.157, z: 0.1311, yaw: -1.57, pitch: 0, hunger: 0.5 });
    const home = worldAnemoneHomes(world)[0]!;
    const start = Math.hypot(clown.x - home.x, clown.z - home.z);
    expect(start).toBeGreaterThan(0.2);
    advanceInPlace(world, 60 * 60);
    expect(Math.hypot(clown.x - home.x, clown.z - home.z)).toBeLessThan(0.15);
  }, 30_000);
});
