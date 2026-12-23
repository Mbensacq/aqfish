import { SURFACE_TOUCH } from './air-gulp';
import { SIM_DT } from './constants';
import { environmentById, environmentWater } from './environment';
import { eatMassInPlace, type MutableFeeder } from './feeding';
import type { FoodPellet } from './food';
import { GOURAMI, SPECIES } from './species';
import {
  forgetSurfaceRipplesInPlace,
  GULP_TOUCH_MARGIN,
  noteSurfaceTouchInPlace,
  pelletAtSurface,
  SURFACE_RIPPLE_CAPACITY,
  SURFACE_RIPPLE_SECONDS,
  surfaceRippleActive,
  touchedSurfaceOnGulp,
  type SurfaceRippleHolder,
} from './surface-ripples';
import { swimBounds } from './swimmer';
import { advanceInPlace, createWorld } from './world';
import type { Entity, Mutable, MutableWorld } from './world-types';

/**
 * Issue #1326 : un rond bref à la surface quand un animal la touche (montée pour respirer,
 * granulé gobé encore à flot). État transitoire, borné, sans effet sur le reste du monde.
 */

function holder(time = 0): Mutable<SurfaceRippleHolder> {
  return { time };
}

/** Granulé à flot en (x, y, z) ; `sunk` : déjà coulé sous son altitude de flottaison. */
function pellet(x: number, y: number, z: number, sunk = false): FoodPellet {
  return { id: 0, x, y, z, vy: 0, age: 0, floatY: sunk ? y + 0.1 : y, floatTime: 2, restY: 0 };
}

const WATER = environmentWater('tropical');
const OPEN_BAND = { minY: -Infinity, maxY: Infinity };
const OPEN_BOX = {
  minX: -Infinity,
  maxX: Infinity,
  minY: -Infinity,
  maxY: Infinity,
  minZ: -Infinity,
  maxZ: Infinity,
};

/** Bac tropical avec un seul gourami nain. */
function gouramiWorld(): MutableWorld {
  return createWorld(1, [{ species: 'gourami', count: 1 }], [], environmentById('tropical').decor, {
    environment: 'tropical',
  }) as MutableWorld;
}

describe('sim/surface-ripples : état des ronds (#1326)', () => {
  it('un contact note un rond au point touché, à l’instant du monde', () => {
    const world = holder(12.5);
    noteSurfaceTouchInPlace(world, 0.1, -0.2);
    expect(world.surfaceRipples).toEqual([{ x: 0.1, z: -0.2, at: 12.5 }]);
  });

  it('un point non fini ne note rien', () => {
    const world = holder();
    noteSurfaceTouchInPlace(world, Number.NaN, 0);
    noteSurfaceTouchInPlace(world, 0, Infinity);
    expect(world.surfaceRipples).toBeUndefined();
  });

  it('nombre de ronds borné : au-delà de la capacité, le plus ancien laisse sa place', () => {
    const world = holder();
    for (let i = 0; i < SURFACE_RIPPLE_CAPACITY + 3; i++) {
      noteSurfaceTouchInPlace(world, i, 0);
    }
    expect(world.surfaceRipples).toHaveLength(SURFACE_RIPPLE_CAPACITY);
    expect(world.surfaceRipples?.[0].x).toBe(3);
    expect(world.surfaceRipples?.at(-1)?.x).toBe(SURFACE_RIPPLE_CAPACITY + 2);
  });

  it('le tableau des ronds est réutilisé d’un contact à l’autre (aucune copie)', () => {
    const world = holder();
    noteSurfaceTouchInPlace(world, 0, 0);
    const array = world.surfaceRipples;
    for (let i = 0; i < 2 * SURFACE_RIPPLE_CAPACITY; i++) {
      noteSurfaceTouchInPlace(world, i, 0);
    }
    expect(world.surfaceRipples).toBe(array);
  });

  it('un rond s’efface après sa durée ; l’état disparaît avec le dernier', () => {
    const world = holder(0);
    noteSurfaceTouchInPlace(world, 0, 0);
    world.time = 0.5 * SURFACE_RIPPLE_SECONDS;
    noteSurfaceTouchInPlace(world, 1, 0);
    world.time = SURFACE_RIPPLE_SECONDS;
    forgetSurfaceRipplesInPlace(world);
    expect(world.surfaceRipples?.map((r) => r.x)).toEqual([1]);
    world.time = 2 * SURFACE_RIPPLE_SECONDS;
    forgetSurfaceRipplesInPlace(world);
    expect(world.surfaceRipples).toBeUndefined();
    forgetSurfaceRipplesInPlace(world);
    expect(world.surfaceRipples).toBeUndefined();
  });

  it('actif de sa naissance à sa durée exclue, jamais avant', () => {
    expect(surfaceRippleActive({ at: 1 }, 1)).toBe(true);
    expect(surfaceRippleActive({ at: 1 }, 1 + SURFACE_RIPPLE_SECONDS - 1e-9)).toBe(true);
    expect(surfaceRippleActive({ at: 0 }, SURFACE_RIPPLE_SECONDS)).toBe(false);
    expect(surfaceRippleActive({ at: 1 }, 1 + SURFACE_RIPPLE_SECONDS + 1e-9)).toBe(false);
    expect(surfaceRippleActive({ at: 1 }, 0.99)).toBe(false);
  });
});

