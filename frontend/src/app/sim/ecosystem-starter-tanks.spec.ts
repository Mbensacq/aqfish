import { describe, expect, it } from 'vitest';

import { DEFAULT_DECOR } from './decor';
import { environmentById, type EnvironmentId } from './environment';
import { parseWorld, serializeWorld } from './save';
import { canAdd, populationOf } from './tank-capacity';
import { realWaterLiters } from './tank-water-volume';
import {
  NORMAL_CARE,
  runScenario,
  type ScenarioCare,
  type ScenarioRecord,
} from './testing/ecosystem-scenario';
import { COMPOUND_THRESHOLDS } from './water-quality';
import { createDefaultWorld, createWorld } from './world';
import type { World } from './world-types';

/**
 * Bacs de départ stables, tropical et bassin à koïs (issue #962, lot 3a de l'édition grand
 * public, `docs/EDITION-GRAND-PUBLIC.md` § 8) : 90 jours de jeu d'entretien normal sans
 * dégradation, et contre-épreuves (sans changement d'eau, population doublée) qui dégradent le
 * bac dans un délai réaliste. Relevés dans `docs/ECOSYSTEME.md` § 4.
 */

/** Délai d'un scénario long (voir `ecosystem-scenarios.spec.ts`, #839). */
const SCENARIO_TIMEOUT_MS = 30_000;

/** Durée de la preuve de stabilité, en jours de jeu. */
const STABLE_DAYS = 90;

/** Entretien sans changement d'eau : les mêmes repas que l'entretien normal. */
const NO_WATER_CHANGE: ScenarioCare = { feedEverySeconds: NORMAL_CARE.feedEverySeconds };

/** Monde de départ de `environment`, population multipliée par `factor`. */
function starter(environment: EnvironmentId, factor = 1): World {
  const env = environmentById(environment);
  const population = env.population.map((p) => ({ species: p.species, count: p.count * factor }));
  return createWorld(1, population, [], env.decor, environment);
}

function ids(world: World): number[] {
  return world.entities.map((e) => e.id);
}

function expectGood(record: ScenarioRecord, start: World): void {
  expect(record.worstQuality).toBe('bonne');
  expect(record.firstWatchDay).toBeNull();
  expect(record.ammonia.value).toBeLessThan(COMPOUND_THRESHOLDS.ammonia.watch);
  expect(record.nitrite.value).toBeLessThan(COMPOUND_THRESHOLDS.nitrite.watch);
  expect(record.nitrate.value).toBeLessThan(COMPOUND_THRESHOLDS.nitrate.watch);
  expect(record.minHealth).toBe(1);
  expect(ids(record.world)).toEqual(ids(start));
}

describe('bacs de départ stables, tropical et bassin (#962)', () => {
  it.each(['tropical', 'bassin'] as const)(
    '« %s », entretien normal, 90 jours de jeu : eau « bonne », aucun mort, composés sous les seuils',
    (environment) => {
      const world = createDefaultWorld(1, environment);
      const record = runScenario({ world, care: NORMAL_CARE, days: STABLE_DAYS });

      expectGood(record, world);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'tropical, entretien normal : pic de nitrates au plus à 90 % du seuil « à surveiller » (radeaux de salvinia, #963)',
    () => {
      const record = runScenario({
        world: createDefaultWorld(1, 'tropical'),
        care: NORMAL_CARE,
        days: STABLE_DAYS,
      });

      expect(record.nitrate.value).toBeLessThanOrEqual(0.9 * COMPOUND_THRESHOLDS.nitrate.watch);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'tropical sans changement d’eau : « à surveiller » en quelques semaines, « mauvaise » avant 3 mois',
    () => {
      const record = runScenario({
        world: starter('tropical'),
        care: NO_WATER_CHANGE,
        days: STABLE_DAYS,
      });

      expect(record.firstWatchDay).toBeGreaterThanOrEqual(14);
      expect(record.firstWatchDay).toBeLessThanOrEqual(42);
      expect(record.firstBadDay).toBeGreaterThan(record.firstWatchDay!);
      expect(record.firstBadDay).toBeLessThanOrEqual(STABLE_DAYS);
      expect(record.maxAlgae).toBeGreaterThan(0);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'tropical à population doublée, entretien normal : pic de nitrites en quelques jours, algues, nitrates bien au-dessus du seuil',
    () => {
      const record = runScenario({
        world: starter('tropical', 2),
        care: NORMAL_CARE,
        days: STABLE_DAYS,
      });

      // Depuis #963, les radeaux de salvinia retiennent assez de nitrates pour que le bac
      // surpeuplé reste « à surveiller » sans passer « mauvaise » en 90 jours : la surcharge se
      // voit aux nitrites, aux algues et à des nitrates une fois et demie au-dessus du seuil.
      expect(record.firstWatchDay).toBeLessThanOrEqual(7);
      expect(record.nitrite.value).toBeGreaterThanOrEqual(COMPOUND_THRESHOLDS.nitrite.watch);
      expect(record.nitrate.value).toBeGreaterThanOrEqual(1.5 * COMPOUND_THRESHOLDS.nitrate.watch);
      expect(record.maxAlgae).toBeGreaterThan(0);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'bassin sans changement d’eau : « à surveiller » entre 1 et 6 mois',
    () => {
      const record = runScenario({ world: starter('bassin'), care: NO_WATER_CHANGE, days: 180 });

      expect(record.firstWatchDay).toBeGreaterThanOrEqual(30);
      expect(record.firstWatchDay).toBeLessThanOrEqual(180);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'bassin à population doublée, sans changement d’eau : dégradé au moins 1,5 fois plus tôt',
    () => {
      const single = runScenario({ world: starter('bassin'), care: NO_WATER_CHANGE, days: 180 });
      const doubled = runScenario({
        world: starter('bassin', 2),
        care: NO_WATER_CHANGE,
        days: 180,
      });

      expect(doubled.firstWatchDay).not.toBeNull();
      expect(doubled.firstWatchDay! * 1.5).toBeLessThanOrEqual(single.firstWatchDay!);
      expect(doubled.firstBadDay).not.toBeNull();
    },
    SCENARIO_TIMEOUT_MS,
  );

  it('le bac tropical de départ reste sous la capacité : un néon de plus y entre encore', () => {
    const world = createDefaultWorld(1, 'tropical');
    const liters = realWaterLiters(world);

    expect(canAdd({ liters, population: populationOf(world) }, 'neon').ok).toBe(true);
  });

  it('une sauvegarde du bac tropical de départ se relit telle quelle : aucun animal ni plante perdu', () => {
    const old = createDefaultWorld(1, 'tropical');
    const result = parseWorld(serializeWorld(old));

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.world.decor).toEqual(old.decor);
    expect(ids(result.world)).toEqual(ids(old));
  });

  it('une sauvegarde tropicale d’avant #963 (décor sans radeaux) se relit sans radeaux ajoutés', () => {
    const env = environmentById('tropical');
    const old = createWorld(1, env.population, [], DEFAULT_DECOR, 'tropical');
    const result = parseWorld(serializeWorld(old));

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.world.decor).toEqual(DEFAULT_DECOR);
    expect(ids(result.world)).toEqual(ids(old));
  });
});
