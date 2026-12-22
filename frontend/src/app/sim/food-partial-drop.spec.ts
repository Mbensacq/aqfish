import { describe, expect, it } from 'vitest';

import {
  dropFoodInPlace,
  dropPelletsInPlace,
  FOOD_PER_DROP,
  MAX_FOOD,
  type DropGround,
  type FoodState,
} from './food';
import { waterVolume } from './tank';
import { cloneWorld, createDefaultWorld, feedInPlace } from './world';

/** Lâcher partiel du distributeur, ration comptée au granulé (#1333). */

const GROUND: DropGround = { water: waterVolume(), terrain: null };

function emptyState(): FoodState {
  return { seed: 42, decor: [], food: [], nextFoodId: 0 };
}

describe('sim/food : dépôt partiel (#1333)', () => {
  it('pellets granulés, mêmes positions que les premiers d’un dépôt entier', () => {
    const partial = emptyState();
    const whole = emptyState();
    expect(dropPelletsInPlace(partial, 0.1, -0.05, GROUND, 3)).toBe(3);
    expect(dropFoodInPlace(whole, 0.1, -0.05)).toBe(FOOD_PER_DROP);
    expect(partial.food).toEqual(whole.food.slice(0, 3));
    expect(partial.nextFoodId).toBe(3);
  });

  it('ramené à [0, FOOD_PER_DROP], partie entière ; nul ou invalide : rien', () => {
    for (const [pellets, expected] of [
      [9, FOOD_PER_DROP],
      [2.7, 2],
      [0, 0],
      [-1, 0],
      [Number.NaN, 0],
      [Number.POSITIVE_INFINITY, 0],
    ] as const) {
      const state = emptyState();
      expect(dropPelletsInPlace(state, 0, 0, GROUND, pellets)).toBe(expected);
      expect(state.food).toHaveLength(expected);
      expect(state.nextFoodId).toBe(expected);
    }
  });

  it('bac presque plein : seuls les granulés qui tiennent sous MAX_FOOD', () => {
    const state = emptyState();
    while (state.food.length < MAX_FOOD - 2) {
      dropPelletsInPlace(state, 0, 0, GROUND, 1);
    }
    expect(dropPelletsInPlace(state, 0, 0, GROUND, 4)).toBe(2);
    expect(state.food).toHaveLength(MAX_FOOD);
  });

  it('point invalide : RangeError ; hors du bac : rien', () => {
    expect(() => dropPelletsInPlace(emptyState(), Number.NaN, 0, GROUND, 3)).toThrow(RangeError);
    expect(dropPelletsInPlace(emptyState(), 10, 10, GROUND, 3)).toBe(0);
  });

  it('feedInPlace : dépôt partiel typé ; sans taille, FOOD_PER_DROP comme avant', () => {
    const world = cloneWorld(createDefaultWorld(1));
    expect(feedInPlace(world, 0, 0, 'granules-coulants', 2)).toBe(2);
    expect(world.food.map((pellet) => pellet.kind)).toEqual([
      'granules-coulants',
      'granules-coulants',
    ]);
    expect(feedInPlace(world, 0, 0)).toBe(FOOD_PER_DROP);
    expect(world.food).toHaveLength(2 + FOOD_PER_DROP);
  });
});
