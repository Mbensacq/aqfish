// Simulations longues de `food-decay.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { DEFAULT_DECOR } from './decor';
import { environmentWater } from './environment';
import {
  expiryAge,
  FOOD_GROUND_SECONDS,
  FOOD_PER_DROP,
  MAX_FOOD,
  pelletMass,
  type FoodPellet,
} from './food';
import { EATEN_FOOD_AMMONIA, FOOD_DECAY_AMMONIA } from './food-decay';
import { freshWater, waterLiters } from './water';
import {
  advanceTo,
  advanceToWithFeedings,
  createDefaultWorld,
  createWorld,
  feedInPlace,
} from './world';
import type { MutableWorld, World } from './world-types';

/**
 * Monde sans animaux ni filtre, lampe éteinte : l'ammoniaque n'y vient que de la nourriture et
 * y reste (sans lumière, les plantes du décor n'en absorbent pas, #821).
 */
function emptyWorldWithoutFilter(seed = 7): MutableWorld {
  const world = createWorld(seed, [], [], DEFAULT_DECOR) as MutableWorld;
  world.water = { ...freshWater('tropical'), filter: 0, lighting: 0 };
  return world;
}

function liters(world: World): number {
  return waterLiters(environmentWater(world.environment));
}

function massOf(food: readonly FoodPellet[]): number {
  return food.reduce((sum, pellet) => sum + pelletMass(pellet), 0);
}

// Délai de 30 s pour les tests qui avancent deux fois le bac par défaut (24 animaux) d'une
// minute : plus de 5 s sous la couverture de la CI.
describe('sim/world : nourriture non mangée (#638)', () => {
  it('ration mangée en entier : seulement l’ammoniaque des déchets (#798), rien ne pourrit', () => {
    // Poissons du bac par défaut affamés : ils mangent tout avant le délai.
    const start = createDefaultWorld(42) as MutableWorld;
    for (const fish of start.entities as unknown as { hunger: number }[]) {
      fish.hunger = 1;
    }
    // Lampe éteinte : les plantes n'absorbent pas d'azote (#821), le filtre le conserve.
    start.water = { ...start.water, lighting: 0 };
    const feedings = [{ time: 1, x: 0, z: 0 }];
    // Tout est mangé avant que le premier granulé posé n'ait pu se décomposer.
    const probe = emptyWorldWithoutFilter();
    feedInPlace(probe, 0, 0);
    const firstExpiry = 1 + Math.min(...probe.food.map(expiryAge));
    const eaten = advanceToWithFeedings(start, firstExpiry - 1, feedings);
    expect(eaten.nextFoodId).toBe(FOOD_PER_DROP);
    expect(eaten.food).toEqual([]);
    const end = firstExpiry + 5;
    const plain = advanceTo(start, end);
    const fed = advanceToWithFeedings(start, end, feedings);
    // Azote total (unités de jeu d'avant #793, conservé par le filtre) : la ration mangée
    // ajoute exactement la part des déchets, la moitié de ce qu'elle aurait donné en pourrissant.
    const nitrogen = (w: World): number =>
      w.water.ammonia / 0.5 + w.water.nitrite / 0.125 + w.water.nitrate;
    const extra = (EATEN_FOOD_AMMONIA * massOf(probe.food)) / liters(fed) / 0.5;
    expect(nitrogen(fed) - nitrogen(plain)).toBeCloseTo(extra, 9);
    expect(EATEN_FOOD_AMMONIA).toBe(FOOD_DECAY_AMMONIA / 2);
    expect(fed.water.ph).toBe(plain.water.ph);
  }, 30_000);

  it('filtre en marche : l’ammoniaque de la nourriture devient nitrites puis nitrates', () => {
    const world = createWorld(7, [], [], DEFAULT_DECOR) as MutableWorld;
    while (world.food.length < MAX_FOOD) {
      feedInPlace(world, 0, 0);
    }
    // Granulé seize fois plus lourd (#964) : quatre jours de jeu pour que le filtre convertisse.
    const later = advanceTo(world, FOOD_GROUND_SECONDS + 4 * 1200);
    expect(later.water.nitrate).toBeGreaterThan(0);
    expect(later.water.ammonia).toBeLessThan(0.1);
    // Délai explicite (#244, docs/PIEGES.md) : quatre jours de jeu au pas fin, lent en CI.
  }, 60_000);

  it('déterministe : même graine et mêmes dépôts, même eau ; sans dépôt, eau différente', () => {
    const feedings = [
      { time: 1, x: 0, z: 0 },
      { time: 2, x: 0.1, z: -0.05 },
      { time: 3, x: -0.2, z: 0.1 },
    ];
    const end = FOOD_GROUND_SECONDS + 60;
    const a = advanceToWithFeedings(createDefaultWorld(9), end, feedings);
    const b = advanceToWithFeedings(createDefaultWorld(9), end, feedings);
    expect(b.water).toEqual(a.water);
    expect(b.food).toEqual(a.food);
    const empty = emptyWorldWithoutFilter(9);
    const fed = advanceToWithFeedings(empty, end, feedings);
    expect(fed.water.ammonia).toBeGreaterThan(0);
    expect(advanceTo(empty, end).water.ammonia).toBe(0);
  }, 30_000);
});
