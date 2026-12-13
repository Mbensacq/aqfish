import { expect } from 'vitest';

import { environmentById, type EnvironmentId } from '../environment';
import { COMPOUND_THRESHOLDS } from '../water-quality';
import { createWorld } from '../world';
import type { World } from '../world-types';
import { NORMAL_CARE, type ScenarioCare, type ScenarioRecord } from './ecosystem-scenario';

/**
 * Aides des tests « bacs de départ stables » (#962, #967 ; lot 3 de l'édition grand public,
 * `docs/EDITION-GRAND-PUBLIC.md` § 8) : bac de départ d'un milieu, population multipliée, et
 * verdict « bonne sans mort ». Ce n'est pas une spec : l'importer n'enregistre aucun test.
 */

/** Délai d'un scénario long (voir `ecosystem-scenarios.spec.ts`, #839). */
export const SCENARIO_TIMEOUT_MS = 30_000;

/** Durée de la preuve de stabilité, en jours de jeu. */
export const STABLE_DAYS = 90;

/**
 * Entretien sans changement d'eau : les mêmes repas et les mêmes rinçages de l'éponge (#1163)
 * que l'entretien normal.
 */
export const NO_WATER_CHANGE: ScenarioCare = {
  feedEverySeconds: NORMAL_CARE.feedEverySeconds,
  filterRinseEveryDays: NORMAL_CARE.filterRinseEveryDays,
};

/** Part du seuil « à surveiller » des nitrates sous laquelle un bac a de la marge (#963). */
export const NITRATE_MARGIN = 0.9;

/** Monde de départ de `environment`, population multipliée par `factor`. */
export function starter(environment: EnvironmentId, factor = 1): World {
  const env = environmentById(environment);
  const population = env.population.map((p) => ({ species: p.species, count: p.count * factor }));
  return createWorld(1, population, [], env.decor, environment);
}

/** Identifiants des animaux de `world`, dans l'ordre. */
export function ids(world: World): number[] {
  return world.entities.map((e) => e.id);
}

/** Eau « bonne » tout du long, composés sous les seuils, aucun animal malade ni mort. */
export function expectGood(record: ScenarioRecord, start: World): void {
  expect(record.worstQuality).toBe('bonne');
  expect(record.firstWatchDay).toBeNull();
  expect(record.ammonia.value).toBeLessThan(COMPOUND_THRESHOLDS.ammonia.watch);
  expect(record.nitrite.value).toBeLessThan(COMPOUND_THRESHOLDS.nitrite.watch);
  expect(record.nitrate.value).toBeLessThan(COMPOUND_THRESHOLDS.nitrate.watch);
  expect(record.minHealth).toBe(1);
  expect(ids(record.world)).toEqual(ids(start));
}
