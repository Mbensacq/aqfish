// Simulations longues de `axolotl.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';

import { SIM_DT } from './constants';
import {
  groundHeight,
  obstacleClearance,
  walkerPhaseAt,
  type WalkerGround,
  type WalkerMode,
} from './axolotl';
import { scheduledGulpAt } from './axolotl-gulp';
import { environmentWater, PALUDARIUM } from './environment';
import { AXOLOTL } from './species';
import type { Fish } from './swimmer';
import { terrainAt } from './terrain';
import { advanceInPlace, boundsFor, cloneWorld, createDefaultWorld, createWorld } from './world';
import type { World } from './world-types';

const WALKER = AXOLOTL.walker!;
const WATER = environmentWater('paludarium');
const BOUNDS = boundsFor('axolotl', 'paludarium');
const GROUND: WalkerGround = { water: WATER, terrain: PALUDARIUM.terrain };
const SURFACE = WATER.maxY;

function axolotls(world: World): Fish[] {
  return world.entities.filter((e) => e.species === 'axolotl');
}

/**
 * Paludarium peuplé d'axolotls seulement (identifiants 0 à count − 1) : le monde que ces
 * tests observaient avant l'arrivée des grenouilles (#131), qui ne les influencent pas.
 */
function axolotlWorld(seed: number, count: number): World {
  return createWorld(seed, [{ species: 'axolotl', count }], [], [], 'paludarium');
}

describe('axolotl : machine à états (#130)', () => {
  it('chaque état se voit dans la trajectoire : fond, pleine eau, surface', () => {
    const world = cloneWorld(axolotlWorld(42, 4));
    const gap: Record<WalkerMode, number[]> = { marche: [], nage: [], remontee: [] };
    let nearSurface = 0;
    let burstMin = Number.POSITIVE_INFINITY;
    let burstMax = 0;
    for (let tick = 0; tick < 36_000; tick++) {
      advanceInPlace(world, 1);
      for (const fish of axolotls(world)) {
        const phase = walkerPhaseAt(WALKER, world.seed, fish.id, world.time);
        const floor = groundHeight(fish.x, fish.z, GROUND) + WALKER.clearance;
        // Après 4 s dans le créneau : l'animal a rejoint la hauteur de l'état.
        if (phase.progress * WALKER.slotDuration < 4) {
          continue;
        }
        if (phase.mode === 'remontee') {
          if (phase.progress < 0.45 && fish.y > BOUNDS.hard.maxY - 0.01) {
            nearSurface++;
          }
          continue;
        }
        gap[phase.mode].push(fish.y - floor);
        if (phase.mode === 'nage') {
          burstMin = Math.min(burstMin, fish.speed);
          burstMax = Math.max(burstMax, fish.speed);
        }
      }
    }
    const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1];
    expect(gap.marche.length).toBeGreaterThan(1000);
    // Posé sur le fond (à quelques millimètres près sur la pente : museau et queue y portent).
    expect(median(gap.marche)).toBeLessThan(0.005);
    expect(median(gap.nage)).toBeGreaterThan(0.02); // décollé du fond
    expect(nearSurface).toBeGreaterThan(100); // remontées jusque sous la surface
    expect(burstMax).toBeGreaterThan(0.8 * AXOLOTL.maxSpeed); // à-coups
    expect(burstMin).toBeLessThan(0.3 * AXOLOTL.maxSpeed); // puis glissades
  }, 30_000);
});

/**
 * Plus haut point permis au museau : la surface pendant la montée et la gobée de la bouffée
 * d'air (#1378, aucun repas dans ces bacs), la limite haute de nage ailleurs.
 */
function snoutCeiling(seed: number, id: number, time: number): number {
  const stage = scheduledGulpAt(seed, id, time).stage;
  return stage === 'montee' || stage === 'gobee' ? SURFACE : SURFACE - WALKER.surfaceMargin;
}

/**
 * Propriété : pour une graine, sur 10 000 pas, chaque axolotl reste dans l'eau, au-dessus du
 * sol (centre, et milieu de chaque pas : pas de tunnel), dans les vitres ; vitesse, cap et
 * inclinaison bornés.
 */
function checkInvariants(seed: number, count: number): void {
  const world = cloneWorld(axolotlWorld(seed, count));
  const { hard } = BOUNDS;
  const eps = 1e-9;
  const settings = PALUDARIUM.terrain!;
  for (let tick = 0; tick < 10_000; tick++) {
    advanceInPlace(world, 1);
    for (const fish of axolotls(world)) {
      const sample = terrainAt(fish.x, fish.z, settings, WATER);
      const midX = (fish.x + fish.px) / 2;
      const midZ = (fish.z + fish.pz) / 2;
      const midY = (fish.y + fish.py) / 2;
      const ok =
        sample.submerged &&
        fish.y >= sample.height + WALKER.clearance - eps &&
        fish.y <= SURFACE - WALKER.surfaceMargin + eps &&
        midY >= terrainAt(midX, midZ, settings, WATER).height + WALKER.clearance - 0.002 &&
        fish.x >= hard.minX &&
        fish.x <= hard.maxX &&
        fish.z >= hard.minZ &&
        fish.z <= hard.maxZ &&
        Math.hypot(fish.x - fish.px, fish.z - fish.pz) <= AXOLOTL.maxSpeed * SIM_DT + eps &&
        fish.speed >= AXOLOTL.minSpeed &&
        fish.speed <= AXOLOTL.maxSpeed &&
        Math.abs(fish.pitch) <= AXOLOTL.maxPitch &&
        // Museau et queue sous la surface, quelle que soit l'inclinaison ; pendant la montée
        // et la gobée de la bouffée d'air (#1378), museau jusqu'à la surface, jamais au-dessus.
        fish.y + (AXOLOTL.bodyLength / 2) * Math.sin(Math.abs(fish.pitch)) <=
          snoutCeiling(seed, fish.id, world.time) + eps;
      if (!ok) {
        throw new Error(
          `graine ${seed}, pas ${tick + 1}, axolotl ${fish.id} : ${JSON.stringify(fish)}`,
        );
      }
    }
  }
}

describe('axolotl : bornes, propriété sur 10 000 pas (#130)', () => {
  it.each([0, 42, 7, 0xffffffff])(
    'graine %i : dans l’eau, au-dessus du sol, sans tunnel ni sortie',
    (seed) => {
      expect(() => checkInvariants(seed, 4)).not.toThrow();
    },
    30_000,
  );
});

describe('axolotl : contourne le décor du bac d’eau froide (#456, ADR 0065)', () => {
  it.each([42, 7, 1234])(
    'graine %i : en marche, l’axolotl ne rentre jamais dans un obstacle (180 s)',
    (seed) => {
      const world = createDefaultWorld(seed, 'eaufroide');
      expect(world.obstacles.length).toBeGreaterThan(0);
      let worst = Number.POSITIVE_INFINITY;
      for (let i = 0; i < Math.round(180 / SIM_DT); i++) {
        advanceInPlace(world, 1);
        for (const e of axolotls(world)) {
          worst = Math.min(worst, obstacleClearance(e.x, e.y, e.z, world.obstacles));
        }
      }
      expect(worst).toBeGreaterThan(0);
    },
    60_000,
  );
});
