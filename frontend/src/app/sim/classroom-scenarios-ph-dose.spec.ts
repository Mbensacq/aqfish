// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ScenarioFacts,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  PH_DOSES_NEEDED,
  PH_DOSES_POPULATION,
  PH_DOSES_SCENARIO,
  PH_DOSES_START,
  PH_DOSES_TARGET,
  PH_DOSES_WAIT_HOURS,
} from './classroom-scenario-ph-doses';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { initialMaintenance, maintenanceDone } from './maintenance';
import {
  PH_REGULATOR_STEP,
  PH_REGULATOR_WAIT_SECONDS,
  type PhRegulatorDirection,
} from './ph-regulator';
import {
  isProductCondition,
  productConditionMet,
  productUnreachable,
  type ProductCondition,
} from './scenario-catappa';
import { scenarioCurveSeries } from './scenario-curve';
import {
  MAX_SCENARIO_PH_DOSES,
  noteRegulatorDoses,
  regulatorDosesMet,
  regulatorDosesOutOf,
} from './scenario-ph-regulator';
import { validateScenario } from './scenario-validation';
import { SPECIES_PH } from './water-ph';
import { doseWorldPhRegulatorInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = PH_DOSES_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(PH_DOSES_SCENARIO);
  return { world, progress: startScenario(PH_DOSES_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): void {
  run.progress = advanceScenario(PH_DOSES_SCENARIO, run.progress, scenarioFacts(run.world));
}

/**
 * Fait avancer `run` de `seconds` secondes simulées, nourri chaque jour de jeu sauf `fed` faux (la
 * charge du bac acidifie l'eau plus vite : le cas le moins favorable au scénario), l'avancement
 * relevé à chaque pas.
 */
function runFor(run: Run, seconds: number, fed = true): void {
  const { world } = run;
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    if (fed && Math.round(world.time) % DAY === 0) {
      feedAnimalsInPlace(world);
    }
    advanceEcosystemInPlace(world, BIG_STEP);
    follow(run);
  }
}

/** Test de l'eau noté maintenant au calendrier (bouton « Fait »). */
function noteWaterTest(run: Run): void {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'waterTest',
    world.time,
  );
  follow(run);
}

/** Une dose de régulateur dans le sens `direction` (« pH − » : −1) ; vrai si elle est versée. */
function dose(run: Run, direction: PhRegulatorDirection = -1): boolean {
  const outcome = doseWorldPhRegulatorInPlace(run.world, direction);
  follow(run);
  return outcome.ok;
}

/** Fait avancer `run` jusqu'à ce que le régulateur accepte de nouveau une dose. */
function waitForRegulator(run: Run, fed = true): void {
  runFor(run, Math.ceil(PH_REGULATOR_WAIT_SECONDS / BIG_STEP) * BIG_STEP, fed);
  expect(run.world.water.phRegulatorWait).toBeUndefined();
}

function stepsDone(run: Run): readonly string[] {
  return PH_DOSES_SCENARIO.steps.slice(0, run.progress.done).map((step) => step.id);
}

