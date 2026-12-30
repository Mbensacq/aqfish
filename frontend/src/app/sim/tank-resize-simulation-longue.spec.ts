// Simulations longues de `tank-resize.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { MAX_SEED } from '../core/random/prng';
import { createBubbleBuffer } from './bubbles';
import { environmentWater } from './environment';
import { MAX_TANK, type TankDimensions } from './tank';
import { withTankDimensions } from './tank-resize';
import { advance, boundsFor, cloneWorld, createDefaultWorld, feed, worldBubbles } from './world';
import type { MutableWorld, World } from './world-types';

const SMALL: TankDimensions = { width: 0.6, height: 0.5, depth: 0.3 };
const LARGE: TankDimensions = MAX_TANK;

/** Monde tropical avancé et nourri (poissons répartis, granulés en chute et posés). */
function busyWorld(seed = 42): MutableWorld {
  let world: World = createDefaultWorld(seed);
  world = feed(advance(world, 600), 0.5, 0.2);
  world = feed(advance(world, 200), -0.5, -0.2);
  return cloneWorld(advance(world, 60));
}

function resized(world: World, dims: TankDimensions): World {
  const next = withTankDimensions(world, dims);
  if (next === null) {
    throw new Error('redimensionnement refusé');
  }
  return next;
}

/** Vrai si toutes les entités, bulles et granulés de `world` sont dans son eau. */
function everythingInside(world: World): string[] {
  const problems: string[] = [];
  const water = environmentWater(world);
  const inBox = (x: number, y: number, z: number) =>
    x >= water.minX &&
    x <= water.maxX &&
    y >= water.minY &&
    y <= water.maxY &&
    z >= water.minZ &&
    z <= water.maxZ;
  for (const fish of world.entities) {
    const hard = boundsFor(fish.species, world).hard;
    if (
      fish.x < hard.minX ||
      fish.x > hard.maxX ||
      fish.y < hard.minY ||
      fish.y > hard.maxY ||
      fish.z < hard.minZ ||
      fish.z > hard.maxZ
    ) {
      problems.push(`poisson ${fish.id} hors de sa zone de nage`);
    }
  }
  for (const p of world.food) {
    if (!inBox(p.x, p.y, p.z)) {
      problems.push(`granulé ${p.id} hors de l’eau`);
    }
  }
  const buffer = createBubbleBuffer();
  const n = worldBubbles(world, buffer);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [0, 1, 2].map((k) => buffer.positions[3 * i + k]);
    if (!inBox(x, y, z)) {
      problems.push(`bulle ${i} hors de l’eau`);
    }
  }
  return problems;
}

describe('setTankDimensionsInPlace (#171)', () => {
  for (const seed of [0, 42, MAX_SEED]) {
    for (const [name, dims] of [
      ['petit', SMALL],
      ['grand', LARGE],
      ['plat et long', { width: 2, height: 0.5, depth: 0.3 }],
    ] as const) {
      it(`graine ${seed}, bac ${name} : rien hors du bac au pas suivant, ni après 60 s`, () => {
        const world = resized(busyWorld(seed), dims);
        expect(everythingInside(world)).toEqual([]);
        const next = advance(world, 1);
        expect(everythingInside(next)).toEqual([]);
        expect(everythingInside(advance(next, 3600))).toEqual([]);
        // ~4 500 pas de simulation : au-delà des 5 s par défaut sur la CI.
      }, 30_000);
    }
  }
});
