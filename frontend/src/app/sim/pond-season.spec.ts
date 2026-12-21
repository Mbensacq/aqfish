// @vitest-environment node
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { nightRest, restWeight } from './day-rhythm';
import {
  COLD_ACTIVE_TEMPERATURE,
  COLD_APPETITE_FLOOR,
  COLD_DORMANT_TEMPERATURE,
  coldAppetite,
  coldRest,
  dashboardSeason,
  DAYS_PER_YEAR,
  dayOfYear,
  hasPondSeasons,
  isPondSeason,
  MAX_POND_TEMPERATURE,
  MIN_POND_TEMPERATURE,
  POND_SEASONS,
  pondSeasonReadout,
  pondTemperature,
  pondTemperatureOnDay,
  pondTemperatureSlope,
  SEASON_CAPTURE_DAYS,
  seasonOfDay,
  setWorldSeasonInPlace,
  setWorldSeasonsInPlace,
  START_DAY_OF_YEAR,
  trendOfDay,
  visiblePondSeason,
  WARMEST_DAY_OF_YEAR,
} from './pond-season';
import { parseWorld, serializeWorld } from './save';
import { SPECIES } from './species';
import { ambientTemperature, readWater, targetTemperature, WATER_TEMPERATURES } from './water';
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

function travelled(from: World, to: World, species: string): number {
  const a = from.entities.filter((f) => f.species === species);
  const b = to.entities.filter((f) => f.species === species);
  return a.reduce((sum, f, i) => sum + Math.hypot(b[i].x - f.x, b[i].z - f.z), 0);
}

function meanHunger(world: World, species: string): number {
  const fishes = world.entities.filter((f) => f.species === species);
  return fishes.reduce((sum, f) => sum + f.hunger, 0) / fishes.length;
}

describe('saisons du bassin : calendrier (issue #858)', () => {
  it('dayOfYear part de START_DAY_OF_YEAR et avance d’un jour par jour de jeu', () => {
    expect(dayOfYear(0)).toBe(START_DAY_OF_YEAR);
    expect(dayOfYear(DAY)).toBe(START_DAY_OF_YEAR + 1);
    expect(dayOfYear(DAY / 2)).toBe(START_DAY_OF_YEAR + 0.5);
  });

  it('dayOfYear boucle sur l’année et reste dans [0, 365[', () => {
    expect(dayOfYear(DAYS_PER_YEAR * DAY)).toBe(START_DAY_OF_YEAR);
    expect(dayOfYear((DAYS_PER_YEAR - START_DAY_OF_YEAR) * DAY)).toBe(0);
    expect(dayOfYear(-START_DAY_OF_YEAR * DAY - DAY)).toBe(DAYS_PER_YEAR - 1);
    for (const t of [0, 1e6, 1e9, -1e7]) {
      const day = dayOfYear(t);
      expect(day).toBeGreaterThanOrEqual(0);
      expect(day).toBeLessThan(DAYS_PER_YEAR);
    }
  });

  it('dayOfYear : un temps non fini compte comme 0', () => {
    expect(dayOfYear(NaN)).toBe(START_DAY_OF_YEAR);
    expect(dayOfYear(Infinity)).toBe(START_DAY_OF_YEAR);
  });
});

