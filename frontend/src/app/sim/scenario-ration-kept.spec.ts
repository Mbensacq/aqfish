// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  type ScenarioFacts,
  type ScenarioProgress,
} from './classroom-scenario';
import { OVERFED_DROPS } from './classroom-scenario-overfeeding';
import { WINTER_DAYS, WINTER_RATION, WINTER_SCENARIO } from './classroom-scenario-winter';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { FOOD_PER_DROP, MAX_FOOD } from './food';
import { MAX_SCENARIO_DAYS } from './scenario-bounds';
import { careUnreachable, rationKeptMet } from './scenario-care-conditions';
import { scenarioCurveSeries } from './scenario-curve';
import { validateScenario } from './scenario-validation';

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

describe('condition « ration-kept-days » (#1200)', () => {
  const progress = { startedAt: 1000, foodAtStart: 20 };
  const at = (pellets: number, seconds: number) => ({
    foodDropped: 20 + pellets,
    time: 1000 + seconds,
  });

  it('fausse avant le nombre de jours, même la ration tenue', () => {
    expect(rationKeptMet(5, 4, progress, at(5, 0))).toBe(false);
    expect(rationKeptMet(5, 4, progress, at(5, 4 * DAY - 1))).toBe(false);
    expect(rationKeptMet(5, 4, progress, at(5, 4 * DAY))).toBe(true);
  });

  it('fausse sans aucun repas, quel que soit le temps passé', () => {
    expect(rationKeptMet(5, 4, progress, at(0, 4 * DAY))).toBe(false);
    expect(rationKeptMet(5, 4, progress, at(0, MAX_SCENARIO_DAYS * DAY))).toBe(false);
  });

  it('au bout des jours, fausse si la moyenne dépasse la ration, vraie à la ration exacte', () => {
    // 4 jours écoulés : 5 jours entamés, 25 granulés au plus.
    expect(rationKeptMet(5, 4, progress, at(25, 4 * DAY))).toBe(true);
    expect(rationKeptMet(5, 4, progress, at(26, 4 * DAY))).toBe(false);
  });

  it('un temps antérieur au départ ne compte jamais pour des jours écoulés', () => {
    expect(rationKeptMet(5, 1, progress, at(5, -5 * DAY))).toBe(false);
  });

  it('atteignable seulement pour des granulés dans [1, MAX_FOOD] et des jours dans [1, MAX_SCENARIO_DAYS]', () => {
    const kept = (pellets: number, days: number) =>
      careUnreachable({ kind: 'ration-kept-days', pellets, days });
    expect(kept(1, 1)).toBeNull();
    expect(kept(MAX_FOOD, MAX_SCENARIO_DAYS)).toBeNull();
    for (const pellets of [0, MAX_FOOD + 1, 2.5, Number.NaN]) {
      expect(kept(pellets, 4), String(pellets)).toContain('granulés par jour');
    }
    for (const days of [0, MAX_SCENARIO_DAYS + 1, 1.5, Number.NaN, Infinity]) {
      expect(kept(5, days), String(days)).toContain('jours de jeu');
    }
  });
});

describe('« L’hiver au bassin » : la ration contrôlée jusqu’à la dernière consigne (#1200)', () => {
  const start = scenarioFacts(scenarioStartWorld(WINTER_SCENARIO));
  /** Arrivé à la consigne « Réduire la ration », sans repas encore. */
  const atRation: ScenarioProgress = {
    scenario: WINTER_SCENARIO.id,
    startedAt: start.time,
    foodAtStart: start.foodDropped,
    done: 2,
  };
  /** Instantané `days` jours après le départ, `drops` clics donnés depuis le départ. */
  const after = (days: number, drops: number): ScenarioFacts => ({
    ...start,
    time: start.time + days * DAY,
    foodDropped: start.foodDropped + drops * FOOD_PER_DROP,
  });

  it('dernière consigne : la ration d’hiver tenue jusqu’au dernier jour, toujours valide', () => {
    const winter = WINTER_SCENARIO.steps[3];
    expect(winter.id).toBe('winter');
    expect(winter.condition).toEqual({
      kind: 'ration-kept-days',
      pellets: WINTER_RATION,
      days: WINTER_DAYS,
    });
    expect(validateScenario(WINTER_SCENARIO)).toEqual({ ok: true });
    expect(conditionMet(winter.condition, atRation, start)).toBe(false);
    expect(scenarioCurveSeries(WINTER_SCENARIO)).toBe('temperature');
  });

  it('un clic par jour : la ration puis les premiers froids se cochent', () => {
    let progress = advanceScenario(WINTER_SCENARIO, atRation, after(0, 1));
    expect(progress.done).toBe(3);
    progress = advanceScenario(WINTER_SCENARIO, progress, after(WINTER_DAYS, WINTER_DAYS + 1));
    expect(progress.done).toBe(WINTER_SCENARIO.steps.length);
  });

  it('trop nourrir après la consigne de ration retient la dernière, jusqu’à ce que la moyenne redescende', () => {
    let progress = advanceScenario(WINTER_SCENARIO, atRation, after(0, 1));
    expect(progress.done).toBe(3);
    // Poignée de l'été le lendemain : 1 + 12 clics, soit 13 jours entamés de ration d'hiver.
    const drops = 1 + OVERFED_DROPS;
    progress = advanceScenario(WINTER_SCENARIO, progress, after(WINTER_DAYS, drops));
    expect(progress.done).toBe(3);
    progress = advanceScenario(WINTER_SCENARIO, progress, after(drops - 1 - 1e-6, drops));
    expect(progress.done).toBe(3);
    progress = advanceScenario(WINTER_SCENARIO, progress, after(drops - 1, drops));
    expect(progress.done).toBe(WINTER_SCENARIO.steps.length);
  });
});
