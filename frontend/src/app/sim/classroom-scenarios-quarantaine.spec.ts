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
  QUARANTINE_DAY_MINUTES,
  QUARANTINE_FIRST_LOOK_DAYS,
  QUARANTINE_NEWCOMER_SPECIES,
  QUARANTINE_POPULATION,
  QUARANTINE_SCENARIO,
  QUARANTINE_SCENARIO_DAYS,
} from './classroom-scenario-quarantine';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace } from './ecosystem-step';
import { initialMaintenance, maintenanceDone } from './maintenance';
import {
  QUARANTINE_TANK_NAME,
  QUARANTINE_TANK_SIZE,
  quarantineFacts,
  quarantineView,
} from './quarantine';
import { addTank, findTank, syncRoom, type RoomState } from './room-state';
import { MAX_SCENARIO_DAYS } from './scenario-bounds';
import { noteQuarantine, quarantineDaysMet } from './scenario-quarantine-days';
import { validateScenario } from './scenario-validation';
import { transferFish } from './tank-transfer';
import { cloneWorld } from './world';
import type { MutableWorld } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 10;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = QUARANTINE_SCENARIO.durationMinutes * 60 * 4;

/**
 * Partie à gros pas : le bac principal (`main`) et, une fois posé, le bac de quarantaine
 * (`quarantine`), mondes indépendants comme dans la pièce (ADR 0061).
 */
