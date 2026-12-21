// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  ALGAE_BAD_COVERAGE,
  ALGAE_LIGHT_LIMIT_HOURS,
  ALGAE_NITRATE_LIMIT,
  ALGAE_PATCH_COUNT,
  ALGAE_WATCH_COVERAGE,
  algaeCoverage,
  algaeLevel,
  scrapeAlgaeInPlace,
} from './algae';
import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ScenarioProgress,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import {
  ALGAE_LIGHT_POPULATION,
  ALGAE_LIGHT_SCENARIO,
  ALGAE_LIGHT_SCRAPED_MAX,
  ALGAE_LIGHT_START_COVER,
  ALGAE_LIGHT_START_HOURS,
  ALGAE_LIGHT_START_NITRATE,
  ALGAE_LIGHT_TARGET_COVER,
  classroomScenarioById,
} from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { maintenanceDone, initialMaintenance } from './maintenance';
import type { MutableWaterState } from './water';
import { cloneWorld, setWorldLightingInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** `world` avancé de `seconds` secondes simulées à gros pas, en place, nourri chaque jour de jeu. */
function advanceBig(world: MutableWorld, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    if (elapsed % DEFAULT_DAY_LENGTH_SECONDS === 0) {
      feedAnimalsInPlace(world);
    }
    advanceEcosystemInPlace(world, BIG_STEP);
  }
}

/** Retire à la raclette les `count` premières plaques encore couvertes de `world`. */
function scrape(world: MutableWorld, count: number): void {
  const water = world.water as MutableWaterState;
  let left = count;
  for (let index = 0; index < ALGAE_PATCH_COUNT && left > 0; index++) {
    if (scrapeAlgaeInPlace(water, index)) {
      left--;
    }
  }
}

describe('scénario « Trop de lumière, trop d’algues » (#1145)', () => {
  const start = scenarioStartWorld(ALGAE_LIGHT_SCENARIO);
  const progress = startScenario(ALGAE_LIGHT_SCENARIO, scenarioFacts(start));

  it('valide, proposé, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(ALGAE_LIGHT_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('trop-de-lumiere')).toBe(ALGAE_LIGHT_SCENARIO);
    expect(ALGAE_LIGHT_SCENARIO.steps.map((step) => step.id)).toEqual([
      'light',
      'note',
      'scrape',
      'coverage',
    ]);
    const facts = scenarioFacts(start);
    for (const step of ALGAE_LIGHT_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, néons, 14 h de lampe, vitres couvertes, nitrates bas', () => {
    const facts = scenarioFacts(start);
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.entities.length).toBe(ALGAE_LIGHT_POPULATION[0].count);
    expect(facts.lighting).toBe(ALGAE_LIGHT_START_HOURS);
    expect(facts.algaeVisible).toBe(ALGAE_PATCH_COUNT);
    expect(facts.algaeCoverage).toBeCloseTo(ALGAE_LIGHT_START_COVER, 12);
    expect(algaeLevel(facts.algaeCoverage)).toBe('grave');
    expect(ALGAE_LIGHT_START_COVER).toBe(ALGAE_BAD_COVERAGE);
    expect(start.water.nitrate).toBe(ALGAE_LIGHT_START_NITRATE);
    expect(ALGAE_LIGHT_START_NITRATE).toBeLessThan(ALGAE_NITRATE_LIMIT);
  });

  it('seuils cohérents : 10 h, la moitié des plaques, sous l’alerte « prolifération »', () => {
    expect(ALGAE_LIGHT_SCENARIO.steps[0].condition).toEqual({
      kind: 'lighting-at-most',
      hours: ALGAE_LIGHT_LIMIT_HOURS,
    });
    expect(ALGAE_LIGHT_SCRAPED_MAX).toBe(4);
    expect(ALGAE_LIGHT_TARGET_COVER).toBeLessThan(ALGAE_WATCH_COVERAGE);
    // La moitié des plaques à 60 % couvre encore 30 % des vitres : il faut racler davantage.
    expect((ALGAE_LIGHT_SCRAPED_MAX * ALGAE_LIGHT_START_COVER) / ALGAE_PATCH_COUNT).toBeGreaterThan(
      ALGAE_LIGHT_TARGET_COVER,
    );
  });

  it('à 14 h d’éclairage les algues poussent ; ramené à 10 h, elles ne repoussent plus', () => {
    const lit = cloneWorld(start);
    advanceBig(lit, 300);
    expect(scenarioFacts(lit).algaeCoverage).toBeGreaterThan(ALGAE_LIGHT_START_COVER);

    const dimmed = cloneWorld(start);
    expect(setWorldLightingInPlace(dimmed, ALGAE_LIGHT_LIMIT_HOURS)).toBe(true);
    advanceBig(dimmed, DEFAULT_DAY_LENGTH_SECONDS);
    expect(dimmed.water.nitrate).toBeLessThan(ALGAE_NITRATE_LIMIT);
    expect(scenarioFacts(dimmed).algaeCoverage).toBeCloseTo(ALGAE_LIGHT_START_COVER, 12);
  });

  it('du début à la réussite : lampe, relevé, raclette, taux d’algues sous 20 %', () => {
    const world = cloneWorld(start);
    let current: ScenarioProgress = progress;
    const next = () => {
      current = advanceScenario(ALGAE_LIGHT_SCENARIO, current, scenarioFacts(world));
      return current.done;
    };
    advanceBig(world, 300);
    expect(next()).toBe(0);

    expect(setWorldLightingInPlace(world, ALGAE_LIGHT_LIMIT_HOURS)).toBe(true);
    expect(next()).toBe(1);

    advanceBig(world, 60);
    world.maintenance = maintenanceDone(initialMaintenance(0), 'waterTest', world.time);
    expect(next()).toBe(2);

    scrape(world, 3);
    expect(next()).toBe(2);
    scrape(world, 1);
    expect(scenarioFacts(world).algaeVisible).toBe(ALGAE_LIGHT_SCRAPED_MAX);
    expect(next()).toBe(3);

    advanceBig(world, 120);
    expect(next()).toBe(3);
    scrape(world, 2);
    const coverage = algaeCoverage(world.water.algae);
    expect(coverage).toBeLessThanOrEqual(ALGAE_LIGHT_TARGET_COVER);
    expect(algaeLevel(coverage)).toBe('aucune');
    expect(next()).toBe(ALGAE_LIGHT_SCENARIO.steps.length);
  });

  it('racler sans réduire la lumière : la consigne en cours reste celle de la lampe', () => {
    const world = cloneWorld(start);
    scrape(world, ALGAE_PATCH_COUNT);
    expect(advanceScenario(ALGAE_LIGHT_SCENARIO, progress, scenarioFacts(world)).done).toBe(0);
  });
});
