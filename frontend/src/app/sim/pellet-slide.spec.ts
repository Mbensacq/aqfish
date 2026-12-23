import { describe, expect, it } from 'vitest';

import { scenarioStartWorld } from './classroom-scenario';
import { DIET_SCENARIO } from './classroom-scenario-diet';
import { decorObstacles } from './decor';
import { FOOD_PER_DROP, FOOD_RADIUS, restHeightAt, type FoodPellet } from './food';
import {
  DECOR_CLEARANCE_HEIGHTS,
  DECOR_FOOD_CLEARANCE,
  DECOR_REST_TOLERANCE,
  PELLET_SLIDE_RINGS,
  PELLET_SLIDE_STEP,
  isBlockedByDecor,
  slideOffDecor,
  type RestSurface,
} from './pellet-slide';
import { obstacleDistance } from './obstacles';
import { SAND_THICKNESS } from './tank';
import { feedInPlace } from './world';

/**
 * Granulé tombé sur un rocher (#1344) : il glisse au sable libre le plus proche dès le dépôt,
 * hors de la forme de collision du décor.
 */

/** Surface d'essai : un « rocher » carré de demi-côté `half` et de hauteur `height` en (0, 0). */
function squareRock(
  half: number,
  height: number,
  accepts: (x: number, z: number) => boolean = () => true,
): RestSurface {
  const bare = SAND_THICKNESS + FOOD_RADIUS;
  return {
    restAt: (x, z) => (Math.abs(x) < half && Math.abs(z) < half ? bare + height : bare),
    bareAt: () => bare,
    clearAt: () => Infinity,
    accepts,
  };
}

describe('slideOffDecor (#1344)', () => {
  it('un point déjà libre reste où il est', () => {
    expect(slideOffDecor(squareRock(0.05, 0.1), 0.2, 0)).toEqual({ x: 0.2, z: 0 });
  });

  it('un décor plus bas que la tolérance ne fait pas glisser', () => {
    const low = squareRock(0.05, DECOR_REST_TOLERANCE);
    expect(isBlockedByDecor(low, 0, 0)).toBe(false);
    expect(slideOffDecor(low, 0, 0)).toEqual({ x: 0, z: 0 });
  });

  it('sur le rocher, le granulé glisse au bord libre le plus proche', () => {
    const rock = squareRock(0.05, 0.1);
    const point = slideOffDecor(rock, 0.03, 0);
    expect(point).not.toBeNull();
    expect(isBlockedByDecor(rock, point!.x, point!.z)).toBe(false);
    // Bord droit à 2 cm : premier cercle libre à 2 cm, vers +X.
    expect(point!.x).toBeCloseTo(0.05, 12);
    expect(point!.z).toBeCloseTo(0, 12);
  });

  it('il ne glisse jamais hors de l’eau acceptée', () => {
    const rock = squareRock(0.05, 0.1, (x) => x <= 0.04);
    const point = slideOffDecor(rock, 0.03, 0);
    expect(point).not.toBeNull();
    expect(point!.x).toBeLessThanOrEqual(0.04);
    expect(isBlockedByDecor(rock, point!.x, point!.z)).toBe(false);
  });

  it('sur le sable mais trop près de la forme de collision : bloqué, il s’en écarte', () => {
    const surface: RestSurface = {
      ...squareRock(0.05, 0),
      // Forme de collision : cylindre vertical de 5 cm de rayon, d'axe (0, 0).
      clearAt: (x, _y, z) => Math.hypot(x, z) - 0.05,
    };
    expect(isBlockedByDecor(surface, 0.06, 0)).toBe(true);
    const point = slideOffDecor(surface, 0.06, 0);
    expect(point).not.toBeNull();
    expect(Math.hypot(point!.x, point!.z)).toBeGreaterThanOrEqual(0.05 + DECOR_FOOD_CLEARANCE);
  });

  it('fond couvert de décor à portée : null, le granulé reste où il est tombé', () => {
    const reach = PELLET_SLIDE_RINGS * PELLET_SLIDE_STEP;
    expect(slideOffDecor(squareRock(reach + 0.01, 0.1), 0, 0)).toBeNull();
  });
});

/**
 * Les quatre points de la sonde de #1344, au bac de départ de « Chacun son régime » : avant le
 * correctif, les pastilles s'y posaient sur le dessus d'un rocher (2 à 10 cm au-dessus du
 * sable), hors de vue et hors d'atteinte des six otocinclus.
 */
const ROCK_POINTS: readonly (readonly [number, number])[] = [
  [-0.3, -0.1],
  [-0.15, -0.1],
  [0.3, 0],
  [0.3, 0.1],
];

describe('pastilles lâchées sur les rochers du bac tropical (#1344)', () => {
  it.each(ROCK_POINTS)('en (%s ; %s), le point visé est bien sur un rocher', (x, z) => {
    const world = scenarioStartWorld(DIET_SCENARIO);
    const onRock = restHeightAt(world.decor, x, z) - restHeightAt([], x, z);
    expect(onRock).toBeGreaterThan(DECOR_REST_TOLERANCE);
  });

  it.each(ROCK_POINTS)('en (%s ; %s), chaque pastille se pose sur le sable libre', (x, z) => {
    const world = scenarioStartWorld(DIET_SCENARIO);
    expect(feedInPlace(world, x, z, 'pastilles')).toBe(FOOD_PER_DROP);
    const pellets = world.food as readonly FoodPellet[];
    const rocks = decorObstacles(world.decor.filter((item) => item.kind !== 'plant'));
    const normal = { x: 0, y: 0, z: 0 };
    expect(pellets).toHaveLength(FOOD_PER_DROP);
    for (const pellet of pellets) {
      expect(pellet.restY - restHeightAt([], pellet.x, pellet.z)).toBeLessThanOrEqual(
        DECOR_REST_TOLERANCE,
      );
      // Hors de la forme de collision des rochers, à toutes les hauteurs vérifiées.
      for (const height of DECOR_CLEARANCE_HEIGHTS) {
        for (const rock of rocks) {
          const clear = obstacleDistance(rock, pellet.x, pellet.restY + height, pellet.z, normal);
          expect(clear).toBeGreaterThanOrEqual(DECOR_FOOD_CLEARANCE);
        }
      }
      // Glissement de quelques centimètres, pas à l'autre bout du bac.
      expect(Math.hypot(pellet.x - x, pellet.z - z)).toBeLessThan(0.15);
    }
  });
});
