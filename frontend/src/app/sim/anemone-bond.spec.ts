import { describe, expect, it } from 'vitest';

import { bondedSightObstacles } from './anemone-bond';
import { feederMealPoint } from './feeder-meal-point';
import { foodTarget, feedingBand } from './feeding';
import { environmentWater } from './environment';
import type { FoodPellet } from './food';
import { SPECIES } from './species';
import { cloneWorld, createDefaultWorld } from './world';
import { worldFeatures } from './world-features';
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
