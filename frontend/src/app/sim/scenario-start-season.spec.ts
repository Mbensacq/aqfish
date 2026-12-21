// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { scenarioStartWorld } from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import { WINTER_SCENARIO } from './classroom-scenario-winter';
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { MAX_FOOD } from './food';
import { DAYS_PER_YEAR, START_DAY_OF_YEAR, dayOfYear, pondTemperatureOnDay } from './pond-season';
import { careUnreachable, rationMet } from './scenario-care-conditions';
import { invalidStart } from './scenario-start-check';
import { invalidStartDay, placeStartDayInPlace, ticksToDayOfYear } from './scenario-start-season';
import { cloneWorld, createDefaultWorld } from './world';

const DAY_TICKS = DEFAULT_DAY_LENGTH_SECONDS / SIM_DT;

describe('jour de l’année du bac de départ (#1191)', () => {
  it('ticksToDayOfYear : 0 au jour de départ du calendrier, une année au plus, jamais négatif', () => {
    expect(ticksToDayOfYear(START_DAY_OF_YEAR)).toBe(0);
    expect(ticksToDayOfYear(START_DAY_OF_YEAR + 1)).toBe(DAY_TICKS);
    expect(ticksToDayOfYear(START_DAY_OF_YEAR - 1)).toBe((DAYS_PER_YEAR - 1) * DAY_TICKS);
    expect(ticksToDayOfYear(0)).toBe((DAYS_PER_YEAR - START_DAY_OF_YEAR) * DAY_TICKS);
    for (const day of [0, 22, 137, 138, 297, 330, 364]) {
      const ticks = ticksToDayOfYear(day);
      expect(Number.isInteger(ticks), String(day)).toBe(true);
      expect(ticks).toBeGreaterThanOrEqual(0);
      expect(dayOfYear(ticks * SIM_DT)).toBeCloseTo(day, 6);
    }
  });

  it('placeStartDayInPlace : pas, temps, air et eau du jour ; rien sans jour', () => {
    const world = cloneWorld(createDefaultWorld(1, 'bassin'));
    const untouched = cloneWorld(world);
    placeStartDayInPlace(world, undefined);
    expect(world).toEqual(untouched);
    placeStartDayInPlace(world, 22);
    expect(world.tick).toBe(ticksToDayOfYear(22));
    expect(world.time).toBe(world.tick * SIM_DT);
    expect(world.water.ambient).toBeCloseTo(pondTemperatureOnDay(22), 6);
    expect(world.water.temperature).toBe(world.water.ambient);
    expect(world.seasonStartDay).toBeUndefined();
  });

  it('invalidStartDay : entier dans [0, 364], au bassin seulement', () => {
    expect(invalidStartDay(undefined, 'tropical')).toBeNull();
    expect(invalidStartDay(0, 'bassin')).toBeNull();
    expect(invalidStartDay(364, 'bassin')).toBeNull();
    expect(invalidStartDay(365, 'bassin')).toBe(
      'jour de l’année dans [0, 364] attendu (reçu : 365)',
    );
    expect(invalidStartDay(-1, 'bassin')).not.toBeNull();
    expect(invalidStartDay(12.5, 'bassin')).not.toBeNull();
    expect(invalidStartDay(Number.NaN, 'bassin')).not.toBeNull();
    expect(invalidStartDay(300, 'tropical')).toBe(
      'jour de l’année dans un bac sans saisons (tropical)',
    );
  });

  it('un scénario au jour invalide est refusé, et le bac de départ n’est pas construit', () => {
    expect(invalidStart({ ...WINTER_SCENARIO.start, dayOfYear: 400 })).not.toBeNull();
    const tropical = { ...WINTER_SCENARIO.start, environment: 'tropical' as const };
    expect(invalidStart(tropical)).toContain('sans saisons');
    const result = validateScenario({ ...WINTER_SCENARIO, start: tropical });
    expect(result.ok).toBe(false);
    expect(scenarioStartWorld(WINTER_SCENARIO).tick).toBe(ticksToDayOfYear(330));
  });
});

describe('condition « ration-at-most » (#1191)', () => {
  const progress = { startedAt: 1000, foodAtStart: 20 };
  const at = (pellets: number, seconds: number) => ({
    foodDropped: 20 + pellets,
    time: 1000 + seconds,
  });

  it('fausse sans repas, vraie dès un repas sous la ration du premier jour', () => {
    expect(rationMet(5, progress, at(0, 0))).toBe(false);
    expect(rationMet(5, progress, at(0, 10 * DEFAULT_DAY_LENGTH_SECONDS))).toBe(false);
    expect(rationMet(5, progress, at(1, 0))).toBe(true);
    expect(rationMet(5, progress, at(5, 0))).toBe(true);
    expect(rationMet(5, progress, at(6, 0))).toBe(false);
  });

  it('moyenne par jour de jeu entamé : un jour entamé compte entier', () => {
    const day = DEFAULT_DAY_LENGTH_SECONDS;
    expect(rationMet(5, progress, at(10, day - 1))).toBe(false);
    expect(rationMet(5, progress, at(10, day))).toBe(true);
    expect(rationMet(5, progress, at(60, 11 * day))).toBe(true);
    expect(rationMet(5, progress, at(60, 10 * day))).toBe(false);
  });

  it('un temps antérieur au départ compte pour un jour', () => {
    expect(rationMet(5, progress, at(5, -5000))).toBe(true);
    expect(rationMet(5, progress, at(6, -5000))).toBe(false);
  });

  it('atteignable seulement pour un entier dans [1, MAX_FOOD]', () => {
    expect(careUnreachable({ kind: 'ration-at-most', pellets: 1 })).toBeNull();
    expect(careUnreachable({ kind: 'ration-at-most', pellets: MAX_FOOD })).toBeNull();
    expect(careUnreachable({ kind: 'ration-at-most', pellets: 0 })).not.toBeNull();
    expect(careUnreachable({ kind: 'ration-at-most', pellets: MAX_FOOD + 1 })).not.toBeNull();
    expect(careUnreachable({ kind: 'ration-at-most', pellets: 2.5 })).not.toBeNull();
  });
});