describe('sim/surface-ripples : montée pour respirer (#1326)', () => {
  const half = 4;

  it('demi-tour à la surface : contact ; sous la surface ou hors demi-tour : rien', () => {
    const top = 0.3;
    const at = (y: number, ascent: number) =>
      touchedSurfaceOnGulp({ x: 0, y, z: 0, ascent }, 2 * half, top);
    expect(at(top, half)).toBe(true);
    expect(at(top - GULP_TOUCH_MARGIN, half)).toBe(true);
    expect(at(top - GULP_TOUCH_MARGIN - 1e-6, half)).toBe(false);
    expect(at(top, half + SIM_DT)).toBe(false);
    expect(at(top, half - SIM_DT)).toBe(false);
    expect(at(top, 0)).toBe(false);
  });

  it('un gourami qui touche la surface laisse un rond au-dessus de lui, au pas du contact', () => {
    const world = gouramiWorld();
    const fish = world.entities[0] as Mutable<Entity>;
    const depth = GOURAMI.depth;
    expect(depth).toBeDefined();
    const top = swimBounds(SPECIES.gourami, WATER).hard.maxY;
    fish.y = top - SURFACE_TOUCH / 2;
    fish.pitch = 0;
    fish.ascent = depth?.ascentDuration ?? 0;
    advanceInPlace(world, 1);
    expect(fish.ascent).toBe((depth?.ascentDuration ?? 0) / 2);
    expect(world.surfaceRipples).toEqual([{ x: fish.x, z: fish.z, at: world.time }]);
    // Le pas suivant, l'excursion redescend : aucun nouveau rond.
    advanceInPlace(world, 1);
    expect(world.surfaceRipples).toHaveLength(1);
    // Une fois effacé, l'état disparaît du monde.
    advanceInPlace(world, Math.ceil(SURFACE_RIPPLE_SECONDS / SIM_DT));
    expect(world.surfaceRipples).toBeUndefined();
  });

  it('montée interrompue sous la surface (nourriture tombée) : aucun rond', () => {
    const world = gouramiWorld();
    const fish = world.entities[0] as Mutable<Entity>;
    const top = swimBounds(SPECIES.gourami, WATER).hard.maxY;
    fish.y = top - 0.1;
    fish.ascent = GOURAMI.depth?.ascentDuration ?? 0;
    world.food = [pellet(WATER.minX + 0.01, WATER.minY + 0.01, WATER.minZ + 0.01)];
    advanceInPlace(world, 1);
    expect(world.surfaceRipples).toBeUndefined();
  });
});

describe('sim/surface-ripples : granulé gobé à flot (#1326)', () => {
  const bandOf = () => OPEN_BAND;
  const hardOf = () => OPEN_BOX;
  const hungry = (): MutableFeeder => ({ x: 0, y: 0.3, z: 0, hunger: 1 });

  it('granulé gobé encore en surface : un rond à sa place, à l’instant du repas', () => {
    const world = holder(42);
    const food = [pellet(0.004, 0.3, -0.003)];
    eatMassInPlace([hungry()], food, bandOf, hardOf, world);
    expect(food).toEqual([]);
    expect(world.surfaceRipples).toEqual([{ x: 0.004, z: -0.003, at: 42 }]);
  });

  it('granulé déjà coulé, ou repas sans monde : aucun rond', () => {
    const world = holder(42);
    eatMassInPlace([hungry()], [pellet(0.004, 0.3, 0, true)], bandOf, hardOf, world);
    expect(world.surfaceRipples).toBeUndefined();
    const food = [pellet(0.004, 0.3, 0)];
    eatMassInPlace([hungry()], food, bandOf, hardOf);
    expect(food).toEqual([]);
  });

  it('à flot : altitude de flottaison atteinte ; en dessous : coulé', () => {
    expect(pelletAtSurface({ y: 0.3, floatY: 0.3 })).toBe(true);
    expect(pelletAtSurface({ y: 0.2999, floatY: 0.3 })).toBe(false);
  });
});
