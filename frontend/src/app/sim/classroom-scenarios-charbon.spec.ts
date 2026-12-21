// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  CARBON_CARRIERS,
  CARBON_HALF_LIFE_HOURS,
  CARBON_POPULATION,
  CARBON_SCENARIO,
} from './classroom-scenario-carbon';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { ICH_VISIBLE_AT } from './disease';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { isProductCondition, productConditionMet, productUnreachable } from './scenario-catappa';
import { scenarioCurveSeries } from './scenario-curve';
import { validateScenario } from './scenario-validation';
import { MEDICATION_EFFECTIVE, TREATMENT_DAY_SECONDS } from './treatment';
import { WATER_TEMPERATURES } from './water';
import { CARBON_MEDICATION_HALF_LIFE } from './water-carbon';
import { cloneWorld, setWorldCarbonInPlace, treatWorldInPlace } from './world';
import { stepDiseasesInPlace } from './world-step-life';
import type { MutableWorld } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins par seconde (`SIM_DT` = 1/60 s) : le compteur `tick` avance comme en jeu. */
const TICKS_PER_SECOND = 60;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = CARBON_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

/**
 * Temps, en secondes simulées, après lequel une dose neuve ne protège plus avec du charbon :
 * log₂(1 / `MEDICATION_EFFECTIVE`) demi-vies, arrondi au gros pas supérieur, plus un pas (la
 * protection se lit sur l'eau du début du pas, `stepTreatmentInPlace`).
 */
const CARBON_PROTECTION =
  (Math.ceil((CARBON_MEDICATION_HALF_LIFE * Math.log2(1 / MEDICATION_EFFECTIVE)) / BIG_STEP) + 1) *
  BIG_STEP;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(CARBON_SCENARIO);
  return { world, progress: startScenario(CARBON_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): void {
  run.progress = advanceScenario(CARBON_SCENARIO, run.progress, scenarioFacts(run.world));
}

/**
 * `run` avancé de `seconds` secondes simulées **à gros pas** : l'écosystème puis les maladies et
 * le traitement (`stepDiseasesInPlace`), que l'avance à gros pas ne fait pas, avec le compteur de
 * pas fins avancé comme en jeu ; nourri chaque jour de jeu ; l'avancement relevé à chaque pas.
 */
function runFor(run: Run, seconds: number): void {
  const { world } = run;
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    if (Math.round(world.time) % TREATMENT_DAY_SECONDS === 0) {
      feedAnimalsInPlace(world);
    }
    advanceEcosystemInPlace(world, BIG_STEP);
    world.tick += BIG_STEP * TICKS_PER_SECOND;
    stepDiseasesInPlace(world, BIG_STEP);
    follow(run);
  }
}

/** Une dose de médicament, acceptée ; renvoie la mise en garde éventuelle. */
function dose(run: Run): string | undefined {
  const outcome = treatWorldInPlace(run.world, 'medicament', 1);
  expect(outcome.ok).toBe(true);
  follow(run);
  return outcome.ok ? outcome.warning : undefined;
}

/** Partie arrivée aux points visibles puis à la dose d'essai, charbon en place. */
function trialDosed(): Run {
  const run = startRun();
  runFor(run, 2 * ICH_VISIBLE_AT);
  expect(run.progress.done).toBe(1);
  expect(dose(run)).toBeDefined();
  expect(run.progress.done).toBe(2);
  return run;
}