describe('scénario « Le pH, une dose à la fois » (#1260)', () => {
  const start = scenarioStartWorld(PH_DOSES_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(PH_DOSES_SCENARIO, facts);

  it('valide, proposé dix-huitième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(PH_DOSES_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('ph-une-dose')).toBe(PH_DOSES_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-18)).toBe(PH_DOSES_SCENARIO);
    expect(PH_DOSES_SCENARIO.level).toBe('decouverte');
    expect(PH_DOSES_SCENARIO.durationMinutes).toBe(15);
    expect(PH_DOSES_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'first',
      'second',
      'check',
    ]);
    for (const step of PH_DOSES_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('part de l’état attendu : bac mûr, huit néons, pH 7,4 hors de leur idéal, régulateur prêt', () => {
    expect(start.environment).toBe('tropical');
    expect(start.water.cycling).toBeUndefined();
    expect(start.entities.filter((e) => e.species === 'neon')).toHaveLength(
      PH_DOSES_POPULATION[0].count,
    );
    expect(start.entities).toHaveLength(PH_DOSES_POPULATION[0].count);
    expect(PH_DOSES_START).toBe(7.4);
    expect(PH_DOSES_TARGET).toBe(7.2);
    expect(start.water.ph).toBe(PH_DOSES_START);
    expect(start.water.ph).toBeGreaterThan(SPECIES_PH.neon.ideal.max);
    expect(start.water.ph).toBeLessThan(SPECIES_PH.neon.tolerated.max);
    expect(start.water.phRegulatorWait).toBeUndefined();
    expect(facts.phRegulatorWait).toBe(0);
    expect(progress.phDoses).toBeUndefined();
    // 400 s d'attente sur un jour de 1 200 s : 8 heures de jeu.
    expect(PH_DOSES_WAIT_HOURS).toBe(8);
  });

  it(
    'bon geste : test, une dose, l’attente, la seconde dose ; le scénario se termine',
    () => {
      const run = startRun();
      runFor(run, 60);
      noteWaterTest(run);
      expect(stepsDone(run)).toEqual(['test']);

      expect(dose(run)).toBe(true);
      expect(run.progress.phDoses).toBe(1);
      expect(stepsDone(run)).toEqual(['test', 'first']);
      expect(run.world.water.ph).toBeGreaterThan(PH_DOSES_TARGET);

      waitForRegulator(run);
      expect(stepsDone(run)).toEqual(['test', 'first']);
      expect(dose(run)).toBe(true);
      expect(run.progress.phDoses).toBe(PH_DOSES_NEEDED);
      expect(run.world.water.ph).toBeLessThanOrEqual(PH_DOSES_TARGET);
      expect(run.progress.done).toBe(PH_DOSES_SCENARIO.steps.length);
      expect(run.world.time).toBeLessThan(ALLOWED);
    },
    LONG_TEST_MS,
  );

  it(
    'bon geste sans nourrir, les doses au plus tôt : la seconde dose atteint 7,2 (dérive minime comprise)',
    () => {
      const run = startRun();
      noteWaterTest(run);
      expect(dose(run)).toBe(true);
      waitForRegulator(run, false);
      expect(run.world.water.ph).toBeGreaterThan(PH_DOSES_TARGET + PH_REGULATOR_STEP / 2);
      expect(dose(run)).toBe(true);
      expect(run.world.water.ph).toBeLessThanOrEqual(PH_DOSES_TARGET);
      expect(run.progress.done).toBe(PH_DOSES_SCENARIO.steps.length);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : la seconde dose trop tôt est refusée, le pH ne bouge pas, le scénario attend',
    () => {
      const run = startRun();
      noteWaterTest(run);
      expect(dose(run)).toBe(true);
      const afterFirst = run.world.water.ph;
      for (let attempt = 0; attempt < 10; attempt++) {
        runFor(run, 30);
        expect(dose(run)).toBe(false);
      }
      expect(run.progress.phDoses).toBe(1);
      expect(run.world.water.ph).toBeLessThanOrEqual(afterFirst);
      expect(run.world.water.ph).toBeGreaterThan(PH_DOSES_TARGET);
      expect(stepsDone(run)).toEqual(['test', 'first']);
    },
    LONG_TEST_MS,
  );

  it(
    'sans seconde dose, la dérive du bac ne suffit pas pendant toute la séance',
    () => {
      const run = startRun();
      noteWaterTest(run);
      expect(dose(run)).toBe(true);
      runFor(run, ALLOWED);
      expect(run.world.water.ph).toBeGreaterThan(PH_DOSES_TARGET);
      expect(stepsDone(run)).toEqual(['test', 'first']);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : une dose dans le mauvais sens oblige à en verser d’autres, la vérification ne se coche pas',
    () => {
      const run = startRun();
      noteWaterTest(run);
      expect(dose(run, 1)).toBe(true);
      expect(stepsDone(run)).toEqual(['test', 'first']);
      for (let more = 0; more < 3; more++) {
        waitForRegulator(run);
        expect(dose(run)).toBe(true);
      }
      expect(run.progress.phDoses).toBe(4);
      expect(run.world.water.ph).toBeLessThanOrEqual(PH_DOSES_TARGET);
      expect(stepsDone(run)).toEqual(['test', 'first', 'second']);
      runFor(run, DAY);
      expect(stepsDone(run)).toEqual(['test', 'first', 'second']);
    },
    LONG_TEST_MS,
  );

  it('courbe du bilan : la consigne du pH donne la courbe du pH', () => {
    expect(scenarioCurveSeries(PH_DOSES_SCENARIO)).toBe('ph');
  });
});

describe('condition ph-regulator-doses-at-most (#1260)', () => {
  const condition = (doses: number): ProductCondition => ({
    kind: 'ph-regulator-doses-at-most',
    doses,
  });
  const base: ScenarioProgress = { scenario: 'x', startedAt: 100, foodAtStart: 0, done: 0 };
  const at = (
    time: number,
    phRegulatorWait: number,
  ): Pick<ScenarioFacts, 'time' | 'phRegulatorWait'> => ({
    time,
    phRegulatorWait,
  });

  it('rangée avec les produits versés dans l’eau', () => {
    expect(isProductCondition(condition(2))).toBe(true);
  });

  it('fausse sans dose, vraie de 1 à `doses`, fausse au-delà', () => {
    expect(regulatorDosesMet(2, {})).toBe(false);
    expect(regulatorDosesMet(2, { phDoses: 0 })).toBe(false);
    expect(regulatorDosesMet(2, { phDoses: 1 })).toBe(true);
    expect(regulatorDosesMet(2, { phDoses: 2 })).toBe(true);
    expect(regulatorDosesMet(2, { phDoses: 3 })).toBe(false);
    expect(regulatorDosesMet(1, { phDoses: 1 })).toBe(true);
    expect(regulatorDosesMet(Number.NaN, { phDoses: 1 })).toBe(false);
    const facts = { chlorine: 0, tannins: 0, carbon: false };
    expect(productConditionMet(condition(1), facts)).toBe(false);
    expect(productConditionMet(condition(1), facts, { phDoses: 1 })).toBe(true);
  });

  it('bornes : entier dans [1, MAX_SCENARIO_PH_DOSES], valeurs non finies refusées', () => {
    expect(MAX_SCENARIO_PH_DOSES).toBe(90);
    for (const doses of [1, 2, MAX_SCENARIO_PH_DOSES]) {
      expect(regulatorDosesOutOf(doses), String(doses)).toBeNull();
      expect(unreachable(condition(doses)), String(doses)).toBeNull();
    }
    for (const doses of [
      0,
      -1,
      1.5,
      MAX_SCENARIO_PH_DOSES + 1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(regulatorDosesOutOf(doses), String(doses)).toContain('doses de régulateur de pH');
      expect(productUnreachable({ kind: 'ph-regulator-doses-at-most', doses })).not.toBeNull();
    }
  });

  it('compte une dose une seule fois tant que son attente court, puis la suivante', () => {
    const one = noteRegulatorDoses(base, at(200, PH_REGULATOR_WAIT_SECONDS));
    expect(one).toMatchObject({ phDoses: 1, phLastDoseAt: 200 });
    // Relevés suivants de la même attente : même objet, aucune allocation.
    expect(noteRegulatorDoses(one, at(300, PH_REGULATOR_WAIT_SECONDS - 100))).toBe(one);
    expect(noteRegulatorDoses(one, at(599, 1))).toBe(one);
    expect(noteRegulatorDoses(one, at(700, 0))).toBe(one);
    const two = noteRegulatorDoses(one, at(700, PH_REGULATOR_WAIT_SECONDS));
    expect(two).toMatchObject({ phDoses: 2, phLastDoseAt: 700 });
    // Dose versée entre deux relevés : son heure se déduit du reste de l'attente.
    const three = noteRegulatorDoses(two, at(1_150, PH_REGULATOR_WAIT_SECONDS - 30));
    expect(three).toMatchObject({ phDoses: 3, phLastDoseAt: 1_120 });
  });

  it('ignore une dose d’avant le début, une attente nulle et les relevés non finis', () => {
    expect(noteRegulatorDoses(base, at(150, PH_REGULATOR_WAIT_SECONDS - 100))).toBe(base);
    expect(noteRegulatorDoses(base, at(500, 0))).toBe(base);
    expect(noteRegulatorDoses(base, at(500, -5))).toBe(base);
    expect(noteRegulatorDoses(base, at(Number.NaN, PH_REGULATOR_WAIT_SECONDS))).toBe(base);
    expect(noteRegulatorDoses(base, at(500, Number.NaN))).toBe(base);
    expect(noteRegulatorDoses(base, at(500, Number.POSITIVE_INFINITY))).toBe(base);
    // Une attente au-delà du maximum est lue comme une dose versée au relevé.
    expect(noteRegulatorDoses(base, at(500, PH_REGULATOR_WAIT_SECONDS * 2))).toMatchObject({
      phDoses: 1,
      phLastDoseAt: 500,
    });
  });

  it('dose versée au tout début du scénario : comptée', () => {
    expect(noteRegulatorDoses(base, at(100, PH_REGULATOR_WAIT_SECONDS))).toMatchObject({
      phDoses: 1,
    });
  });

  it('scénario relancé (temps revenu en arrière) : le compte repart de zéro', () => {
    const run = startRun();
    expect(dose(run)).toBe(true);
    expect(run.progress.phDoses).toBe(1);
    const restarted = advanceScenario(
      PH_DOSES_SCENARIO,
      { ...run.progress, startedAt: run.world.time + 1 },
      scenarioFacts(run.world),
    );
    expect(restarted.phDoses).toBeUndefined();
    expect(PH_REGULATOR_STEP).toBe(0.1);
  });
});
