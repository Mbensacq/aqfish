// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { placeDimensions } from './environment';
import { plannedAnimals, plannedPlace, plannedWorld } from './planned-tank';
import { realWaterLiters } from './tank-water-volume';

describe('bac envisagé en monde du simulateur (#996)', () => {
  it('tropical de 120 L : dimensions mises à l’échelle, volume brut proche de 120 L', () => {
    const place = plannedPlace('tropical', 120);
    const { width, height, depth } = placeDimensions(place);

    expect(width * height * depth * 1000).toBeGreaterThan(110);
    expect(width * height * depth * 1000).toBeLessThan(130);
  });

  it('volume énorme : dimensions bornées à celles du milieu', () => {
    const huge = placeDimensions(plannedPlace('tropical', 1e9));
    const big = placeDimensions(plannedPlace('tropical', 1e12));

    expect(huge).toEqual(big);
  });

  it.each(['bassin', 'recif', 'paludarium'] as const)(
    '« %s » (volume fixe) : le bac du milieu tel quel',
    (environment) => {
      expect(plannedPlace(environment, 120)).toBe(environment);
    },
  );

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'volume %s : le bac du milieu tel quel',
    (liters) => {
      expect(plannedPlace('tropical', liters)).toBe('tropical');
    },
  );

  it('animaux : effectifs invalides ignorés, doublons cumulés, espèces inconnues écartées', () => {
    const animals = plannedAnimals([
      { species: 'neon', count: 3 },
      { species: 'neon', count: 2.7 },
      { species: 'guppy', count: 0 },
      { species: 'guppy', count: Number.NaN },
      { species: 'inconnu' as never, count: 4 },
    ]);

    expect(animals).toEqual([{ species: 'neon', count: 5 }]);
  });

  it('monde : animaux et une plante par espèce choisie (doublons ignorés), déterministe', () => {
    const plan = {
      liters: 80,
      environment: 'tropical' as const,
      animals: [{ species: 'neon' as const, count: 6 }],
      plants: ['anubias-nana', 'anubias-nana', 'fougere-java'] as const,
    };

    const world = plannedWorld({ ...plan, plants: [...plan.plants] });

    expect(world.entities).toHaveLength(6);
    expect(world.decor.map((d) => d.species)).toEqual(['anubias-nana', 'fougere-java']);
    expect(plannedWorld({ ...plan, plants: [...plan.plants] })).toEqual(world);
    expect(realWaterLiters(world)).toBeGreaterThan(60);
  });

  it('monde sans animaux sur demande', () => {
    const world = plannedWorld(
      { liters: 60, environment: 'tropical', animals: [{ species: 'neon', count: 6 }], plants: [] },
      { withAnimals: false },
    );

    expect(world.entities).toHaveLength(0);
  });
});