describe('scénario « Le charbon qui avale le médicament » (#1259)', () => {
  const start = scenarioStartWorld(CARBON_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(CARBON_SCENARIO, facts);

  it('valide, proposé dix-neuvième en partant de la fin, intermédiaire, cinq consignes toutes fausses au départ', () => {
    expect(validateScenario(CARBON_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('charbon-medicament')).toBe(CARBON_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-19)).toBe(CARBON_SCENARIO);
    expect(CARBON_SCENARIO.level).toBe('intermediaire');
    expect(CARBON_SCENARIO.durationMinutes).toBe(30);
    expect(CARBON_SCENARIO.steps.map((step) => step.id)).toEqual([
      'spots',
      'dose',
      'carbon',
      'treat',
      'cured',
    ]);
    for (const step of CARBON_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, guppys et néons, un porteur sans signe, charbon en place', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.entities).toHaveLength(12);
    expect(CARBON_POPULATION.reduce((sum, group) => sum + group.count, 0)).toBe(12);
    expect(facts.ichInfected).toBe(CARBON_CARRIERS);
    expect(facts.ichVisible).toBe(0);
    expect(facts.ichTreatment).toBe(false);
    expect(start.water.carbon).toBe(true);
    expect(facts.carbon).toBe(true);
    expect(start.water.medication).toBeUndefined();
    expect(facts.heater).toBe(WATER_TEMPERATURES.tropical);
  });

  it('sans le champ de départ `carbon`, ou à faux, le filtre n’a pas de charbon', () => {
    for (const carbon of [undefined, false]) {
      const scenario: ClassroomScenario = {
        ...CARBON_SCENARIO,
        start: { ...CARBON_SCENARIO.start, carbon },
      };
      const world = scenarioStartWorld(scenario);
      expect(world.water.carbon, String(carbon)).toBeUndefined();
      expect(scenarioFacts(world).carbon).toBe(false);
    }
  });

  it('bilan : aucune consigne sur une mesure de l’eau, courbe par défaut des nitrates', () => {
    expect(scenarioCurveSeries(CARBON_SCENARIO)).toBe('nitrate');
  });

  it('demi-vie affichée : 2,4 heures de jeu, tirée de la constante du modèle', () => {
    expect(CARBON_HALF_LIFE_HOURS).toBe(2.4);
    expect(CARBON_SCENARIO.steps[1].why).toContain('2,4 heures de jeu');
  });

  it('le constat : avec le charbon, la dose d’essai lance la cure puis fond en quelques heures de jeu', () => {
    const run = trialDosed();
    expect(scenarioFacts(run.world).ichTreatment).toBe(true);
    runFor(run, CARBON_PROTECTION);
    expect(run.world.water.medication ?? 0).toBeLessThan(MEDICATION_EFFECTIVE);
    expect(scenarioFacts(run.world).ichTreatment).toBe(false);
    // Sans charbon, la même dose protège encore après le même temps.
    const witness = startRun();
    runFor(witness, 2 * ICH_VISIBLE_AT);
    setWorldCarbonInPlace(witness.world, false);
    dose(witness);
    runFor(witness, CARBON_PROTECTION);
    expect(witness.world.water.medication ?? 0).toBeGreaterThan(MEDICATION_EFFECTIVE);
    expect(scenarioFacts(witness.world).ichTreatment).toBe(true);
  });

  it(
    'le mauvais geste : redoser chaque jour sans retirer le charbon ne termine pas le scénario',
    () => {
      const run = trialDosed();
      for (let day = 0; day < 6; day++) {
        runFor(run, TREATMENT_DAY_SECONDS);
        dose(run);
      }
      runFor(run, TREATMENT_DAY_SECONDS);
      expect(run.progress.done).toBe(2);
      expect(CARBON_SCENARIO.steps[run.progress.done].id).toBe('carbon');
      expect(scenarioFacts(run.world).carbon).toBe(true);
      expect(scenarioFacts(run.world).ichInfected).toBeGreaterThan(0);
    },
    LONG_TEST_MS,
  );

  it(
    'parcours complet : points, essai, charbon retiré, médicament tous les deux jours, guérison',
    () => {
      const play = (): { run: Run; finishedAt: number } => {
        const run = trialDosed();
        runFor(run, CARBON_PROTECTION);
        expect(scenarioFacts(run.world).ichTreatment).toBe(false);
        expect(setWorldCarbonInPlace(run.world, false).warning).toBeUndefined();
        follow(run);
        expect(run.progress.done).toBe(3);
        // La dose d'essai est épuisée : la consigne du traitement attend une nouvelle dose.
        runFor(run, BIG_STEP);
        expect(run.progress.done).toBe(3);
        expect(dose(run)).toBeUndefined();
        expect(run.progress.done).toBe(4);
        let day = 0;
        while (run.progress.done < CARBON_SCENARIO.steps.length && day < 8) {
          if (day > 0 && day % 2 === 0) {
            dose(run);
          }
          runFor(run, TREATMENT_DAY_SECONDS);
          day++;
        }
        return { run, finishedAt: run.world.time - run.progress.startedAt };
      };
      const first = play();
      expect(first.run.progress.done).toBe(CARBON_SCENARIO.steps.length);
      expect(scenarioFacts(first.run.world).ichInfected).toBe(0);
      expect(first.finishedAt).toBeLessThanOrEqual(ALLOWED);
      // Déterministe : même parcours, même bac.
      const again = play();
      expect(again.finishedAt).toBe(first.finishedAt);
      expect(JSON.stringify(again.run.world)).toBe(JSON.stringify(first.run.world));
    },
    LONG_TEST_MS,
  );
});

describe('condition « carbon-absent » (#1259)', () => {
  const condition: ScenarioCondition = { kind: 'carbon-absent' };
  const base = { chlorine: 0, tannins: 0 };

  it('rangée avec les produits versés dans l’eau, toujours atteignable', () => {
    expect(isProductCondition(condition)).toBe(true);
    expect(productUnreachable(condition)).toBeNull();
    expect(unreachable(condition)).toBeNull();
  });

  it('vraie sans charbon, fausse avec, quels que soient le chlore et les tanins', () => {
    expect(productConditionMet(condition, { ...base, carbon: false })).toBe(true);
    expect(productConditionMet(condition, { ...base, carbon: true })).toBe(false);
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, -1, 5]) {
      expect(
        productConditionMet(condition, { chlorine: value, tannins: value, carbon: false }),
      ).toBe(true);
      expect(
        productConditionMet(condition, { chlorine: value, tannins: value, carbon: true }),
      ).toBe(false);
    }
  });

  it('suit le charbon du bac : retiré, remis, retiré', () => {
    const world = scenarioStartWorld(CARBON_SCENARIO);
    const progress = startScenario(CARBON_SCENARIO, scenarioFacts(world));
    expect(conditionMet(condition, progress, scenarioFacts(world))).toBe(false);
    setWorldCarbonInPlace(world, false);
    expect(conditionMet(condition, progress, scenarioFacts(world))).toBe(true);
    setWorldCarbonInPlace(world, true);
    expect(conditionMet(condition, progress, scenarioFacts(world))).toBe(false);
    setWorldCarbonInPlace(world, false);
    expect(conditionMet(condition, progress, scenarioFacts(world))).toBe(true);
  });

  it('les autres produits ne lisent pas le charbon', () => {
    const chlorine: ScenarioCondition = { kind: 'chlorine-at-most', mgPerLiter: 0 };
    const tannins: ScenarioCondition = { kind: 'tannins-at-least', strength: 1 };
    for (const carbon of [false, true]) {
      expect(productConditionMet(chlorine, { chlorine: 0, tannins: 0, carbon })).toBe(true);
      expect(productConditionMet(tannins, { chlorine: 0, tannins: 1, carbon })).toBe(true);
    }
  });

  it('une copie du bac garde son charbon : la condition ne dépend que de l’eau', () => {
    const world = scenarioStartWorld(CARBON_SCENARIO);
    const copy = cloneWorld(world);
    setWorldCarbonInPlace(copy, false);
    expect(scenarioFacts(world).carbon).toBe(true);
    expect(scenarioFacts(copy).carbon).toBe(false);
  });
});
