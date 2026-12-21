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
import { validateScenario } from './scenario-validation';
import {
  SICK_FISH_CARRIERS,
  SICK_FISH_HEAT,
  SICK_FISH_POPULATION,
  SICK_FISH_SCENARIO,
} from './classroom-scenarios';
import { ICH_VISIBLE_AT } from './disease';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { TREATMENT_DAY_SECONDS } from './treatment';
import { WATER_TEMPERATURES } from './water';
import { cloneWorld, treatWorldInPlace } from './world';
import { stepDiseasesInPlace } from './world-step-life';
import type { MutableWorld, World } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins par seconde (`SIM_DT` = 1/60 s) : le compteur `tick` avance comme en jeu. */
const TICKS_PER_SECOND = 60;

/**
 * `world` avancé de `seconds` secondes simulées **à gros pas**, en place : l'écosystème
 * (`advanceEcosystemInPlace` : eau, santé, faim) puis les maladies et le traitement
 * (`stepDiseasesInPlace`), que l'avance à gros pas ne fait pas, avec le compteur de pas fins
 * avancé comme en jeu (tirages d'infection différents à chaque pas). Nourri chaque jour de jeu.
 */
function advanceBig(world: MutableWorld, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    if (elapsed % TREATMENT_DAY_SECONDS === 0) {
      feedAnimalsInPlace(world);
    }
    advanceEcosystemInPlace(world, BIG_STEP);
    world.tick += BIG_STEP * TICKS_PER_SECOND;
    stepDiseasesInPlace(world, BIG_STEP);
  }
}

/** Copie de `world` après le parcours jusqu'au traitement : points visibles, chaleur, une dose. */
function treated(world: World): MutableWorld {
  const copy = cloneWorld(world);
  advanceBig(copy, 2 * ICH_VISIBLE_AT);
  for (let degree = WATER_TEMPERATURES.tropical; degree < SICK_FISH_HEAT; degree++) {
    expect(treatWorldInPlace(copy, 'chaleur', 1).ok).toBe(true);
    advanceBig(copy, 120);
  }
  expect(treatWorldInPlace(copy, 'medicament', 1).ok).toBe(true);
  return copy;
}

describe('scénario « Le poisson malade » (#1133)', () => {
  const start = scenarioStartWorld(SICK_FISH_SCENARIO);
  const progress = startScenario(SICK_FISH_SCENARIO, scenarioFacts(start));

  it('valide, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(SICK_FISH_SCENARIO)).toEqual({ ok: true });
    const facts = scenarioFacts(start);
    for (const step of SICK_FISH_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, guppys et néons, un porteur sans signe, chauffage à 24 °C', () => {
    const facts = scenarioFacts(start);
    expect(start.environment).toBe('tropical');
    expect(start.entities.length).toBe(
      SICK_FISH_POPULATION.reduce((sum, group) => sum + group.count, 0),
    );
    expect(isFilterCycling(start.water)).toBe(false);
    expect(facts.ichInfected).toBe(SICK_FISH_CARRIERS);
    expect(facts.ichVisible).toBe(0);
    expect(facts.ichTreatment).toBe(false);
    expect(facts.heater).toBe(WATER_TEMPERATURES.tropical);
    expect(start.entities[0]).toMatchObject({ species: 'guppy', ich: 0 });
  });

  it('chaleur visée : le haut de la plage tolérée des néons, au-dessus de 24 °C', () => {
    expect(SICK_FISH_HEAT).toBe(26);
    expect(SICK_FISH_HEAT).toBeGreaterThan(WATER_TEMPERATURES.tropical);
  });

  it('sans traitement, les points apparaissent, gagnent d’autres poissons et restent', () => {
    const world = cloneWorld(start);
    advanceBig(world, ICH_VISIBLE_AT);
    expect(scenarioFacts(world).ichVisible).toBeGreaterThanOrEqual(1);
    advanceBig(world, 2 * TREATMENT_DAY_SECONDS);
    const facts = scenarioFacts(world);
    expect(facts.ichInfected).toBeGreaterThan(SICK_FISH_CARRIERS);
    expect(facts.ichTreatment).toBe(false);
    expect(Math.min(...world.entities.map((animal) => animal.health ?? 1))).toBeLessThan(1);
  }, 60_000);

  it('la chaleur seule ne lance pas la cure ; une dose de médicament, si', () => {
    const world = cloneWorld(start);
    advanceBig(world, 2 * ICH_VISIBLE_AT);
    expect(treatWorldInPlace(world, 'chaleur', 1).ok).toBe(true);
    expect(scenarioFacts(world).ichTreatment).toBe(false);
    expect(treatWorldInPlace(world, 'medicament', 1).ok).toBe(true);
    expect(scenarioFacts(world).ichTreatment).toBe(true);
  });

  it('une seule dose ne suffit pas : la cure s’interrompt, les poissons restent malades', () => {
    const world = treated(start);
    advanceBig(world, 6 * TREATMENT_DAY_SECONDS);
    const facts = scenarioFacts(world);
    expect(facts.ichInfected).toBeGreaterThan(0);
    expect(facts.ichTreatment).toBe(false);
  }, 60_000);

  it('parcours complet à gros pas : points, chaleur, médicament tous les deux jours, guérison', () => {
    const run = (): { world: MutableWorld; done: ScenarioProgress; curedDay: number } => {
      const world = cloneWorld(start);
      advanceBig(world, 2 * ICH_VISIBLE_AT);
      let current = advanceScenario(SICK_FISH_SCENARIO, progress, scenarioFacts(world));
      expect(current.done).toBe(1);
      for (let degree = WATER_TEMPERATURES.tropical; degree < SICK_FISH_HEAT; degree++) {
        expect(treatWorldInPlace(world, 'chaleur', 1).ok).toBe(true);
        advanceBig(world, 120);
      }
      current = advanceScenario(SICK_FISH_SCENARIO, current, scenarioFacts(world));
      expect(current.done).toBe(2);
      expect(treatWorldInPlace(world, 'medicament', 1).ok).toBe(true);
      current = advanceScenario(SICK_FISH_SCENARIO, current, scenarioFacts(world));
      expect(current.done).toBe(3);
      let day = 0;
      while (current.done < SICK_FISH_SCENARIO.steps.length && day < 8) {
        if (day > 0 && day % 2 === 0) {
          expect(treatWorldInPlace(world, 'medicament', 1).ok).toBe(true);
        }
        advanceBig(world, TREATMENT_DAY_SECONDS);
        day++;
        current = advanceScenario(SICK_FISH_SCENARIO, current, scenarioFacts(world));
      }
      return { world, done: current, curedDay: day };
    };
    const first = run();
    expect(first.done.done).toBe(SICK_FISH_SCENARIO.steps.length);
    // Cinq cycles d'une journée au-dessus de 24 °C : guéri au cinquième jour.
    expect(first.curedDay).toBe(5);
    expect(first.world.entities.length).toBeGreaterThanOrEqual(start.entities.length);
    // Déterministe : même parcours, même bac.
    const again = run();
    expect(again.curedDay).toBe(first.curedDay);
    expect(JSON.stringify(again.world)).toBe(JSON.stringify(first.world));
  }, 60_000);
});
