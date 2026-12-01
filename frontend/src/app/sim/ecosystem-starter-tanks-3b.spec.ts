import { describe, expect, it } from 'vitest';

import { parseWorld, serializeWorld } from './save';
import { tankCapacity } from './tank-capacity-limits';
import { NORMAL_CARE, runScenario } from './testing/ecosystem-scenario';
import {
  expectGood,
  ids,
  NITRATE_MARGIN,
  NO_WATER_CHANGE,
  SCENARIO_TIMEOUT_MS,
  STABLE_DAYS,
  starter,
} from './testing/starter-tanks';
import { COMPOUND_THRESHOLDS } from './water-quality';
import { createDefaultWorld } from './world';

/**
 * Bacs de départ stables, paludarium, récif et eau froide (issue #967, lot 3b de l'édition
 * grand public, `docs/EDITION-GRAND-PUBLIC.md` § 8, suite de #962) : 90 jours de jeu
 * d'entretien normal sans dégradation, marge des nitrates, et contre-épreuves (sans changement
 * d'eau, population doublée) là où le modèle dégrade le bac. Relevés et limites (paludarium,
 * eau froide à population doublée) dans `docs/ECOSYSTEME.md` § 4.
 */

const MILIEUX = ['paludarium', 'recif', 'eaufroide'] as const;

/** Six mois de jeu : horizon des contre-épreuves lentes (comme le bassin, #962). */
const HALF_YEAR_DAYS = 180;

describe('bacs de départ stables, paludarium, récif et eau froide (#967)', () => {
  it.each(MILIEUX)(
    '« %s », entretien normal, 90 jours de jeu : eau « bonne », aucun mort, nitrates avec marge',
    (environment) => {
      const world = createDefaultWorld(1, environment);
      const record = runScenario({ world, care: NORMAL_CARE, days: STABLE_DAYS });

      expectGood(record, world);
      expect(record.nitrate.value).toBeLessThanOrEqual(
        NITRATE_MARGIN * COMPOUND_THRESHOLDS.nitrate.watch,
      );
    },
    SCENARIO_TIMEOUT_MS,
  );

  it.each(MILIEUX)('le bac de départ « %s » reste dans sa capacité', (environment) => {
    expect(tankCapacity(createDefaultWorld(1, environment)).status.over).toBe(false);
  });

  it.each(MILIEUX)(
    'une sauvegarde du bac de départ « %s » se relit telle quelle : aucun animal ni plante perdu',
    (environment) => {
      const old = createDefaultWorld(1, environment);
      const result = parseWorld(serializeWorld(old));

      expect(result.ok).toBe(true);
      if (!result.ok) {
        return;
      }
      expect(result.world.environment).toBe(environment);
      expect(result.world.decor).toEqual(old.decor);
      expect(ids(result.world)).toEqual(ids(old));
    },
  );
});

describe('contre-épreuves du récif de départ (#967)', () => {
  it(
    'sans changement d’eau : « à surveiller » en quelques semaines, poissons affaiblis, « mauvaise » avant six mois',
    () => {
      const record = runScenario({
        world: starter('recif'),
        care: NO_WATER_CHANGE,
        days: HALF_YEAR_DAYS,
      });

      expect(record.firstWatchDay).toBeGreaterThanOrEqual(14);
      expect(record.firstWatchDay).toBeLessThanOrEqual(STABLE_DAYS);
      expect(record.firstBadDay).toBeGreaterThan(record.firstWatchDay!);
      expect(record.firstBadDay).toBeLessThanOrEqual(HALF_YEAR_DAYS);
      expect(record.minHealth).toBeLessThan(1);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'population doublée, sans changement d’eau : dégradé au moins 1,5 fois plus tôt',
    () => {
      const single = runScenario({
        world: starter('recif'),
        care: NO_WATER_CHANGE,
        days: HALF_YEAR_DAYS,
      });
      const doubled = runScenario({
        world: starter('recif', 2),
        care: NO_WATER_CHANGE,
        days: HALF_YEAR_DAYS,
      });

      expect(doubled.firstWatchDay).not.toBeNull();
      expect(doubled.firstWatchDay! * 1.5).toBeLessThanOrEqual(single.firstWatchDay!);
      expect(doubled.firstBadDay! * 1.5).toBeLessThanOrEqual(single.firstBadDay!);
    },
    SCENARIO_TIMEOUT_MS,
  );
});

describe('contre-épreuves de l’eau froide de départ (#967)', () => {
  it(
    'sans changement d’eau : l’eau s’acidifie et les axolotls s’affaiblissent entre trois et six mois',
    () => {
      const quarter = runScenario({
        world: starter('eaufroide'),
        care: NO_WATER_CHANGE,
        days: STABLE_DAYS,
      });
      const half = runScenario({
        world: starter('eaufroide'),
        care: NO_WATER_CHANGE,
        days: HALF_YEAR_DAYS,
      });

      expect(quarter.minHealth).toBe(1);
      expect(half.minHealth).toBeLessThan(1);
      expect(half.world.water.ph).toBeLessThan(quarter.world.water.ph);
      expect(half.world.water.ph).toBeLessThan(7);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'population doublée, sans changement d’eau : « à surveiller » avant six mois, quand le bac de départ reste « bonne »',
    () => {
      const single = runScenario({
        world: starter('eaufroide'),
        care: NO_WATER_CHANGE,
        days: HALF_YEAR_DAYS,
      });
      const doubled = runScenario({
        world: starter('eaufroide', 2),
        care: NO_WATER_CHANGE,
        days: HALF_YEAR_DAYS,
      });

      expect(single.firstWatchDay).toBeNull();
      expect(doubled.firstWatchDay).not.toBeNull();
      expect(doubled.nitrate.value).toBeGreaterThanOrEqual(COMPOUND_THRESHOLDS.nitrate.watch);
    },
    SCENARIO_TIMEOUT_MS,
  );
});
