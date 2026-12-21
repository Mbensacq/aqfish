// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  HEATWAVE_COOL,
  HEATWAVE_DAYS,
  HEATWAVE_RATION,
  HEATWAVE_SCENARIO,
  HEATWAVE_START_DAY,
  HEATWAVE_START_WATER,
  KOI_PREFERRED,
} from './classroom-scenario-heatwave';
import { OVERFED_DROPS } from './classroom-scenario-overfeeding';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace, MEAN_PELLET_MASS } from './ecosystem-step';
import { environmentWater } from './environment';
import { FOOD_PER_DROP } from './food';
import { addDecayedFoodInPlace } from './food-decay';
import { SICK_HEALTH } from './health-summary';
import { initialMaintenance, maintenanceDone } from './maintenance';
import {
  dayOfYear,
  MAX_POND_TEMPERATURE,
  pondTemperatureOnDay,
  seasonOfDay,
  visiblePondSeason,
} from './pond-season';
import { parseWorld, serializeWorld } from './save';
import { scenarioCurveSeries } from './scenario-curve';
import { validateScenario } from './scenario-validation';
import { waterLiters, type MutableWaterState } from './water';
import { COMPOUND_THRESHOLDS, TEMPERATURE_THRESHOLDS, waterQuality } from './water-quality';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti : la durée de la séance à la vitesse ×4 que donnent les consignes. */
const ALLOWED = HEATWAVE_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
  elapsed: number;
  /** Ammoniaque la plus haute relevée, en mg/L. */
  highest: number;
  /** Secondes simulées avant que l'eau passe sous `HEATWAVE_COOL` ; `null` : jamais. */
  coolAt: number | null;
}

function startRun(): Run {
  const world = scenarioStartWorld(HEATWAVE_SCENARIO);
  const progress = startScenario(HEATWAVE_SCENARIO, scenarioFacts(world));
  return { world, progress, elapsed: 0, highest: world.water.ammonia, coolAt: null };
}

function follow(run: Run): void {
  run.progress = advanceScenario(HEATWAVE_SCENARIO, run.progress, scenarioFacts(run.world));
}

/** Test de l'eau noté maintenant au calendrier (bouton « Fait »). */
function noteWaterTest(run: Run): void {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(world.time),
    'waterTest',
    world.time,
  );
  follow(run);
}

/**
 * Repas de `drops` clics de `FOOD_PER_DROP` granulés : les koïs mangent jusqu'à ne plus avoir
 * faim (`feedAnimalsInPlace`), le reste pourrit au fond (`addDecayedFoodInPlace`), comme dans
 * « L'hiver au bassin » (`classroom-scenarios-hiver.spec.ts`).
 */
function mealInPlace(world: MutableWorld, drops: number): void {
  const eaten = feedAnimalsInPlace(world);
  world.nextFoodId += FOOD_PER_DROP * drops;
  const rest = drops * FOOD_PER_DROP * MEAN_PELLET_MASS - eaten;
  if (rest > 0) {
    addDecayedFoodInPlace(
      world.water as MutableWaterState,
      rest,
      waterLiters(environmentWater(world)),
    );
  }
}

/** Avance `run` jusqu'à `until` secondes, un repas de `drops` clics au début de chaque jour. */
function runFor(run: Run, until: number, drops: number): void {
  while (run.elapsed < until) {
    if (run.elapsed % DAY === 0) {
      mealInPlace(run.world, drops);
    }
    advanceEcosystemInPlace(run.world, BIG_STEP);
    run.elapsed += BIG_STEP;
    run.highest = Math.max(run.highest, run.world.water.ammonia);
    if (run.coolAt === null && run.world.water.temperature <= HEATWAVE_COOL) {
      run.coolAt = run.elapsed;
    }
    follow(run);
  }
}