describe('saisons du bassin : courbe de température (issue #858)', () => {
  it('maximum le jour le plus chaud, minimum six mois plus tôt', () => {
    expect(pondTemperatureOnDay(WARMEST_DAY_OF_YEAR)).toBeCloseTo(MAX_POND_TEMPERATURE, 10);
    expect(pondTemperatureOnDay(WARMEST_DAY_OF_YEAR - DAYS_PER_YEAR / 2)).toBeCloseTo(
      MIN_POND_TEMPERATURE,
      10,
    );
    expect(MIN_POND_TEMPERATURE).toBe(4);
    expect(MAX_POND_TEMPERATURE).toBe(24);
  });

  it('reste dans [MIN, MAX] toute l’année et passe sous le seuil d’activité en hiver', () => {
    const values = Array.from({ length: DAYS_PER_YEAR * 4 }, (_, i) => pondTemperatureOnDay(i / 4));
    expect(Math.min(...values)).toBeGreaterThanOrEqual(MIN_POND_TEMPERATURE - 1e-9);
    expect(Math.max(...values)).toBeLessThanOrEqual(MAX_POND_TEMPERATURE + 1e-9);
    expect(Math.min(...values)).toBeLessThan(COLD_ACTIVE_TEMPERATURE);
  });

  it('est continue : moins de 0,2 °C d’un jour au suivant, passage d’année compris', () => {
    for (let t = 0; t < DAYS_PER_YEAR * DAY * 1.01; t += DAY) {
      expect(Math.abs(pondTemperature(t + DAY) - pondTemperature(t))).toBeLessThan(0.2);
    }
    const lastDay = pondTemperatureOnDay(DAYS_PER_YEAR - 1e-9);
    expect(pondTemperatureOnDay(0)).toBeCloseTo(lastDay, 6);
  });

  it('démarre près des 18 °C du bassin d’avant (jour de capture inchangé)', () => {
    expect(Math.abs(pondTemperature(0) - WATER_TEMPERATURES.bassin)).toBeLessThan(0.5);
  });

  it('pente : nulle aux extrêmes, positive au printemps, négative en automne', () => {
    expect(pondTemperatureSlope(WARMEST_DAY_OF_YEAR)).toBeCloseTo(0, 10);
    expect(pondTemperatureSlope(100)).toBeGreaterThan(0);
    expect(pondTemperatureSlope(290)).toBeLessThan(0);
  });
});

describe('saisons du bassin : saison et tendance (issue #858)', () => {
  it('saisons météorologiques aux bornes', () => {
    expect(seasonOfDay(0)).toBe('hiver');
    expect(seasonOfDay(58.9)).toBe('hiver');
    expect(seasonOfDay(59)).toBe('printemps');
    expect(seasonOfDay(151)).toBe('ete');
    expect(seasonOfDay(243)).toBe('automne');
    expect(seasonOfDay(334)).toBe('hiver');
    expect(seasonOfDay(364.9)).toBe('hiver');
  });

  it('tendance : hausse au printemps, baisse en automne, stable au cœur de l’été', () => {
    expect(trendOfDay(100)).toBe('hausse');
    expect(trendOfDay(290)).toBe('baisse');
    expect(trendOfDay(WARMEST_DAY_OF_YEAR)).toBe('stable');
    expect(trendOfDay(WARMEST_DAY_OF_YEAR - DAYS_PER_YEAR / 2)).toBe('stable');
  });

  it('relevé : saison, tendance et température au dixième, sans texte (#1199)', () => {
    const summer = pondSeasonReadout(timeOfDay(WARMEST_DAY_OF_YEAR));
    expect(summer).toEqual({ season: 'ete', trend: 'stable', ambient: 24 });
    expect(pondSeasonReadout(timeOfDay(100))).toMatchObject({
      season: 'printemps',
      trend: 'hausse',
    });
    expect(pondSeasonReadout(timeOfDay(300))).toMatchObject({ season: 'automne', trend: 'baisse' });
    expect(pondSeasonReadout(timeOfDay(10)).season).toBe('hiver');
  });
});

describe('saisons du bassin : tableau de bord (issue #858)', () => {
  it('dashboardSeason : null sans température ambiante ou au pas non fini', () => {
    expect(dashboardSeason({ tick: 0 })).toBeNull();
    expect(dashboardSeason({ tick: NaN, ambient: 10 })).toBeNull();
  });

  it('dashboardSeason : clés de saison et de tendance au pas du relevé, sans texte (#1199)', () => {
    const winter = Math.round(timeOfDay(15) / SIM_DT);
    expect(dashboardSeason({ tick: winter, ambient: 4 })).toEqual({
      season: 'hiver',
      trend: 'stable',
    });
    const summer = Math.round(timeOfDay(170) / SIM_DT);
    expect(dashboardSeason({ tick: summer, ambient: 20 })).toEqual({
      season: 'ete',
      trend: 'hausse',
    });
  });

  it('POND_SEASONS : les quatre saisons, chacune d’un jour de capture', () => {
    expect(POND_SEASONS).toEqual(['printemps', 'ete', 'automne', 'hiver']);
    for (const season of POND_SEASONS) {
      expect(seasonOfDay(SEASON_CAPTURE_DAYS[season])).toBe(season);
    }
  });
});

