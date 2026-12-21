// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ClassroomScenario,
  type ScenarioProgress,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import { OVERFED_DROPS } from './classroom-scenario-overfeeding';
import {
  WINTER_COLD,
  WINTER_DAYS,
  WINTER_RATION,
  WINTER_SCENARIO,
  WINTER_START_DAY,
  WINTER_START_WATER,
} from './classroom-scenario-winter';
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
  coldRest,
  dayOfYear,
  pondTemperatureOnDay,
  seasonOfDay,
  visiblePondSeason,
} from './pond-season';
import { parseWorld, savedWorld, serializeWorld } from './save';
import { scenarioCurveSeries } from './scenario-curve';
import { waterLiters, type MutableWaterState } from './water';
import { COMPOUND_THRESHOLDS } from './water-quality';
import { ageSeconds } from './aging';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti : la durée de la séance à la vitesse ×4 que donnent les consignes. */
const ALLOWED = WINTER_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
  elapsed: number;
  /** Ammoniaque la plus haute relevée, en mg/L. */
  highest: number;
  /** Secondes simulées avant que l'eau passe sous `WINTER_COLD` ; `null` : jamais. */
  coldAt: number | null;
}

function startRun(): Run {
  const world = scenarioStartWorld(WINTER_SCENARIO);
  const progress = startScenario(WINTER_SCENARIO, scenarioFacts(world));
  return { world, progress, elapsed: 0, highest: world.water.ammonia, coldAt: null };
}

function follow(run: Run): void {
  run.progress = advanceScenario(WINTER_SCENARIO, run.progress, scenarioFacts(run.world));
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
 * « Trop à manger » (`classroom-scenarios-restes.spec.ts`).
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
    if (run.coldAt === null && run.world.water.temperature <= WINTER_COLD) {
      run.coldAt = run.elapsed;
    }
    follow(run);
  }
}