describe('scénario « La canicule au bassin » (#1211)', () => {
  const start = scenarioStartWorld(HEATWAVE_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(HEATWAVE_SCENARIO, facts);

  it('valide, proposé trentième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(HEATWAVE_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('canicule-bassin')).toBe(HEATWAVE_SCENARIO);
    // Proposé juste avant « La nageoire qui s’effiloche » (#1225) et « Le velours n’est pas des
    // points blancs » (#1226), ajoutés après lui.
    expect(CLASSROOM_SCENARIOS.at(-30)).toBe(HEATWAVE_SCENARIO);
    expect(HEATWAVE_SCENARIO.level).toBe('intermediaire');
    expect(HEATWAVE_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'ration',
      'cool',
      'heatwave',
    ]);
    for (const step of HEATWAVE_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    // Courbe de l'ammoniaque : la première mesure suivie est la ration, et la dernière consigne
    // demande de suivre la courbe NH₃/NH₄⁺.
    expect(scenarioCurveSeries(HEATWAVE_SCENARIO)).toBe('ammonia');
  });

  it('bac de départ : bassin, trois koïs, filtre mûr, plein été, eau d’une canicule', () => {
    expect(start.environment).toBe('bassin');
    expect(start.water.filter).toBe(1);
    expect(start.entities.map((animal) => animal.species)).toEqual(['koi', 'koi', 'koi']);
    expect(start.time).toBe(start.tick * SIM_DT);
    expect(dayOfYear(start.time)).toBeCloseTo(HEATWAVE_START_DAY, 6);
    expect(seasonOfDay(HEATWAVE_START_DAY)).toBe('ete');
    expect(visiblePondSeason(start)).toBe('ete');
    expect(start.water.ambient).toBeCloseTo(pondTemperatureOnDay(HEATWAVE_START_DAY), 6);
    expect(start.water.ambient!).toBeCloseTo(MAX_POND_TEMPERATURE, 6);
    expect(start.water.temperature).toBe(HEATWAVE_START_WATER);
    expect(HEATWAVE_START_WATER).toBeGreaterThan(KOI_PREFERRED.max);
  });

  it('au départ, l’eau est « à surveiller » par sa seule température, sans composé en cause', () => {
    const gap = start.water.temperature - start.water.ambient!;
    expect(gap).toBeGreaterThanOrEqual(TEMPERATURE_THRESHOLDS.watch);
    expect(gap).toBeLessThan(TEMPERATURE_THRESHOLDS.bad);
    expect(waterQuality(start.water, start.environment)).toBe('a-surveiller');
    const tempered = { ...start.water, temperature: start.water.ambient! };
    expect(waterQuality(tempered, start.environment)).toBe('bonne');
  });

  it('exporté puis réimporté : même pas, même saison, même eau chaude', () => {
    const parsed = parseWorld(serializeWorld(start));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    expect(parsed.world.tick).toBe(start.tick);
    expect(visiblePondSeason(parsed.world)).toBe('ete');
    expect(parsed.world.water.temperature).toBe(HEATWAVE_START_WATER);
  });

  it('la ration se coche avec un clic par jour, pas avec deux, ni avec une poignée', () => {
    const ration = HEATWAVE_SCENARIO.steps[1].condition;
    expect(ration).toEqual({ kind: 'ration-at-most', pellets: HEATWAVE_RATION });
    const fed = (pellets: number, days: number) => ({
      ...facts,
      foodDropped: facts.foodDropped + pellets,
      time: facts.time + days * DAY,
    });
    expect(conditionMet(ration, progress, fed(FOOD_PER_DROP, 0))).toBe(true);
    expect(conditionMet(ration, progress, fed(2 * FOOD_PER_DROP, 0))).toBe(false);
    expect(conditionMet(ration, progress, fed(OVERFED_DROPS * FOOD_PER_DROP, 0))).toBe(false);
  });

  it('la température se coche à 25 °C, pas au-dessus', () => {
    const cool = HEATWAVE_SCENARIO.steps[2].condition;
    expect(conditionMet(cool, progress, { ...facts, temperature: HEATWAVE_COOL })).toBe(true);
    expect(conditionMet(cool, progress, { ...facts, temperature: HEATWAVE_COOL + 0.1 })).toBe(
      false,
    );
  });
});

describe('« La canicule au bassin » à gros pas : la ration et l’ammoniaque (#1211)', () => {
  it(
    'ration réduite : l’eau passe sous 25 °C en moins d’un jour, l’ammoniaque reste basse, koïs en bonne santé, toutes les consignes cochées',
    () => {
      const run = startRun();
      noteWaterTest(run);
      runFor(run, ALLOWED, 1);
      expect(run.coolAt).not.toBeNull();
      expect(run.coolAt!).toBeLessThan(DAY);
      expect(run.highest).toBeLessThan(COMPOUND_THRESHOLDS.ammonia.watch / 2);
      expect(run.world.entities).toHaveLength(3);
      for (const koi of run.world.entities) {
        expect(koi.health ?? 1).toBeGreaterThanOrEqual(SICK_HEALTH);
      }
      expect(run.elapsed).toBeGreaterThanOrEqual(HEATWAVE_DAYS * DAY);
      expect(run.progress.done).toBe(HEATWAVE_SCENARIO.steps.length);
    },
    LONG_TEST_MS,
  );

  it(
    'poignée par jour : l’ammoniaque monte au moins trois fois plus haut, la ration ne se coche jamais ; résultat identique d’une partie à l’autre',
    () => {
      const reduced = startRun();
      noteWaterTest(reduced);
      runFor(reduced, ALLOWED, 1);
      const handful = startRun();
      noteWaterTest(handful);
      runFor(handful, ALLOWED, OVERFED_DROPS);
      expect(handful.highest).toBeGreaterThan(3 * reduced.highest);
      expect(handful.progress.done).toBe(1);
      const again = startRun();
      noteWaterTest(again);
      runFor(again, ALLOWED, OVERFED_DROPS);
      expect(again.highest).toBe(handful.highest);
      expect(again.world.water).toEqual(handful.world.water);
    },
    LONG_TEST_MS,
  );
});