describe('saisons du bassin : activité et appétit des koïs (issue #858)', () => {
  it('coldRest : 0 au seuil et au-dessus, 1 au repos hivernal et en dessous, linéaire entre', () => {
    expect(coldRest('koi', COLD_ACTIVE_TEMPERATURE)).toBe(0);
    expect(coldRest('koi', 25)).toBe(0);
    expect(coldRest('koi', COLD_DORMANT_TEMPERATURE)).toBe(1);
    expect(coldRest('koi', 0)).toBe(1);
    expect(coldRest('koi', 7.5)).toBeCloseTo(0.5, 12);
    expect(coldRest('rouge', 7.5)).toBeCloseTo(0.5, 12);
  });

  it('coldRest : espèces tropicales, inconnues et température non finie', () => {
    expect(coldRest('neon', 2)).toBe(0);
    expect(coldRest('axolotl', 2)).toBe(0);
    expect(coldRest('requin', 2)).toBe(0);
    expect(coldRest('constructor', 2)).toBe(0);
    expect(coldRest('koi', NaN)).toBe(0);
    expect(coldRest('koi', -Infinity)).toBe(0);
  });

  it('coldAppetite : 1 au-dessus du seuil, plancher au repos hivernal', () => {
    expect(coldAppetite('koi', 18)).toBe(1);
    expect(coldAppetite('koi', COLD_ACTIVE_TEMPERATURE)).toBe(1);
    expect(coldAppetite('koi', COLD_DORMANT_TEMPERATURE)).toBeCloseTo(COLD_APPETITE_FLOOR, 12);
    expect(coldAppetite('koi', -5)).toBeCloseTo(COLD_APPETITE_FLOOR, 12);
    expect(coldAppetite('neon', 2)).toBe(1);
  });

  it('restWeight : exactement le repos de nuit sans froid, le froid sinon', () => {
    expect(restWeight('koi', 1, 18)).toBe(nightRest('koi', 1));
    expect(restWeight('koi', 0.25, 18)).toBe(nightRest('koi', 0.25));
    expect(restWeight('koi', 1, 4)).toBe(1);
    expect(restWeight('koi', 0, 7.5)).toBe(1);
    expect(restWeight('neon', 1, 4)).toBe(0);
  });
});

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

  it('les autres environnements n’ont pas de température ambiante', () => {
    const after = advance(worldAt('tropical', 0), 60);
    expect(after.water.ambient).toBeUndefined();
    expect(targetTemperature(after.water, 'tropical')).toBe(WATER_TEMPERATURES.tropical);
  });

  it('en eau froide, les koïs nagent moins et ont moins faim qu’en été', () => {
    const summer = worldAt('bassin', timeOfDay(WARMEST_DAY_OF_YEAR), 22);
    const winter = worldAt('bassin', timeOfDay(WARMEST_DAY_OF_YEAR), 4);
    const steps = 60 * 20;
    const summerAfter = advance(summer, steps);
    const winterAfter = advance(winter, steps);
    expect(travelled(winter, winterAfter, 'koi')).toBeLessThan(
      0.7 * travelled(summer, summerAfter, 'koi'),
    );
    const summerHunger = meanHunger(summerAfter, 'koi') - meanHunger(summer, 'koi');
    const winterHunger = meanHunger(winterAfter, 'koi') - meanHunger(winter, 'koi');
    expect(summerHunger).toBeGreaterThan(0);
    expect(winterHunger).toBeLessThan(0.5 * summerHunger);
    expect(winterHunger).toBeGreaterThanOrEqual(0);
  });

  it('la faim d’un poisson transi ne passe jamais sous 0', () => {
    const cold = worldAt('bassin', 0, 2);
    const winter = { ...cold, entities: cold.entities.map((f) => ({ ...f, hunger: 0 })) };
    const after = advance(winter, 30);
    for (const fish of after.entities) {
      expect(fish.hunger).toBeGreaterThanOrEqual(0);
    }
    expect(SPECIES.koi.feeding.hungerRate).toBeGreaterThan(0);
  });

  it('la sauvegarde relit la température ambiante, et refuse une valeur hors bornes', () => {
    const water = advance(worldAt('bassin', 0), 2).water;
    const read = readWater(JSON.parse(JSON.stringify(water)), 'bassin');
    expect(read.ok && read.water.ambient).toBe(water.ambient);
    const bad = readWater({ ...water, ambient: 99 }, 'bassin');
    expect(bad.ok).toBe(false);
    expect(readWater({ ...water, ambient: 'chaud' }, 'bassin').ok).toBe(false);
  });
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

  it('coupées : les koïs transis n’ont plus d’appétit réduit par la saison', () => {
    const cold = worldAt('bassin', timeOfDay(22), 2) as MutableWorld;
    const off = structuredClone(cold) as MutableWorld;
    setWorldSeasonsInPlace(off, false);
    const steps = 60 * 5;
    expect(meanHunger(advance(off, steps), 'koi')).toBeGreaterThan(
      meanHunger(advance(cold, steps), 'koi'),
    );
  });

  it('rétablies : la température ambiante du jour revient tout de suite', () => {
    const world = worldAt('bassin', timeOfDay(WARMEST_DAY_OF_YEAR)) as MutableWorld;
    setWorldSeasonsInPlace(world, false);
    setWorldSeasonsInPlace(world, true);
    expect(world.seasonsOff).toBeUndefined();
    expect(world.water.ambient).toBeCloseTo(MAX_POND_TEMPERATURE, 6);
    expect(hasPondSeasons(world)).toBe(true);
  });

  it('hors du bassin : drapeau gardé, aucune température ambiante', () => {
    const world = worldAt('tropical', 0) as MutableWorld;
    setWorldSeasonsInPlace(world, false);
    expect(world.seasonsOff).toBe(true);
    setWorldSeasonsInPlace(world, true);
    expect(world.seasonsOff).toBeUndefined();
    expect(world.water.ambient).toBeUndefined();
    expect(hasPondSeasons(world)).toBe(false);
  });

  it('la sauvegarde garde l’option coupée, ne l’écrit pas active, refuse une autre valeur', () => {
    const world = advance(worldAt('bassin', 0), 2) as MutableWorld;
    expect(JSON.parse(serializeWorld(world))['seasonsOff']).toBeUndefined();
    setWorldSeasonsInPlace(world, false);
    const text = serializeWorld(world);
    const read = parseWorld(text);
    expect(read.ok && read.world.seasonsOff).toBe(true);
    expect(read.ok && read.world.water.ambient).toBeUndefined();
    const reread = read.ok ? advance(read.world, 60) : null;
    expect(reread?.water.ambient).toBeUndefined();
    for (const bad of [false, 'oui', 1]) {
      const data = { ...JSON.parse(text), seasonsOff: bad };
      const refused = parseWorld(JSON.stringify(data));
      expect(refused.ok).toBe(false);
      expect(!refused.ok && refused.error).toContain('seasonsOff doit valoir true');
    }
  });
});

