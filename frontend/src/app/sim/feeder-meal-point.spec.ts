import { describe, expect, it } from 'vitest';

import { FOOD_DROP_RADIUS } from './food';
import { feederFlakePoint } from './feeder-landing';
import { ANEMONE_MEAL_OFFSET, feederMealPoint } from './feeder-meal-point';
import { SPECIES } from './species';
import { cloneWorld, createDefaultWorld } from './world';
import { homeForRank, worldAnemoneHomes } from './world-features';
import { groundFor } from './world-place-tables';

/** Point d'arrivée du repas du distributeur près de l'anémone des clowns (#1333). */
describe('point d’arrivée du repas du distributeur (#1333)', () => {
  it('récif par défaut, graines 1 à 6 : à 4 cm de l’anémone du premier clown, vers le milieu', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const world = createDefaultWorld(seed, 'recif');
      const ground = groundFor(world);
      const home = homeForRank(worldAnemoneHomes(world), SPECIES.clown.anemone, 0)!;
      const { x, z } = feederMealPoint(world, ground);
      expect(Math.hypot(x - home.x, z - home.z)).toBeCloseTo(ANEMONE_MEAL_OFFSET, 12);
      // Plus près du milieu du bac que l'anémone.
      expect(Math.hypot(x, z)).toBeLessThan(Math.hypot(home.x, home.z));
      // Les clowns (perception 15 cm) voient le lâcher entier depuis leur anémone.
      expect(ANEMONE_MEAL_OFFSET + FOOD_DROP_RADIUS).toBeLessThan(
        SPECIES.clown.feeding.perceptionRadius,
      );
    }
  });

  it('avant #1333, les paillettes tombaient hors de portée des clowns (graines 2 et 3)', () => {
    for (const seed of [2, 3]) {
      const world = createDefaultWorld(seed, 'recif');
      const ground = groundFor(world);
      const home = homeForRank(worldAnemoneHomes(world), SPECIES.clown.anemone, 0)!;
      const old = feederFlakePoint(world.decor, ground);
      expect(Math.hypot(old.x - home.x, old.z - home.z)).toBeGreaterThan(
        SPECIES.clown.feeding.perceptionRadius,
      );
    }
  });

  it('sans poisson attaché : le point d’arrivée des paillettes, inchangé', () => {
    const tropical = createDefaultWorld(1);
    expect(feederMealPoint(tropical, groundFor(tropical))).toEqual(
      feederFlakePoint(tropical.decor, groundFor(tropical)),
    );
    const reef = cloneWorld(createDefaultWorld(1, 'recif'));
    reef.entities = reef.entities.filter((animal) => animal.species !== 'clown');
    expect(feederMealPoint(reef, groundFor(reef))).toEqual(
      feederFlakePoint(reef.decor, groundFor(reef)),
    );
  });

  it('anémone au milieu du bac : le point est son centre', () => {
    const world = cloneWorld(createDefaultWorld(1, 'recif'));
    const ground = groundFor(world);
    const { water } = ground;
    const home = homeForRank(worldAnemoneHomes(world), SPECIES.clown.anemone, 0)!;
    const shifted = {
      ...ground,
      water: {
        ...water,
        minX: home.x - 0.5,
        maxX: home.x + 0.5,
        minZ: home.z - 0.2,
        maxZ: home.z + 0.2,
      },
    };
    const point = feederMealPoint(world, shifted);
    expect(point.x).toBeCloseTo(home.x, 12);
    expect(point.z).toBeCloseTo(home.z, 12);
  });
});
