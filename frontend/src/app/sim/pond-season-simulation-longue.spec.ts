// Simulations longues de `pond-season.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import {
  dashboardSeason,
  DAYS_PER_YEAR,
  hasPondSeasons,
  MAX_POND_TEMPERATURE,
  MIN_POND_TEMPERATURE,
  setWorldSeasonsInPlace,
  START_DAY_OF_YEAR,
  WARMEST_DAY_OF_YEAR,
} from './pond-season';
import { ambientTemperature, targetTemperature, WATER_TEMPERATURES } from './water';
import { waterSample } from './water-dashboard';
import { waterQuality } from './water-quality';
import { advance, createDefaultWorld } from './world';
import type { MutableWorld, World } from './world-types';

const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps du monde (s) du jour `day` de l'année, dans la première année de jeu. */
function timeOfDay(day: number): number {
  return (((day - START_DAY_OF_YEAR + DAYS_PER_YEAR) % DAYS_PER_YEAR) * DAY) as number;
}

/** Monde par défaut de `environment` placé au pas le plus proche du temps `time`. */
function worldAt(environment: 'bassin' | 'tropical', time: number, temperature?: number): World {
  const world = structuredClone(createDefaultWorld(7, environment)) as MutableWorld;
  world.tick = Math.round(time / SIM_DT);
  world.time = world.tick * SIM_DT;
  if (temperature !== undefined) {
    (world.water as { temperature: number }).temperature = temperature;
  }
  return world;
}

describe('saisons du bassin : monde (issue #858)', () => {
  it('le pas pose la température ambiante du jour au bassin et l’eau la suit', () => {
    const winter = timeOfDay(WARMEST_DAY_OF_YEAR - DAYS_PER_YEAR / 2);
    const after = advance(worldAt('bassin', winter), 60 * 60 * 10);
    expect(after.water.ambient).toBeCloseTo(MIN_POND_TEMPERATURE, 2);
    expect(targetTemperature(after.water, 'bassin')).toBe(after.water.ambient);
    expect(after.water.temperature).toBeLessThan(WATER_TEMPERATURES.bassin - 6);
    // Eau à la température de saison : ni mauvaise ni stressante pour la référence.
    expect(ambientTemperature(after.water, 'bassin')).toBe(after.water.ambient);
    expect(waterQuality({ ...after.water, temperature: MIN_POND_TEMPERATURE }, 'bassin')).not.toBe(
      'mauvaise',
    );
  }, 30_000);
});

describe('saisons du bassin : option de réglage (issue #864)', () => {
  it('coupées : plus de température ambiante, l’eau revient vers 18 °C fixes', () => {
    const winter = worldAt('bassin', timeOfDay(22), 4) as MutableWorld;
    setWorldSeasonsInPlace(winter, false);
    expect(winter.seasonsOff).toBe(true);
    expect(winter.water.ambient).toBeUndefined();
    expect(hasPondSeasons(winter)).toBe(false);
    const after = advance(winter, 60 * 60 * 10);
    expect(after.seasonsOff).toBe(true);
    expect(after.water.ambient).toBeUndefined();
    expect(targetTemperature(after.water, 'bassin')).toBe(WATER_TEMPERATURES.bassin);
    expect(after.water.temperature).toBeGreaterThan(4);
    expect(dashboardSeason(waterSample(after.water, 'bassin', after.tick))).toBeNull();
  }, 30_000);

  it('rétablies : la température ambiante du jour revient tout de suite', () => {
    const world = worldAt('bassin', timeOfDay(WARMEST_DAY_OF_YEAR)) as MutableWorld;
    setWorldSeasonsInPlace(world, false);
    setWorldSeasonsInPlace(world, true);
    expect(world.seasonsOff).toBeUndefined();
    expect(world.water.ambient).toBeCloseTo(MAX_POND_TEMPERATURE, 6);
    expect(hasPondSeasons(world)).toBe(true);
  });
});