describe('saisons du bassin : paramètre de capture saison= (issue #864)', () => {
  it('isPondSeason : les quatre saisons seulement', () => {
    for (const season of ['printemps', 'ete', 'automne', 'hiver']) {
      expect(isPondSeason(season)).toBe(true);
    }
    for (const value of ['été', 'Hiver', '', 'toString', null, 3]) {
      expect(isPondSeason(value)).toBe(false);
    }
  });

  it('dayOfYear part du jour donné', () => {
    expect(dayOfYear(0, 22)).toBe(22);
    expect(dayOfYear(2 * DAY, 364)).toBeCloseTo(1, 9);
    expect(dayOfYear(Number.NaN, 40)).toBe(40);
  });

  it('chaque saison de capture tombe dans sa saison', () => {
    for (const season of ['printemps', 'ete', 'automne', 'hiver'] as const) {
      expect(seasonOfDay(SEASON_CAPTURE_DAYS[season])).toBe(season);
    }
  });

  it('hiver : eau froide dès t = 0, saison gardée au fil des pas et au tableau de bord', () => {
    const world = worldAt('bassin', 0) as MutableWorld;
    setWorldSeasonInPlace(world, 'hiver');
    expect(world.seasonStartDay).toBe(SEASON_CAPTURE_DAYS.hiver);
    expect(world.water.temperature).toBeCloseTo(MIN_POND_TEMPERATURE, 1);
    expect(world.water.ambient).toBe(world.water.temperature);
    const after = advance(world, 60 * 30);
    expect(after.seasonStartDay).toBe(SEASON_CAPTURE_DAYS.hiver);
    expect(after.water.ambient).toBeLessThan(COLD_DORMANT_TEMPERATURE);
    const sample = waterSample(after.water, 'bassin', after.tick, after.seasonStartDay);
    expect(dashboardSeason(sample)?.season).toBe('hiver');
    expect(dashboardSeason({ ...sample, seasonStartDay: undefined })?.season).toBe('printemps');
  });

  it('été : eau chaude au plus haut de la courbe', () => {
    const world = worldAt('bassin', 0) as MutableWorld;
    setWorldSeasonInPlace(world, 'ete');
    expect(world.water.temperature).toBeCloseTo(MAX_POND_TEMPERATURE, 6);
  });

  it('sans effet hors du bassin ou saisons coupées', () => {
    const tropical = worldAt('tropical', 0) as MutableWorld;
    const before = structuredClone(tropical);
    setWorldSeasonInPlace(tropical, 'hiver');
    expect(tropical).toEqual(before);
    const off = worldAt('bassin', 0) as MutableWorld;
    setWorldSeasonsInPlace(off, false);
    const offBefore = structuredClone(off);
    setWorldSeasonInPlace(off, 'hiver');
    expect(off).toEqual(offBefore);
  });

  it('waterSample ne reprend le jour de départ qu’avec une température ambiante', () => {
    const water = worldAt('tropical', 0).water;
    expect(waterSample(water, 'tropical', 0, 22).seasonStartDay).toBeUndefined();
  });
});

