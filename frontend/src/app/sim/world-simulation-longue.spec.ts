// Simulations longues de `world.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { MAX_CAPTURE_TIME_SECONDS } from '../core/capture/capture-params';
import { SIM_DT } from './constants';
import type { Vec3 } from './flocking';
import { obstacleDistance, sphereObstacle } from './obstacles';
import { GUPPY, NEON, SPECIES } from './species';
import { swimBounds } from './swimmer';
import { waterVolume } from './tank';
import {
  advance,
  advanceInPlace,
  advanceTo,
  createDefaultWorld,
  createWorld,
  ticksFor,
} from './world';
import type { MutableWorld } from './world-types';

describe('ticksFor / advanceTo (mode capture)', () => {
  it.each([
    [0, 0],
    [SIM_DT, 1],
    [1, 60],
    [30, 1800],
    [0.5 * SIM_DT, 1], // arrondi au plus proche
    [0.49 * SIM_DT, 0],
    [MAX_CAPTURE_TIME_SECONDS, MAX_CAPTURE_TIME_SECONDS * 60],
  ])(
    'temps %s s ⇒ %s pas',
    (time, ticks) => {
      expect(ticksFor(time)).toBe(ticks);
      expect(advanceTo(createWorld(42), time).tick).toBe(ticks);
    },
    30_000,
  );
});

describe('monde peuplé', () => {
  it('guppys : restent dans le volume d’eau et ne se recouvrent pas après 300 s', () => {
    const world = advance(createWorld(5, [{ species: 'guppy', count: 20 }]), 18_000);
    const minDistance = GUPPY.schooling!.minDistance;
    const water = waterVolume();
    for (const a of world.entities) {
      expect(a.x).toBeGreaterThanOrEqual(water.minX);
      expect(a.x).toBeLessThanOrEqual(water.maxX);
      expect(a.y).toBeGreaterThanOrEqual(water.minY);
      expect(a.y).toBeLessThanOrEqual(water.maxY);
      expect(a.z).toBeGreaterThanOrEqual(water.minZ);
      expect(a.z).toBeLessThanOrEqual(water.maxZ);
      for (const b of world.entities) {
        if (a.id < b.id) {
          const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
          expect(d).toBeGreaterThanOrEqual(minDistance - 1e-9);
        }
      }
    }
    // 18 000 pas : délai explicite (docs/PIEGES.md, « délai Vitest ») ; 16,1 s vu en CI (#1391).
  }, 30_000);

  // Délai explicite (docs/PIEGES.md, Tests) : 10 000 pas du monde par défaut, plantes
  // comprises, ont pris 5,5 s sous instrumentation de couverture (cycle 16).
  it('10 000 pas : tous les poissons restent dans le volume d’eau, avec la marge', () => {
    const world = advance(createDefaultWorld(1234), 10_000);
    for (const f of world.entities) {
      // Marge de l'espèce du poisson (le corydora, #31, a une marge plus faible que le néon).
      const hard = swimBounds(SPECIES[f.species], waterVolume()).hard;
      expect(f.x).toBeGreaterThanOrEqual(hard.minX);
      expect(f.x).toBeLessThanOrEqual(hard.maxX);
      expect(f.y).toBeGreaterThanOrEqual(hard.minY);
      expect(f.y).toBeLessThanOrEqual(hard.maxY);
      expect(f.z).toBeGreaterThanOrEqual(hard.minZ);
      expect(f.z).toBeLessThanOrEqual(hard.maxZ);
    }
  }, 30_000);
});

describe('obstacles', () => {
  const rocks = [sphereObstacle(1, 0.35, 0.15, 0.1, 0.06), sphereObstacle(0, 0, 0.2, 0, 0.08)];

  // Critères de l'issue #28 : 20 poissons, 10 000 pas, bac par défaut avec deux rochers.
  it.each([1, 42, 0xffffffff])(
    'graine %s : 20 poissons sur 10 000 pas, jamais hors du bac, ni contre une paroi, ni dans un rocher, sans demi-tour brusque',
    (seed) => {
      const water = waterVolume();
      const hard = swimBounds(NEON, water).hard;
      const world = createWorld(seed, [{ species: 'neon', count: 20 }], rocks) as MutableWorld;
      const n: Vec3 = { x: 0, y: 0, z: 0 };
      let outside = 0;
      let wallContacts = 0;
      let rockContacts = 0;
      let sharpTurns = 0;
      for (let i = 0; i < 10_000; i++) {
        advanceInPlace(world, 1);
        for (const f of world.entities) {
          if (
            f.x < water.minX ||
            f.x > water.maxX ||
            f.y < water.minY ||
            f.y > water.maxY ||
            f.z < water.minZ ||
            f.z > water.maxZ
          ) {
            outside++;
          }
          // Contact : centre plaqué sur la limite de nage (filet de sécurité sollicité).
          if (
            f.x <= hard.minX ||
            f.x >= hard.maxX ||
            f.y <= hard.minY ||
            f.y >= hard.maxY ||
            f.z <= hard.minZ ||
            f.z >= hard.maxZ
          ) {
            wallContacts++;
          }
          for (const rock of world.obstacles) {
            if (obstacleDistance(rock, f.x, f.y, f.z, n) < NEON.bodyLength / 2) {
              rockContacts++;
            }
          }
          // Demi-tour brusque : caps successifs à plus de 90° (produit scalaire négatif).
          const dot =
            Math.cos(f.pitch) * Math.cos(f.ppitch) * Math.cos(f.yaw - f.pyaw) +
            Math.sin(f.pitch) * Math.sin(f.ppitch);
          if (dot < 0) {
            sharpTurns++;
          }
        }
      }
      expect({ outside, wallContacts, rockContacts, sharpTurns }).toEqual({
        outside: 0,
        wallContacts: 0,
        rockContacts: 0,
        sharpTurns: 0,
      });
    },
    // Délai explicite (#244, docs/PIEGES.md, Tests) : ~0,7 s par graine en local, plus de 5 s
    // sur un runner de CI lent sous couverture ; le nombre de pas et de poissons ne change pas.
    30_000,
  );
});

describe('temps simulé (sans dérive)', () => {
  it('time === tick * SIM_DT exactement après 216 000 pas (1 h)', () => {
    const world = advance(createWorld(42), 216_000);
    expect(world.tick).toBe(216_000);
    expect(world.time).toBe(world.tick * SIM_DT);
    expect(world.time).toBe(3600);
  }, 30_000);
});
