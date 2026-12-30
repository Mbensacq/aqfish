// Simulations longues de `water.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { WATER_CHANGE_SHARE, WATER_TEMPERATURES } from './water';
import {
  advance,
  advanceInPlace,
  changeWorldWater,
  changeWorldWaterInPlace,
  cloneWorld,
  createDefaultWorld,
  createWorld,
  setWorldHeater,
} from './world';
import { FRESH_PH } from './water-ph';

const minutes = (m: number): number => Math.round((m * 60) / SIM_DT);

describe('chauffage', () => {
  // Délai explicite (#244, docs/PIEGES.md) : ≈ 0,4 s en local, bien plus en CI lente.
  it('monde : l’eau rejoint peu à peu la consigne, sans la dépasser', () => {
    const world = setWorldHeater(createWorld(7, [], [], [], 'tropical'), 30);
    expect(world.water.heater).toBe(30);
    expect(world.water.temperature).toBe(WATER_TEMPERATURES.tropical);
    const after10min = advance(world, minutes(10));
    expect(after10min.water.temperature).toBeGreaterThan(27);
    expect(after10min.water.temperature).toBeLessThan(30);
    const after2h = advance(after10min, minutes(110));
    expect(after2h.water.temperature).toBeGreaterThan(29.9);
    expect(after2h.water.temperature).toBeLessThanOrEqual(30);
  }, 15_000);
});

describe('eau du monde', () => {
  // Délai explicite (#244, docs/PIEGES.md) : ≈ 0,4 s en local, bien plus en CI lente.
  it('changeWorldWater : nouvel état, monde d’origine intact ; en place : même objet', () => {
    const world = advance(createDefaultWorld(42), 3600);
    const before = world.water.nitrate;
    const changed = changeWorldWater(world);
    expect(world.water.nitrate).toBe(before);
    expect(changed.water.nitrate).toBeCloseTo(before * (1 - WATER_CHANGE_SHARE), 12);
    expect(changed.entities).toEqual(world.entities);
    const owned = cloneWorld(world);
    const water = owned.water;
    changeWorldWaterInPlace(owned);
    expect(owned.water).toBe(water);
    expect(owned.water).toEqual(changed.water);
  }, 15_000);
});

describe('pH de l’eau (#236)', () => {
  // Délai explicite (#244, docs/PIEGES.md) : ≈ 0,5 s en local, bien plus en CI lente.
  it('déterminisme : même graine, même suite de pH ; graines différentes, même dérive', () => {
    const series = (seed: number): number[] => {
      const world = cloneWorld(createDefaultWorld(seed));
      const values: number[] = [];
      for (let i = 0; i < 10; i++) {
        advanceInPlace(world, 120);
        values.push(world.water.ph);
      }
      return values;
    };
    expect(series(42)).toEqual(series(42));
    // La dérive ne dépend que de la charge (même population par défaut), pas des tirages.
    expect(series(7)).toEqual(series(42));
    expect(series(42)[9]).toBeLessThan(FRESH_PH.tropical);
  }, 15_000);
});