describe('saisons du bassin : saison montrée à l’image (issue #883)', () => {
  it('au bassin, la saison du jour courant', () => {
    const world = worldAt('bassin', 0) as MutableWorld;
    expect(visiblePondSeason(world)).toBe('printemps');
    for (const season of ['printemps', 'ete', 'automne', 'hiver'] as const) {
      setWorldSeasonInPlace(world, season);
      expect(visiblePondSeason(world)).toBe(season);
    }
  });

  it('suit le calendrier au fil du temps, passage d’année compris', () => {
    const base = { environment: 'bassin', seasonStartDay: 333 } as const;
    expect(visiblePondSeason({ ...base, time: 0 })).toBe('automne');
    expect(visiblePondSeason({ ...base, time: 1 * DAY })).toBe('hiver');
    expect(visiblePondSeason({ ...base, time: 40 * DAY })).toBe('hiver');
    expect(visiblePondSeason({ ...base, time: Number.NaN })).toBe('automne');
  });

  it('null hors du bassin ou saisons coupées', () => {
    expect(visiblePondSeason(worldAt('tropical', 0))).toBeNull();
    const off = worldAt('bassin', 0) as MutableWorld;
    setWorldSeasonsInPlace(off, false);
    expect(visiblePondSeason(off)).toBeNull();
  });
});
