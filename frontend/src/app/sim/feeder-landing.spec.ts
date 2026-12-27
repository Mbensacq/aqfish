import { describe, expect, it } from 'vitest';

import { feederBottomDropPoint, feederDropPoint } from './auto-feeder';
import type { DecorItem } from './decor';
import {
  FEEDER_FLAKE_THROW,
  FEEDER_FRONT_INSET,
  feederFlakePoint,
  feederFrontPoint,
  isFreeGround,
  type FeederGround,
} from './feeder-landing';
import { restHeightAt } from './food';
import { createDefaultWorld } from './world';
import { groundFor } from './world-place-tables';

describe('point d’arrivée des paillettes du distributeur (#1308)', () => {
  const world = createDefaultWorld(1);
  const ground: FeederGround = groundFor(world);
  const start = feederDropPoint(ground.water);
  const end = feederBottomDropPoint(ground.water);
  const thrown = {
    x: start.x + (end.x - start.x) * FEEDER_FLAKE_THROW,
    z: start.z + (end.z - start.z) * FEEDER_FLAKE_THROW,
  };

  it('bac tropical par défaut : le point de chute est sur la roche du coin', () => {
    expect(isFreeGround(world.decor, start.x, start.z, ground)).toBe(false);
    expect(isFreeGround([], start.x, start.z, ground)).toBe(true);
  });

  it('bac tropical par défaut : paillettes sur le sol libre, entre le coin et le milieu', () => {
    const point = feederFlakePoint(world.decor, ground);
    expect(isFreeGround(world.decor, point.x, point.z, ground)).toBe(true);
    const bare = restHeightAt([], point.x, point.z, ground.terrain, ground.water);
    expect(restHeightAt(world.decor, point.x, point.z, ground.terrain, ground.water)).toBe(bare);
    // Sur le trajet du point de chute au milieu, au moins à mi-chemin.
    const t = (point.x - start.x) / (end.x - start.x);
    expect(t).toBeGreaterThanOrEqual(FEEDER_FLAKE_THROW);
    expect(t).toBeLessThanOrEqual(1);
    expect((point.z - start.z) / (end.z - start.z)).toBeCloseTo(t, 9);
  });

  it('sans décor : à mi-chemin exactement ; déterministe', () => {
    const point = feederFlakePoint([], ground);
    expect(point.x).toBeCloseTo(thrown.x, 12);
    expect(point.z).toBeCloseTo(thrown.z, 12);
    expect(feederFlakePoint(world.decor, ground)).toEqual(feederFlakePoint(world.decor, ground));
  });

  it('décor partout sur le trajet : le milieu du bac', () => {
    const blocking = world.decor.find(
      (item) => item.kind === 'rock' && !isFreeGround([item], start.x, start.z, ground),
    ) as DecorItem;
    expect(blocking).toBeDefined();
    // Le rocher qui couvre le point de chute, recopié et décalé tout le long du trajet.
    const wall: DecorItem[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      wall.push({
        ...blocking,
        x: blocking.x + (end.x - start.x) * t,
        z: blocking.z + (end.z - start.z) * t,
      });
    }
    expect(feederFlakePoint(wall, ground)).toEqual(end);
  });

  it.each([1, 2, 3])(
    'bac d’eau froide par défaut, graine %i : paillettes sur le sol libre (#1332)',
    (seed) => {
      // Le milieu du bac y est sur le décor : avant #1332, 7 à 8 granulés pourris sur 15.
      const cold = createDefaultWorld(seed, 'eaufroide');
      const coldGround: FeederGround = groundFor(cold);
      const point = feederFlakePoint(cold.decor, coldGround);
      expect(isFreeGround(cold.decor, point.x, point.z, coldGround)).toBe(true);
      // Sur le trajet du point de chute au milieu.
      const from = feederDropPoint(coldGround.water);
      const to = feederBottomDropPoint(coldGround.water);
      const t = (point.x - from.x) / (to.x - from.x);
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThanOrEqual(1);
    },
  );
});

describe('part du fond devant la vitre avant, pour l’axolotl (#1411)', () => {
  const cold = createDefaultWorld(1, 'eaufroide');
  const ground: FeederGround = groundFor(cold);
  const middle = feederBottomDropPoint(ground.water);
  const front = ground.water.maxZ - FEEDER_FRONT_INSET;

  it('bac d’eau froide par défaut : sol libre au pied de la vitre, au milieu de la largeur', () => {
    const point = feederFrontPoint(cold.decor, ground);
    expect(point).toEqual({ x: middle.x, z: front });
    expect(isFreeGround(cold.decor, point.x, point.z, ground)).toBe(true);
  });

  it('roche devant la vitre : le premier sol libre en reculant vers le milieu', () => {
    const rock = cold.decor.find((item) => item.kind === 'rock') as DecorItem;
    const blocked: DecorItem[] = [{ ...rock, x: middle.x, z: front, scale: 0.5 }];
    expect(isFreeGround(blocked, middle.x, front, ground)).toBe(false);
    const point = feederFrontPoint(blocked, ground);
    expect(point.z).toBeLessThan(front);
    expect(point.z).toBeGreaterThan(middle.z);
    expect(isFreeGround(blocked, point.x, point.z, ground)).toBe(true);
  });

  it('décor partout sur le trajet : le milieu du bac', () => {
    const rock = cold.decor.find((item) => item.kind === 'rock') as DecorItem;
    const wall = Array.from({ length: 25 }, (_, i) => ({
      ...rock,
      x: middle.x,
      z: front + ((middle.z - front) * i) / 24,
    }));
    expect(feederFrontPoint(wall, ground)).toEqual(middle);
  });

  it('eau plus étroite que l’écart à la vitre : le milieu', () => {
    const narrow = { ...ground, water: { ...ground.water, minZ: -0.02, maxZ: 0.02 } };
    expect(feederFrontPoint([], narrow)).toEqual(feederBottomDropPoint(narrow.water));
  });
});