interface Run {
  room: RoomState;
  readonly mainId: number;
  quarantineId: number | null;
  main: MutableWorld;
  quarantine: MutableWorld | null;
  progress: ScenarioProgress;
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

function observe(run: Run): void {
  run.progress = advanceScenario(QUARANTINE_SCENARIO, run.progress, factsOf(run));
}

function startRun(): Run {
  const main = scenarioStartWorld(QUARANTINE_SCENARIO);
  const synced = syncRoom(null, main, []);
  return {
    room: synced.room,
    mainId: synced.selectedTankId,
    quarantineId: null,
    main,
    quarantine: null,
    progress: startScenario(QUARANTINE_SCENARIO, scenarioFacts(main)),
  };
}

/** Avance les deux bacs de `seconds` secondes de jeu, relevé à chaque gros pas. */
function runFor(run: Run, seconds: number): void {
  const until = run.main.time + seconds;
  while (run.main.time < until) {
    advanceEcosystemInPlace(run.main, BIG_STEP);
    if (run.quarantine) {
      advanceEcosystemInPlace(run.quarantine, BIG_STEP);
    }
    observe(run);
  }
}

/** Mondes de `run` relus dans la pièce `room` après un transfert. */
function adopt(run: Run, room: RoomState): void {
  run.room = room;
  run.main = cloneWorld(findTank(room, run.mainId)!.world);
  run.quarantine = cloneWorld(findTank(room, run.quarantineId!)!.world);
  observe(run);
}

/**
 * « Isoler en quarantaine » (une seule fois), puis « Transférer à l'épuisette » le platy vers la
 * quarantaine (`addTank`, `transferFish`, comme `TankRoomController`).
 */
function isolate(run: Run): void {
  let room = currentRoom(run);
  if (run.quarantineId === null) {
    const added = addTank(room, {
      environment: 'tropical',
      size: QUARANTINE_TANK_SIZE,
      placement: { supportId: null, x: 2.5, z: 2, quarter: 0 },
      name: QUARANTINE_TANK_NAME,
    });
    if (!added.ok) {
      throw new Error(`pose refusée : ${added.reason}`);
    }
    room = added.room;
    run.quarantineId = added.id;
  }
  const platy = run.main.entities.find((e) => e.species === QUARANTINE_NEWCOMER_SPECIES);
  const moved = transferFish(room, run.mainId, run.quarantineId, platy!.id);
  if (!moved.ok) {
    throw new Error(`transfert refusé : ${moved.message}`);
  }
  adopt(run, moved.room);
}

/** « Ramener au bac affiché » : le platy quitte la quarantaine pour le bac principal. */
function bringBack(run: Run): void {
  const platy = run.quarantine!.entities.find((e) => e.species === QUARANTINE_NEWCOMER_SPECIES);
  const moved = transferFish(currentRoom(run), run.quarantineId!, run.mainId, platy!.id);
  if (!moved.ok) {
    throw new Error(`retour refusé : ${moved.message}`);
  }
  adopt(run, moved.room);
}

/** « Fait » sur « Test de l'eau » au calendrier du bac principal. */
function testWater(run: Run): void {
  run.main.maintenance = maintenanceDone(
    run.main.maintenance ?? initialMaintenance(0),
    'waterTest',
    run.main.time,
  );
  observe(run);
}

function stepId(run: Run): string | null {
  return QUARANTINE_SCENARIO.steps[run.progress.done]?.id ?? null;
}

describe('scénario « La quarantaine du nouveau » (#1245)', () => {
  const start = scenarioStartWorld(QUARANTINE_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(QUARANTINE_SCENARIO, facts);

  it('valide, proposé vingt et unième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(QUARANTINE_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('quarantaine')).toBe(QUARANTINE_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-21)).toBe(QUARANTINE_SCENARIO);
    expect(QUARANTINE_SCENARIO.level).toBe('intermediaire');
    expect(QUARANTINE_SCENARIO.durationMinutes).toBe(20);
    expect(QUARANTINE_SCENARIO.steps.map((step) => step.id)).toEqual([
      'isolate',
      'observe',
      'wait',
      'test',
    ]);
    for (const step of QUARANTINE_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, huit néons et un platy seul de son espèce, sans malade', () => {
    expect(start.environment).toBe('tropical');
    expect(QUARANTINE_SCENARIO.start.newFilter).toBe(false);
    const total = QUARANTINE_POPULATION.reduce((sum, group) => sum + group.count, 0);
    expect(start.entities).toHaveLength(total);
    expect(start.entities.filter((e) => e.species === QUARANTINE_NEWCOMER_SPECIES)).toHaveLength(1);
    expect(facts.ichInfected).toBe(0);
    expect(facts.quarantined).toEqual([]);
    expect(progress.quarantineSince).toBeUndefined();
  });

  it('seuils nommés, cités tels quels dans les consignes', () => {
    expect(QUARANTINE_FIRST_LOOK_DAYS).toBe(1);
    expect(QUARANTINE_SCENARIO_DAYS).toBe(3);
    expect(QUARANTINE_DAY_MINUTES).toBe(20);
    const [isolateStep, observeStep, waitStep, testStep] = QUARANTINE_SCENARIO.steps;
    expect(isolateStep.condition).toEqual({ kind: 'animal-in-quarantine', species: 'platy' });
    expect(observeStep.condition).toEqual({
      kind: 'quarantine-days-at-least',
      species: 'platy',
      days: QUARANTINE_FIRST_LOOK_DAYS,
    });
    expect(observeStep.action).toContain('après 1 jour de jeu (20 minutes de jeu)');
    expect(waitStep.condition).toEqual({
      kind: 'quarantine-days-at-least',
      species: 'platy',
      days: QUARANTINE_SCENARIO_DAYS,
    });
    expect(waitStep.action).toContain('après 3 jours de jeu d’affilée');
    expect(testStep.condition).toEqual({ kind: 'maintenance-done', task: 'waterTest' });
  });

  it('la quarantaine complète tient dans la séance (vitesse ×4)', () => {
    expect(QUARANTINE_SCENARIO_DAYS * DAY).toBeLessThan(ALLOWED);
  });

  it(
    'le bon geste termine le scénario : isoler, attendre trois jours, tester l’eau',
    () => {
      const run = startRun();
      runFor(run, 60);
      expect(stepId(run)).toBe('isolate');
      isolate(run);
      const isolatedAt = run.main.time;
      expect(run.progress.quarantineSince).toBe(isolatedAt);
      expect(stepId(run)).toBe('observe');
      runFor(run, DAY - 2 * BIG_STEP);
      expect(stepId(run)).toBe('observe');
      runFor(run, 2 * BIG_STEP);
      expect(stepId(run)).toBe('wait');
      runFor(run, (QUARANTINE_SCENARIO_DAYS - 1) * DAY - 2 * BIG_STEP);
      expect(stepId(run)).toBe('wait');
      runFor(run, 2 * BIG_STEP);
      expect(stepId(run)).toBe('test');
      expect(run.main.time - isolatedAt).toBeGreaterThanOrEqual(QUARANTINE_SCENARIO_DAYS * DAY);
      testWater(run);
      expect(run.progress.done).toBe(QUARANTINE_SCENARIO.steps.length);
      expect(run.main.time).toBeLessThan(ALLOWED);
      // Le retour du platy, une fois le scénario fini, ne défait rien.
      bringBack(run);
      expect(run.progress.done).toBe(QUARANTINE_SCENARIO.steps.length);
      expect(run.progress.quarantineSince).toBeUndefined();
    },
    LONG_TEST_MS,
  );

  it(
    'le mauvais geste ne le termine pas : ramené trop tôt, le compte repart de zéro',
    () => {
      const run = startRun();
      isolate(run);
      runFor(run, DAY + BIG_STEP);
      expect(stepId(run)).toBe('wait');
      // Ramené au bout d'un jour : la quarantaine est vide, son début oublié.
      bringBack(run);
      expect(run.progress.quarantineSince).toBeUndefined();
      expect(run.main.entities.some((e) => e.species === QUARANTINE_NEWCOMER_SPECIES)).toBe(true);
      testWater(run);
      runFor(run, ALLOWED - run.main.time);
      expect(stepId(run)).toBe('wait');
      expect(run.progress.done).toBe(2);
    },
    LONG_TEST_MS,
  );

  it(
    'remis en quarantaine après un retour trop tôt : trois nouveaux jours d’affilée',
    () => {
      const run = startRun();
      isolate(run);
      runFor(run, 2 * DAY);
      bringBack(run);
      runFor(run, BIG_STEP);
      isolate(run);
      const again = run.main.time;
      expect(run.progress.quarantineSince).toBe(again);
      runFor(run, QUARANTINE_SCENARIO_DAYS * DAY - 2 * BIG_STEP);
      expect(stepId(run)).toBe('wait');
      runFor(run, 2 * BIG_STEP);
      expect(stepId(run)).toBe('test');
    },
    LONG_TEST_MS,
  );

  it('sans aucun geste, seul le temps ne coche rien, même avec l’eau testée', () => {
    const run = startRun();
    testWater(run);
    runFor(run, ALLOWED);
    expect(run.progress.done).toBe(0);
    expect(run.progress.quarantineSince).toBeUndefined();
  });
});

describe('condition « quarantaine d’au moins N jours » (#1245)', () => {
  const base = scenarioFacts(scenarioStartWorld(QUARANTINE_SCENARIO));
  const at = (time: number, quarantined: readonly string[] = ['platy']) =>
    ({ ...base, time, quarantined }) as typeof base;
  const condition = {
    kind: 'quarantine-days-at-least',
    species: 'platy',
    days: 2,
  } as const satisfies ScenarioCondition;

  it('vraie à partir de `days` jours pile depuis le début noté, pas une seconde avant', () => {
    const progress = { quarantineSince: 100 };
    expect(quarantineDaysMet('platy', 2, progress, at(100 + 2 * DAY - 1))).toBe(false);
    expect(quarantineDaysMet('platy', 2, progress, at(100 + 2 * DAY))).toBe(true);
    expect(quarantineDaysMet('platy', 2, progress, at(100 + 30 * DAY))).toBe(true);
  });

  it('fausse sans début noté, pour une autre espèce ou une quarantaine vide', () => {
    expect(quarantineDaysMet('platy', 1, {}, at(10 * DAY))).toBe(false);
    expect(quarantineDaysMet('platy', 1, { quarantineSince: 0 }, at(10 * DAY, ['neon']))).toBe(
      false,
    );
    expect(quarantineDaysMet('platy', 1, { quarantineSince: 0 }, at(10 * DAY, []))).toBe(false);
    expect(
      quarantineDaysMet('platy', 1, { quarantineSince: 0 }, at(10 * DAY, ['neon', 'platy'])),
    ).toBe(true);
  });

  it.each([
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
  ])('fausse pour une durée non finie (%s)', (_name, days) => {
    expect(quarantineDaysMet('platy', days, { quarantineSince: 0 }, at(1e9))).toBe(false);
  });

  it('fausse pour un temps non fini', () => {
    expect(quarantineDaysMet('platy', 1, { quarantineSince: 0 }, at(Number.NaN))).toBe(false);
  });

  it('conditionMet la relie à l’avancement', () => {
    const begun = startScenario(QUARANTINE_SCENARIO, at(0));
    expect(conditionMet(condition, { ...begun, quarantineSince: 0 }, at(2 * DAY))).toBe(true);
    expect(conditionMet(condition, begun, at(2 * DAY))).toBe(false);
  });

  it.each([
    ['1 jour', 1, null],
    [`${MAX_SCENARIO_DAYS} jours`, MAX_SCENARIO_DAYS, null],
    ['0 jour', 0, 'jours de quarantaine'],
    ['plus que le maximum', MAX_SCENARIO_DAYS + 1, 'jours de quarantaine'],
    ['fractionnaire', 1.5, 'jours de quarantaine'],
    ['NaN', Number.NaN, 'jours de quarantaine'],
    ['Infinity', Number.POSITIVE_INFINITY, 'jours de quarantaine'],
  ])('bornes de la durée : %s', (_name, days, reason) => {
    const result = unreachable({ ...condition, days });
    if (reason === null) {
      expect(result).toBeNull();
    } else {
      expect(result).toContain(reason);
    }
  });

  it('refusée pour une espèce inconnue', () => {
    // Donnée invalide volontaire : une espèce hors du catalogue, comme un import corrompu.
    const bad = { ...condition, species: 'requin' as 'platy' };
    expect(unreachable(bad)).toBe('espèce inconnue (requin)');
  });

  it('validateScenario refuse une durée nulle', () => {
    const bad: ClassroomScenario = {
      ...QUARANTINE_SCENARIO,
      steps: [{ ...QUARANTINE_SCENARIO.steps[1], condition: { ...condition, days: 0 } }],
    };
    expect(validateScenario(bad).ok).toBe(false);
  });
});

describe('début de la quarantaine dans l’avancement (`noteQuarantine`, #1245)', () => {
  const begun: ScenarioProgress = {
    scenario: 'quarantaine',
    startedAt: 0,
    foodAtStart: 0,
    done: 0,
  };

  it('noté au premier relevé avec un animal isolé, gardé ensuite, oublié quand elle se vide', () => {
    const noted = noteQuarantine(begun, { time: 50, quarantined: ['platy'] });
    expect(noted).toEqual({ ...begun, quarantineSince: 50 });
    expect(noteQuarantine(noted, { time: 900, quarantined: ['platy'] })).toBe(noted);
    const emptied = noteQuarantine(noted, { time: 950, quarantined: [] });
    expect(emptied).toEqual(begun);
    expect('quarantineSince' in emptied).toBe(false);
  });

  it('rien à noter sans quarantaine : le même objet', () => {
    expect(noteQuarantine(begun, { time: 50, quarantined: [] })).toBe(begun);
  });

  it('un bac revenu en arrière fait repartir le scénario, début de quarantaine compris', () => {
    const facts = scenarioFacts(scenarioStartWorld(QUARANTINE_SCENARIO));
    const later = { ...begun, startedAt: 500, quarantineSince: 600 };
    const restarted = advanceScenario(QUARANTINE_SCENARIO, later, { ...facts, time: 10 });
    expect(restarted.startedAt).toBe(10);
    expect(restarted.quarantineSince).toBeUndefined();
  });
});
