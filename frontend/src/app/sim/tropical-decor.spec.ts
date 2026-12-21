// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { DEFAULT_DECOR, floatingPlantElevation, isFloatingPlant } from './decor';
import { environmentById } from './environment';
import { DEFAULT_TANK, waterVolume } from './tank';
import { TROPICAL_DECOR, TROPICAL_RAFTS } from './tropical-decor';

describe('décor de départ du bac tropical (#963)', () => {
  it('reprend DEFAULT_DECOR à l’identique, puis deux radeaux de salvinia', () => {
    expect(TROPICAL_DECOR.slice(0, DEFAULT_DECOR.length)).toEqual(DEFAULT_DECOR);
    expect(TROPICAL_DECOR.slice(DEFAULT_DECOR.length)).toEqual(TROPICAL_RAFTS);
    expect(TROPICAL_RAFTS).toHaveLength(2);
    expect(TROPICAL_RAFTS.every(isFloatingPlant)).toBe(true);
  });

  it('DEFAULT_DECOR reste sans plante flottante', () => {
    expect(DEFAULT_DECOR.some(isFloatingPlant)).toBe(false);
  });

  it('les radeaux sont à la surface de l’eau, dans le bac', () => {
    const water = waterVolume(DEFAULT_TANK);
    for (const raft of TROPICAL_RAFTS) {
      expect(raft.elevation).toBeGreaterThan(0);
      expect(raft.elevation).toBe(floatingPlantElevation(raft, water.maxY));
      expect(Math.abs(raft.x)).toBeLessThan(DEFAULT_TANK.width / 2);
      expect(Math.abs(raft.z)).toBeLessThan(DEFAULT_TANK.depth / 2);
    }
  });

  it('seul le bac tropical prend les radeaux', () => {
    expect(environmentById('tropical').decor).toBe(TROPICAL_DECOR);
    expect(environmentById('bassin').decor.some(isFloatingPlant)).toBe(false);
  });
});
