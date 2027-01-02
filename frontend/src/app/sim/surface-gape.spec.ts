import { environmentWater } from './environment';
import { eatMassInPlace, type MutableFeeder } from './feeding';
import type { FoodPellet } from './food';
import { SPECIES, type SpeciesId } from './species';
import {
  SURFACE_GAPE_DEPTH,
  SURFACE_GAPE_REACH,
  SURFACE_GAPE_SECONDS,
  SURFACE_GAPERS,
  surfaceGape,
  type GapeAnimal,
} from './surface-gape';
import { verticalMargin } from './swim-margins';
import type { SurfaceRipple, SurfaceRippleHolder } from './surface-ripples';
import type { Mutable } from './world-types';

/**
 * Issue #1366 : koï et poisson rouge ouvrent la bouche 0,3 s quand ils gobent un granulé à
 * flot ; aucun geste sous la surface, ni pour les autres espèces.
 */

const WATER = environmentWater('bassin');
const SURFACE = WATER.maxY;
/** Limite haute de nage du koï : la surface moins sa marge. */
const KOI_TOP = SURFACE - verticalMargin(SPECIES.koi);

function animal(id: number, species: SpeciesId, x: number, y = KOI_TOP, z = 0): GapeAnimal {
  return { id, species, x, y, z };
}

function ripple(x: number, at: number, z = 0): SurfaceRipple {
  return { x, z, at };
}

function floatingPellet(x: number, y: number): FoodPellet {
  return { id: 0, x, y, z: 0, vy: 0, age: 0, floatY: y, floatTime: 2, restY: 0 };
}

const OPEN_BAND = { minY: -Infinity, maxY: Infinity };
const OPEN_BOX = {
  minX: -Infinity,
  maxX: Infinity,
  minY: -Infinity,
  maxY: Infinity,
  minZ: -Infinity,
  maxZ: Infinity,
};

describe('sim/surface-gape : bouche ouverte à la gobée en surface (#1366)', () => {
  it('sonde d’instant : un koï qui gobe un granulé à flot ouvre la bouche 0,3 s', () => {
    const world: Mutable<SurfaceRippleHolder> = { time: 12 };
    const koi: MutableFeeder & GapeAnimal = {
      id: 1,
      species: 'koi',
      x: 0,
      y: KOI_TOP,
      z: 0,
      hunger: 1,
    };
    const food = [floatingPellet(0.01, KOI_TOP)];
    eatMassInPlace(
      [koi],
      food,
      () => OPEN_BAND,
      () => OPEN_BOX,
      world,
    );
    expect(food).toEqual([]);
    const at = (t: number) => surfaceGape(koi, [koi], world.surfaceRipples, t, SURFACE);
    expect(at(12)).toBe(0);
    expect(at(12.01)).toBeGreaterThan(0);
    expect(at(12 + SURFACE_GAPE_SECONDS / 2)).toBeCloseTo(1, 10);
    expect(at(12.29)).toBeGreaterThan(0);
    expect(at(12 + SURFACE_GAPE_SECONDS)).toBe(0);
    expect(at(12.5)).toBe(0);
    expect(at(11.9)).toBe(0);
  });

  it('poisson rouge aussi ; les autres espèces jamais, même seules près du rond', () => {
    expect([...SURFACE_GAPERS].sort()).toEqual(['koi', 'rouge']);
    const rouge = animal(1, 'rouge', 0, SURFACE - verticalMargin(SPECIES.rouge));
    expect(surfaceGape(rouge, [rouge], [ripple(0, 5)], 5.15, SURFACE)).toBeCloseTo(1, 10);
    for (const species of ['corydora', 'gourami', 'neon'] as const) {
      const other = animal(2, species, 0, SURFACE - verticalMargin(SPECIES[species]));
      expect(surfaceGape(other, [other], [ripple(0, 5)], 5.15, SURFACE)).toBe(0);
    }
  });

  it('sous la surface : aucun effet, même juste sous le rond', () => {
    const deep = KOI_TOP - SURFACE_GAPE_DEPTH - 0.001;
    const koi = animal(1, 'koi', 0, deep);
    expect(surfaceGape(koi, [koi], [ripple(0, 5)], 5.15, SURFACE)).toBe(0);
    const near = animal(1, 'koi', 0, KOI_TOP - SURFACE_GAPE_DEPTH + 0.001);
    expect(surfaceGape(near, [near], [ripple(0, 5)], 5.15, SURFACE)).toBeGreaterThan(0);
  });

  it('le rond appartient à l’animal le plus proche, à portée ; égalité : plus petit identifiant', () => {
    const a = animal(1, 'koi', 0.01);
    const b = animal(2, 'koi', 0.03);
    const both = [a, b];
    const ripples = [ripple(0, 5)];
    expect(surfaceGape(a, both, ripples, 5.15, SURFACE)).toBeGreaterThan(0);
    expect(surfaceGape(b, both, ripples, 5.15, SURFACE)).toBe(0);
    // Un corydora plus proche (rond de sa montée pour respirer) : aucun koï ne bâille.
    const cory = animal(3, 'corydora', 0, KOI_TOP);
    expect(surfaceGape(a, [a, cory], ripples, 5.15, SURFACE)).toBe(0);
    const twin = animal(0, 'koi', -0.01);
    expect(surfaceGape(twin, [a, twin], ripples, 5.15, SURFACE)).toBeGreaterThan(0);
    expect(surfaceGape(a, [a, twin], ripples, 5.15, SURFACE)).toBe(0);
    const far = animal(1, 'koi', SURFACE_GAPE_REACH + 0.001);
    expect(surfaceGape(far, [far], ripples, 5.15, SURFACE)).toBe(0);
  });

  it('cas limites : sans rond, temps non fini, plusieurs ronds (le plus ouvert compte)', () => {
    const koi = animal(1, 'koi', 0);
    expect(surfaceGape(koi, [koi], undefined, 5, SURFACE)).toBe(0);
    expect(surfaceGape(koi, [koi], [], 5, SURFACE)).toBe(0);
    expect(surfaceGape(koi, [koi], [ripple(0, 5)], Number.NaN, SURFACE)).toBe(0);
    expect(surfaceGape(koi, [koi], [ripple(0, 5)], Number.POSITIVE_INFINITY, SURFACE)).toBe(0);
    const two = [ripple(0, 5), ripple(0.01, 5.1)];
    expect(surfaceGape(koi, [koi], two, 5.25, SURFACE)).toBeCloseTo(1, 10);
  });

  it('lecture seule : les ronds et les animaux ne changent pas', () => {
    const koi = animal(1, 'koi', 0);
    const ripples = Object.freeze([Object.freeze(ripple(0, 5))]);
    expect(() => surfaceGape(Object.freeze(koi), [koi], ripples, 5.1, SURFACE)).not.toThrow();
    expect(ripples).toEqual([{ x: 0, z: 0, at: 5 }]);
  });
});
