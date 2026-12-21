// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ClassroomScenario,
  type ScenarioProgress,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import {
  NEWCOMER_CARRIERS,
  NEWCOMER_INCUBATION_MINUTES,
  NEWCOMER_OBSERVATION_DAYS,
  NEWCOMER_POPULATION,
  NEWCOMER_SCENARIO,
  NEWCOMER_SPECIES,
} from './classroom-scenario-newcomer';
import { classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { ICH_VISIBLE_AT } from './disease';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import {
  QUARANTINE_ACCLIMATION_REMINDER,
  QUARANTINE_TANK_NAME,
  QUARANTINE_TANK_SIZE,
  quarantineFacts,
  quarantineView,
} from './quarantine';
import { addTank, findTank, syncRoom, type RoomState } from './room-state';
import { scenarioCurveSeries } from './scenario-curve';
import { transferFish } from './tank-transfer';
import { ICH_CURE_CYCLES, TREATMENT_DAY_SECONDS } from './treatment';
import { cloneWorld, treatWorldInPlace } from './world';
import { stepDiseasesInPlace } from './world-step-life';
import type { MutableWorld, World } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins par seconde (`SIM_DT` = 1/60 s) : le compteur `tick` avance comme en jeu. */
const TICKS_PER_SECOND = 60;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (45 minutes) à la vitesse ×4 que
 * donnent les consignes.
 */
const ALLOWED = NEWCOMER_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

/** Médicament redosé tous les deux jours de jeu, comme le dit la consigne. */
const REDOSE_SECONDS = 2 * TREATMENT_DAY_SECONDS;

/** Délai avant l'isolement dans la partie avec quarantaine : une minute de jeu. */
const ISOLATE_AT = 60;

/**
 * Partie à gros pas : le bac principal (`main`) et, une fois posé, le bac de quarantaine
 * (`quarantine`), mondes indépendants comme dans la pièce (ADR 0061), avancés chacun de son côté.
 */
interface Run {
  room: RoomState;
  readonly mainId: number;
  quarantineId: number | null;
  main: MutableWorld;
  quarantine: MutableWorld | null;
  progress: ScenarioProgress;
  elapsed: number;
  /** Plus grand nombre de néons atteints dans le bac principal pendant la partie. */
  maxNeonsInfected: number;
}

/**
 * `world` avancé d'un gros pas, en place : l'écosystème puis les maladies et le traitement, que
 * l'avance à gros pas ne fait pas, compteur de pas fins compris (même méthode que « Le poisson
 * malade »). Nourri au début de chaque jour de jeu.
 */
function stepWorld(world: MutableWorld, elapsed: number): void {
  if (elapsed % TREATMENT_DAY_SECONDS === 0 && world.entities.length > 0) {
    feedAnimalsInPlace(world);
    world.nextFoodId += 1;
  }
  advanceEcosystemInPlace(world, BIG_STEP);
  world.tick += BIG_STEP * TICKS_PER_SECOND;
  stepDiseasesInPlace(world, BIG_STEP);
}

/** Pièce du scénario mise à jour avec les mondes de `run`. */
function currentRoom(run: Run): RoomState {
  return {
    ...run.room,
    tanks: run.room.tanks.map((tank) => {
      if (tank.id === run.mainId) {
        return { ...tank, world: run.main };
      }
      return tank.id === run.quarantineId && run.quarantine
        ? { ...tank, world: run.quarantine }
        : tank;
    }),
  };
}

/** Relevé du scénario : le bac principal, et la quarantaine vue par la liste des bacs. */
function factsOf(run: Run) {
  const view = quarantineView(currentRoom(run), run.mainId, { world: run.main });
  return scenarioFacts(run.main, quarantineFacts(view));
}

function neonsInfected(world: World): number {
  return world.entities.filter((e) => e.species === 'neon' && e.ich !== undefined).length;
}

function startRun(): Run {
  const main = scenarioStartWorld(NEWCOMER_SCENARIO);
  const synced = syncRoom(null, main, []);
  const progress = startScenario(NEWCOMER_SCENARIO, scenarioFacts(main));
  return {
    room: synced.room,
    mainId: synced.selectedTankId,
    quarantineId: null,
    main,
    quarantine: null,
    progress,
    elapsed: 0,
    maxNeonsInfected: 0,
  };
}

function observe(run: Run): void {
  run.progress = advanceScenario(NEWCOMER_SCENARIO, run.progress, factsOf(run));
  run.maxNeonsInfected = Math.max(run.maxNeonsInfected, neonsInfected(run.main));
}

/** Avance la partie jusqu'à `until` secondes ; `onStep` est appelé avant chaque pas. */
function runUntil(run: Run, until: number, onStep: (run: Run) => void = () => undefined): void {
  while (run.elapsed < until) {
    onStep(run);
    stepWorld(run.main, run.elapsed);
    if (run.quarantine) {
      stepWorld(run.quarantine, run.elapsed);
    }
    run.elapsed += BIG_STEP;
    observe(run);
  }
}

/**
 * Geste « Isoler en quarantaine » puis « Transférer à l'épuisette » du guppy (`addTank`,
 * `transferFish`, comme `TankRoomController`) : le guppy quitte le bac principal.
 */
function isolate(run: Run): void {
  const added = addTank(currentRoom(run), {
    environment: 'tropical',
    size: QUARANTINE_TANK_SIZE,
    placement: { supportId: null, x: 2.5, z: 2, quarter: 0 },
    name: QUARANTINE_TANK_NAME,
  });
  if (!added.ok) {
    throw new Error(`pose refusée : ${added.reason}`);
  }
  const guppy = run.main.entities.find((e) => e.species === NEWCOMER_SPECIES);
  const moved = transferFish(added.room, run.mainId, added.id, guppy!.id);
  if (!moved.ok) {
    throw new Error(`transfert refusé : ${moved.message}`);
  }
  run.room = moved.room;
  run.quarantineId = added.id;
  run.main = cloneWorld(findTank(moved.room, run.mainId)!.world);
  run.quarantine = cloneWorld(findTank(moved.room, added.id)!.world);
  observe(run);
}

/** Une dose de médicament dans la quarantaine seule (`treatTank`). */
function dose(run: Run): void {
  expect(treatWorldInPlace(run.quarantine!, 'medicament', 1).ok).toBe(true);
  observe(run);
}

/** Redose du médicament tous les deux jours de jeu, tant que la cure dure. */
function redose(run: Run): void {
  if (
    run.quarantine &&
    run.elapsed % REDOSE_SECONDS === 0 &&
    run.quarantine.water.ichCure !== undefined
  ) {
    dose(run);
  }
}

describe('scénario « Un nouvel arrivant » (#1177)', () => {
  const start = scenarioStartWorld(NEWCOMER_SCENARIO);
  const progress = startScenario(NEWCOMER_SCENARIO, scenarioFacts(start));

  it('valide, proposé, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(NEWCOMER_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('nouvel-arrivant')).toBe(NEWCOMER_SCENARIO);
    expect(NEWCOMER_SCENARIO.level).toBe('intermediaire');
    expect(NEWCOMER_SCENARIO.durationMinutes).toBe(45);
    expect(NEWCOMER_SCENARIO.goal).not.toBe('');
    expect(NEWCOMER_SCENARIO.steps.map((step) => step.id)).toEqual([
      'isolate',
      'treat',
      'observe',
      'healthy',
    ]);
    const facts = scenarioFacts(start);
    for (const step of NEWCOMER_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, huit néons et un guppy porteur sans signe, seul de son espèce', () => {
    expect(start.environment).toBe('tropical');
    expect(NEWCOMER_SCENARIO.start.newFilter).toBe(false);
    const total = NEWCOMER_POPULATION.reduce((sum, group) => sum + group.count, 0);
    expect(start.entities.length).toBe(total);
    expect(start.entities.filter((e) => e.species === NEWCOMER_SPECIES)).toHaveLength(1);
    expect(start.entities[0]).toMatchObject({ species: NEWCOMER_SPECIES, ich: 0 });
    expect(neonsInfected(start)).toBe(0);
    const facts = scenarioFacts(start);
    expect(facts.ichInfected).toBe(NEWCOMER_CARRIERS);
    expect(facts.ichVisible).toBe(0);
    expect(facts.quarantined).toEqual([]);
    expect(facts.quarantineTreatment).toBe(false);
  });

  it('seuils nommés et rappel d’acclimatation, cités tels quels dans les consignes', () => {
    expect(NEWCOMER_INCUBATION_MINUTES).toBe(5);
    expect(NEWCOMER_OBSERVATION_DAYS).toBe(ICH_CURE_CYCLES + 2);
    const [isolateStep, treat, observeStep, healthy] = NEWCOMER_SCENARIO.steps;
    expect(isolateStep.condition).toEqual({ kind: 'animal-in-quarantine', species: 'guppy' });
    expect(isolateStep.action).toContain('après 5 minutes de jeu');
    expect(treat.condition).toEqual({ kind: 'quarantine-treatment-active' });
    expect(observeStep.condition).toEqual({
      kind: 'days-elapsed-at-least',
      days: NEWCOMER_OBSERVATION_DAYS,
    });
    expect(observeStep.action).toContain(`après ${NEWCOMER_OBSERVATION_DAYS} jours de jeu`);
    expect(healthy.condition).toEqual({ kind: 'ich-infected-at-most', count: 0 });
    expect(healthy.why).toContain(QUARANTINE_ACCLIMATION_REMINDER);
    expect(NEWCOMER_SCENARIO.conclusion).toContain(QUARANTINE_ACCLIMATION_REMINDER);
  });

  it('la courbe du bilan reste celle par défaut, les nitrates du bac principal', () => {
    expect(scenarioCurveSeries(NEWCOMER_SCENARIO)).toBe('nitrate');
  });
});

describe('condition « animal en quarantaine » (#1177)', () => {
  const condition = { kind: 'animal-in-quarantine', species: 'guppy' } as const;

  it('fausse sans le geste, même quand les points apparaissent ; vraie après le transfert', () => {
    const run = startRun();
    runUntil(run, 2 * ICH_VISIBLE_AT);
    expect(scenarioFacts(run.main).ichVisible).toBeGreaterThanOrEqual(1);
    expect(conditionMet(condition, run.progress, factsOf(run))).toBe(false);
    expect(run.progress.done).toBe(0);
    isolate(run);
    expect(conditionMet(condition, run.progress, factsOf(run))).toBe(true);
    expect(run.progress.done).toBe(1);
    expect(run.main.entities.some((e) => e.species === NEWCOMER_SPECIES)).toBe(false);
  });

  it('un bac de quarantaine vide ou peuplé d’une autre espèce la laisse fausse', () => {
    const run = startRun();
    const facts = scenarioFacts(run.main);
    const begun = run.progress;
    expect(conditionMet(condition, begun, { ...facts, quarantined: [] })).toBe(false);
    expect(conditionMet(condition, begun, { ...facts, quarantined: ['neon'] })).toBe(false);
    expect(conditionMet(condition, begun, { ...facts, quarantined: ['neon', 'guppy'] })).toBe(true);
  });

  it('un guppy dans le bac affiché ne compte pas : seule la quarantaine est lue', () => {
    const facts = scenarioFacts(startRun().main);
    expect(facts.quarantined).toEqual([]);
  });

  it('validateScenario refuse une espèce inconnue', () => {
    const bad: ClassroomScenario = {
      ...NEWCOMER_SCENARIO,
      steps: [
        {
          ...NEWCOMER_SCENARIO.steps[0],
          // Donnée invalide volontaire : une espèce hors du catalogue, comme un import corrompu.
          condition: { kind: 'animal-in-quarantine', species: 'requin' as 'guppy' },
        },
      ],
    };
    expect(validateScenario(bad)).toEqual({
      ok: false,
      error: 'nouvel-arrivant, isolate : impossible à atteindre, espèce inconnue (requin)',
    });
  });
});

describe('condition « soin de la quarantaine en cours » (#1177)', () => {
  const condition = { kind: 'quarantine-treatment-active' } as const;

  it('vraie dès la première dose dans la quarantaine, jamais par un soin du bac affiché', () => {
    const run = startRun();
    expect(treatWorldInPlace(run.main, 'medicament', 1).ok).toBe(true);
    expect(scenarioFacts(run.main).ichTreatment).toBe(true);
    expect(conditionMet(condition, run.progress, factsOf(run))).toBe(false);
    const other = startRun();
    isolate(other);
    expect(conditionMet(condition, other.progress, factsOf(other))).toBe(false);
    dose(other);
    expect(conditionMet(condition, other.progress, factsOf(other))).toBe(true);
    expect(other.progress.done).toBe(2);
  });
});

describe('une séance à gros pas (#1177)', () => {
  it(
    'sans quarantaine : la maladie gagne les néons du bac principal avant la fin de la séance',
    () => {
      const run = startRun();
      runUntil(run, ALLOWED);
      expect(run.maxNeonsInfected).toBeGreaterThan(0);
      expect(run.progress.done).toBe(0);
    },
    LONG_TEST_MS,
  );

  it(
    'avec quarantaine : la maladie reste confinée, le guppy guérit, toutes les consignes faites',
    () => {
      const run = startRun();
      runUntil(run, ISOLATE_AT);
      isolate(run);
      dose(run);
      expect(run.progress.done).toBe(2);
      runUntil(run, NEWCOMER_OBSERVATION_DAYS * DEFAULT_DAY_LENGTH_SECONDS, redose);
      expect(run.progress.done).toBe(NEWCOMER_SCENARIO.steps.length);
      expect(run.elapsed).toBeLessThan(ALLOWED);
      expect(run.maxNeonsInfected).toBe(0);
      expect(run.quarantine!.entities[0].ich).toBeUndefined();
      expect(run.quarantine!.water.ichCure).toBeUndefined();
      expect(run.main.water.medication).toBeUndefined();
    },
    LONG_TEST_MS,
  );
});