describe('scénario « L’hiver au bassin » (#1191)', () => {
  const start = scenarioStartWorld(WINTER_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(WINTER_SCENARIO, facts);

  it('valide, proposé trente-troisième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(WINTER_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('hiver-bassin')).toBe(WINTER_SCENARIO);
    // Proposé juste avant « Le courant de la rivière » (#1192), « Les œufs du triton » (#1210) et
    // « La canicule au bassin » (#1211), puis « La nageoire qui s’effiloche » (#1225) et « Le
    // velours n’est pas des points blancs » (#1226), ajoutés après lui.
    expect(CLASSROOM_SCENARIOS.at(-33)).toBe(WINTER_SCENARIO);
    expect(WINTER_SCENARIO.level).toBe('intermediaire');
    expect(WINTER_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'cold',
      'ration',
      'winter',
    ]);
    for (const step of WINTER_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    expect(scenarioCurveSeries(WINTER_SCENARIO)).toBe('temperature');
  });

  it('bac de départ : bassin, trois koïs, filtre mûr, fin de l’automne, eau d’un redoux', () => {
    expect(start.environment).toBe('bassin');
    expect(start.water.filter).toBe(1);
    expect(start.entities.map((animal) => animal.species)).toEqual(['koi', 'koi', 'koi']);
    expect(start.time).toBe(start.tick * SIM_DT);
    expect(start.seasonStartDay).toBeUndefined();
    expect(dayOfYear(start.time)).toBeCloseTo(WINTER_START_DAY, 6);
    expect(visiblePondSeason(start)).toBe('automne');
    expect(seasonOfDay(WINTER_START_DAY)).toBe('automne');
    expect(start.water.ambient).toBeCloseTo(pondTemperatureOnDay(WINTER_START_DAY), 6);
    expect(start.water.ambient!).toBeLessThan(WINTER_COLD);
    expect(start.water.temperature).toBe(WINTER_START_WATER);
    expect(start.water.temperature).toBeGreaterThan(WINTER_COLD);
  });

  it('les koïs de départ ont l’âge habituel : peuplées après le saut de calendrier', () => {
    const summer: ClassroomScenario = {
      ...WINTER_SCENARIO,
      start: { ...WINTER_SCENARIO.start, dayOfYear: undefined },
    };
    const reference = scenarioStartWorld(summer);
    expect(reference.tick).toBe(0);
    const ages = start.entities.map((koi) => ageSeconds(koi, start.seed, start.time));
    const expected = reference.entities.map((koi) => ageSeconds(koi, reference.seed, 0));
    expect(ages).toEqual(expected);
  });

  it('exporté puis réimporté : même pas, même saison, aucun champ nouveau dans la sauvegarde', () => {
    const saved = savedWorld(start);
    expect(Object.keys(saved)).not.toContain('seasonStartDay');
    expect(Object.keys(saved)).not.toContain('dayOfYear');
    const reference = savedWorld(
      scenarioStartWorld({
        ...WINTER_SCENARIO,
        start: { ...WINTER_SCENARIO.start, dayOfYear: undefined },
      }),
    );
    expect(Object.keys(saved).sort()).toEqual(Object.keys(reference).sort());
    const parsed = parseWorld(serializeWorld(start));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) {
      return;
    }
    const world = parsed.world;
    expect(world.tick).toBe(start.tick);
    expect(world.time).toBe(start.time);
    expect(visiblePondSeason(world)).toBe('automne');
    expect(world.water.temperature).toBe(WINTER_START_WATER);
    expect(world.water.ambient).toBeCloseTo(start.water.ambient!, 9);
  });

  it('la ration se coche avec un clic par jour, jamais avec la poignée de l’été', () => {
    const ration = WINTER_SCENARIO.steps[2].condition;
    expect(ration).toEqual({ kind: 'ration-at-most', pellets: WINTER_RATION });
    const fed = (pellets: number, days: number) => ({
      ...facts,
      foodDropped: facts.foodDropped + pellets,
      time: facts.time + days * DAY,
    });
    expect(conditionMet(ration, progress, fed(FOOD_PER_DROP, 0))).toBe(true);
    expect(conditionMet(ration, progress, fed(OVERFED_DROPS * FOOD_PER_DROP, 0))).toBe(false);
    expect(conditionMet(ration, progress, fed(OVERFED_DROPS * FOOD_PER_DROP, WINTER_DAYS))).toBe(
      false,
    );
  });
});

describe('« L’hiver au bassin » à gros pas : la ration et l’ammoniaque (#1191)', () => {
  it(
    'ration réduite : l’eau passe sous 10 °C en moins d’un demi-jour, l’ammoniaque reste sous « à surveiller », koïs en bonne santé, toutes les consignes cochées',
    () => {
      const run = startRun();
      noteWaterTest(run);
      runFor(run, ALLOWED, 1);
      expect(run.coldAt).not.toBeNull();
      expect(run.coldAt!).toBeLessThan(DAY / 2);
      expect(run.highest).toBeLessThan(COMPOUND_THRESHOLDS.ammonia.watch);
      expect(run.world.entities).toHaveLength(3);
      for (const koi of run.world.entities) {
        expect(koi.health ?? 1).toBeGreaterThanOrEqual(SICK_HEALTH);
        expect(coldRest(koi.species, run.world.water.temperature)).toBeGreaterThan(0);
      }
      expect(run.progress.done).toBe(WINTER_SCENARIO.steps.length);
    },
    LONG_TEST_MS,
  );

  it(
    'ration de l’été : la nourriture non mangée fait monter l’ammoniaque bien plus haut, la ration ne se coche jamais',
    () => {
      const reduced = startRun();
      noteWaterTest(reduced);
      runFor(reduced, ALLOWED, 1);
      const summer = startRun();
      noteWaterTest(summer);
      runFor(summer, ALLOWED, OVERFED_DROPS);
      // Écart montré : dans les 834 L du bassin, la poignée de l'été reste sous le seuil « à
      // surveiller », mais l'ammoniaque y monte au moins deux fois plus haut.
      expect(summer.highest).toBeGreaterThan(2 * reduced.highest);
      expect(summer.progress.done).toBe(2);
    },
    LONG_TEST_MS,
  );
});
