// @vitest-environment node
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
 * d'eau, population doublée) là où le modèle dégrade le bac. Relevés et limites (nitrates du
 * paludarium absorbés par ses plantes, ADR 0202) dans `docs/ECOSYSTEME.md` § 4.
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

describe('contre-épreuves de l’eau froide de départ (#967, charge des axolotls #972)', () => {
  it(
    'sans changement d’eau : « à surveiller » en quelques semaines, l’eau s’acidifie, axolotls affaiblis avant six mois',
    () => {
      const record = runScenario({
        world: starter('eaufroide'),
        care: NO_WATER_CHANGE,
        days: HALF_YEAR_DAYS,
      });

      // Même borne que le récif et le tropical (aquariumscience.org, « Safe nitrate levels »).
      expect(record.firstWatchDay).toBeGreaterThanOrEqual(14);
      expect(record.firstWatchDay).toBeLessThanOrEqual(STABLE_DAYS);
      expect(record.firstBadDay).toBeGreaterThan(record.firstWatchDay!);
      expect(record.firstBadDay).toBeLessThanOrEqual(HALF_YEAR_DAYS);
      expect(record.world.water.ph).toBeLessThan(7);
      expect(record.minHealth).toBeLessThan(1);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'population doublée, entretien normal : dégradée en moins de 90 jours (#972)',
    () => {
      const record = runScenario({
        world: starter('eaufroide', 2),
        care: NORMAL_CARE,
        days: STABLE_DAYS,
      });

      expect(record.firstWatchDay).not.toBeNull();
      expect(record.firstWatchDay).toBeLessThan(STABLE_DAYS);
      // Depuis #1163, l'éponge rincée une fois par mois s'encrasse vite sous cette charge : ce
      // sont les nitrites, mal convertis, qui passent le seuil les premiers (vers le 19e jour),
      // avant les nitrates (≈ 19 mg/L au 90e jour, 20 avant #1163).
      expect(record.nitrite.value).toBeGreaterThanOrEqual(COMPOUND_THRESHOLDS.nitrite.watch);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'population doublée, sans changement d’eau : dégradé au moins 1,5 fois plus tôt',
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

      expect(doubled.firstWatchDay).not.toBeNull();
      expect(doubled.firstWatchDay! * 1.5).toBeLessThanOrEqual(single.firstWatchDay!);
      expect(doubled.firstBadDay! * 1.5).toBeLessThanOrEqual(single.firstBadDay!);
    },
    SCENARIO_TIMEOUT_MS,
  );
});

/** Un an de jeu : horizon de la contre-épreuve du paludarium. */
const YEAR_DAYS = 365;

describe('contre-épreuve du paludarium de départ (charge des sonneurs #972, option B de l’ADR 0207)', () => {
  it(
    'sans changement d’eau : l’eau reste « bonne » un an, mais s’acidifie et les sonneurs s’affaiblissent entre six mois et un an',
    () => {
      const half = runScenario({
        world: starter('paludarium'),
        care: NO_WATER_CHANGE,
        days: HALF_YEAR_DAYS,
      });
      const year = runScenario({
        world: starter('paludarium'),
        care: NO_WATER_CHANGE,
        days: YEAR_DAYS,
      });

      // Comportement voulu (option B de l'ADR 0207, #977) : bac planté stable à la Walstad,
      // les plantes côté eau absorbent l'azote des deux sonneurs ; l'eau reste « bonne ».
      expect(year.firstWatchDay).toBeNull();
      expect(year.worstQuality).toBe('bonne');
      expect(year.nitrate.value).toBeLessThan(COMPOUND_THRESHOLDS.nitrate.watch / 2);
      // Le manque d'entretien se voit ailleurs : le pH passe sous la tolérance du sonneur
      // (6 à 8, `sim/water-ph.ts`) et les sonneurs s'affaiblissent entre six mois et un an.
      expect(half.minHealth).toBe(1);
      expect(year.minHealth).toBeLessThan(1);
      expect(year.world.water.ph).toBeLessThan(6);
    },
    SCENARIO_TIMEOUT_MS,
  );
});
