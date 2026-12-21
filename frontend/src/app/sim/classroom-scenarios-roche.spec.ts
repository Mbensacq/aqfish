// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioFacts,
  type ScenarioProgress,
} from './classroom-scenario';
import { MAX_SCENARIO_DAYS } from './scenario-bounds';
import { validateScenario } from './scenario-validation';
import { ROCK_KH, ROCK_PH, ROCK_SCENARIO, ROCK_START_KH } from './classroom-scenario-rock';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { addDecorItem, scaleDecorItem, setDecorInPlace } from './decor-edit';
import { LIMESTONE_PH_TARGET, limestoneSurface } from './decor-water';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace } from './ecosystem-step';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { scenarioCurveSeries } from './scenario-curve';
import { MAX_HARDNESS, MIN_HARDNESS, TAP_HARDNESS } from './water-hardness';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (40 minutes) à la vitesse ×4 que
 * donnent les consignes, soit huit jours de jeu.
 */
const ALLOWED = ROCK_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(ROCK_SCENARIO);
  return { world, progress: startScenario(ROCK_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): void {
  run.progress = advanceScenario(ROCK_SCENARIO, run.progress, scenarioFacts(run.world));
}

/** Fait avancer `run` de `seconds` secondes simulées, l'avancement relevé à chaque pas. */
function runFor(run: Run, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    advanceEcosystemInPlace(run.world, BIG_STEP);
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

/**
 * Roche calcaire posée par l'éditeur sur une place libre du sable, devant les rochers du décor,
 * puis agrandie de `steps` pas (« Agrandir », `scaleDecorItem`, un pas à la fois comme le bouton) ;
 * 0 : laissée à la taille de pose.
 */
function placeLimestone(run: Run, steps: number): void {
  const { world } = run;
  const placed = addDecorItem(world.decor, 'limestone', { x: 0, z: -0.1 }, world.seed, 'tropical');
  expect(placed).not.toBeNull();
  let decor = placed ?? [];
  for (let step = 0; step < steps; step++) {
    const larger = scaleDecorItem(decor, decor.length - 1, 1, 'tropical');
    expect(larger, `pas ${step + 1}`).not.toBeNull();
    decor = larger ?? decor;
  }
  setDecorInPlace(world, decor);
  follow(run);
}

/**
 * Pas d'« Agrandir » de la partie type : trois, échelle 1,75. Dans le décor de départ, chargé de
 * rochers et de plantes, l'échelle maximale n'est atteinte qu'à quelques places (le chevauchement
 * est refusé) : la consigne dit « tant que la place le permet ».
 */
const ENLARGE_STEPS = 3;

/** Le scénario avec la condition de sa troisième consigne remplacée par `condition`. */
function withLimestoneCondition(condition: ScenarioCondition): ClassroomScenario {
  return {
    ...ROCK_SCENARIO,
    steps: ROCK_SCENARIO.steps.map((step) =>
      step.id === 'limestone' ? { ...step, condition } : step,
    ),
  };
}

describe('scénario « Une roche qui change l’eau » (#1190)', () => {
  const start = scenarioStartWorld(ROCK_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(ROCK_SCENARIO, facts);

  it('valide, proposé trente-quatrième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(ROCK_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('roche-calcaire')).toBe(ROCK_SCENARIO);
    // Proposé avant « L’hiver au bassin » (#1191), « Le courant de la rivière » (#1192) et
    // « Les œufs du triton » (#1210), puis « La canicule au bassin » (#1211) et « La nageoire qui
    // s’effiloche » (#1225), et « Le velours n’est pas des points blancs » (#1226).
    expect(CLASSROOM_SCENARIOS.at(-34)).toBe(ROCK_SCENARIO);
    expect(ROCK_SCENARIO.level).toBe('intermediaire');
    expect(ROCK_SCENARIO.durationMinutes).toBe(40);
    expect(ROCK_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'inert',
      'limestone',
      'ph',
    ]);
    for (const step of ROCK_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical sans poissons, filtre mûr, rochers inertes seulement, eau du robinet', () => {
    expect(start.environment).toBe('tropical');
    expect(ROCK_SCENARIO.start.newFilter).toBe(false);
    expect(start.water.filter).toBe(1);
    expect(start.entities).toHaveLength(0);
    const rocks = start.decor.filter((item) => item.kind === 'rock');
    expect(rocks.length).toBeGreaterThan(0);
    expect(limestoneSurface(start.decor)).toBe(0);
    expect(start.water.kh).toBeUndefined();
    expect(facts.kh).toBe(ROCK_START_KH);
    expect(facts.ph).toBe(7);
  });

  it('seuils nommés, cités tels quels dans les consignes', () => {
    expect(ROCK_START_KH).toBe(TAP_HARDNESS.tropical.kh);
    expect(ROCK_KH).toBe(6.5);
    expect(ROCK_PH).toBe(7.2);
    expect(ROCK_PH).toBeLessThan(LIMESTONE_PH_TARGET);
    const [test, inert, limestone, ph] = ROCK_SCENARIO.steps;
    expect(test.condition).toEqual({ kind: 'maintenance-done', task: 'waterTest' });
    expect(test.why).toContain(`KH de ${ROCK_START_KH} °dKH et un pH de 7`);
    expect(inert.condition).toEqual({ kind: 'days-elapsed-at-least', days: 1 });
    expect(limestone.condition).toEqual({ kind: 'kh-at-least', kh: ROCK_KH });
    expect(limestone.action).toContain('KH de 6,5 °dKH');
    expect(ph.condition).toEqual({ kind: 'ph-at-least', ph: ROCK_PH });
    expect(ph.action).toContain('7,2');
    expect(ph.why).toContain('7,8');
  });

  it('courbe du bilan : le pH, que la roche relève avec le KH', () => {
    expect(scenarioCurveSeries(ROCK_SCENARIO)).toBe('ph');
  });
});

describe('condition « kh-at-least » (#1190)', () => {
  const facts = scenarioFacts(scenarioStartWorld(ROCK_SCENARIO));
  const progress = startScenario(ROCK_SCENARIO, facts);
  const withKh = (kh: number): ScenarioFacts => ({ ...facts, kh });

  it('vraie à partir du seuil, seuil compris', () => {
    const condition: ScenarioCondition = { kind: 'kh-at-least', kh: 7 };
    expect(conditionMet(condition, progress, withKh(6.999))).toBe(false);
    expect(conditionMet(condition, progress, withKh(7))).toBe(true);
    expect(conditionMet(condition, progress, withKh(MAX_HARDNESS))).toBe(true);
  });

  it('lit le KH écrit dans l’eau, sinon celui du robinet de l’environnement', () => {
    const world = scenarioStartWorld(ROCK_SCENARIO);
    expect(scenarioFacts(world).kh).toBe(TAP_HARDNESS.tropical.kh);
    world.water = { ...world.water, kh: 9.5 };
    expect(scenarioFacts(world).kh).toBe(9.5);
    // État corrompu : la dureté du robinet, jamais une valeur non finie.
    world.water = { ...world.water, kh: Number.NaN };
    expect(scenarioFacts(world).kh).toBe(TAP_HARDNESS.tropical.kh);
  });

  it('atteignable dans ]MIN_HARDNESS, MAX_HARDNESS], bornes comprises', () => {
    expect(
      validateScenario(withLimestoneCondition({ kind: 'kh-at-least', kh: MAX_HARDNESS })),
    ).toEqual({ ok: true });
    expect(validateScenario(withLimestoneCondition({ kind: 'kh-at-least', kh: 6.01 }))).toEqual({
      ok: true,
    });
    for (const kh of [MIN_HARDNESS, -1, MAX_HARDNESS + 0.1, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = validateScenario(withLimestoneCondition({ kind: 'kh-at-least', kh }));
      expect(result.ok, String(kh)).toBe(false);
      expect(result.ok ? '' : result.error, String(kh)).toContain('impossible à atteindre');
    }
  });

  it('refusée si déjà vraie sur le bac de départ (seuil au KH du robinet)', () => {
    const result = validateScenario(
      withLimestoneCondition({ kind: 'kh-at-least', kh: ROCK_START_KH }),
    );
    expect(result).toEqual({
      ok: false,
      error: 'roche-calcaire, limestone : déjà vraie sur le bac de départ',
    });
  });
});

describe('« Une roche qui change l’eau » à gros pas (#1190)', () => {
  it(
    'roche calcaire agrandie trois fois : les quatre consignes dans le temps de la séance',
    () => {
      const run = startRun();
      noteWaterTest(run);
      expect(run.progress.done).toBe(1);
      runFor(run, DAY);
      expect(run.progress.done).toBe(2);
      // Un jour avec les seuls rochers inertes : ni le KH ni le pH n'ont bougé.
      expect(scenarioFacts(run.world).kh).toBe(ROCK_START_KH);
      expect(run.world.water.ph).toBeCloseTo(7, 2);
      placeLimestone(run, ENLARGE_STEPS);
      expect(run.world.decor.at(-1)?.scale).toBe(1.75);
      expect(run.progress.done).toBe(2);
      let elapsed = DAY;
      while (run.progress.done < 3 && elapsed < ALLOWED) {
        runFor(run, BIG_STEP);
        elapsed += BIG_STEP;
      }
      expect(run.progress.done).toBe(3);
      // Le KH gagne un demi-degré en moins de trois jours de jeu ; le pH n'a pas encore suivi.
      expect(elapsed - DAY).toBeLessThan(3 * DAY);
      expect(run.world.water.ph).toBeLessThan(ROCK_PH);
      while (run.progress.done < 4 && elapsed < ALLOWED) {
        runFor(run, BIG_STEP);
        elapsed += BIG_STEP;
      }
      expect(run.progress.done).toBe(4);
      // Le pH suit en moins de six jours de jeu après la pose : le tout tient dans la séance.
      expect(elapsed - DAY).toBeLessThan(6 * DAY);
      expect(elapsed).toBeLessThan(ALLOWED);
      const water = run.world.water;
      expect(water.ph).toBeLessThanOrEqual(LIMESTONE_PH_TARGET);
      // Le carbonate apporte autant de GH que de KH.
      expect((water.gh ?? 0) - TAP_HARDNESS.tropical.gh).toBeCloseTo(
        (water.kh ?? 0) - ROCK_START_KH,
        6,
      );
    },
    LONG_TEST_MS,
  );

  it(
    'sans roche calcaire : ni le KH ni le pH n’atteignent les seuils en trente jours de jeu',
    () => {
      const run = startRun();
      noteWaterTest(run);
      runFor(run, MAX_SCENARIO_DAYS * DAY);
      expect(run.progress.done).toBe(2);
      const facts = scenarioFacts(run.world);
      expect(facts.kh).toBe(ROCK_START_KH);
      expect(facts.ph).toBeLessThan(ROCK_PH);
      const [, , limestone, ph] = ROCK_SCENARIO.steps;
      expect(conditionMet(limestone.condition, run.progress, facts)).toBe(false);
      expect(conditionMet(ph.condition, run.progress, facts)).toBe(false);
    },
    LONG_TEST_MS,
  );

  it(
    'roche calcaire laissée à la taille de pose : KH encore sous le seuil après une semaine',
    () => {
      const run = startRun();
      noteWaterTest(run);
      runFor(run, DAY);
      placeLimestone(run, 0);
      runFor(run, 7 * DAY);
      const facts = scenarioFacts(run.world);
      expect(facts.kh).toBeGreaterThan(ROCK_START_KH);
      expect(facts.kh).toBeLessThan(ROCK_KH);
      expect(run.progress.done).toBe(2);
    },
    LONG_TEST_MS,
  );
});
