// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ScenarioCondition,
  type ScenarioFacts,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  DROPSY_DEFLATE_MINUTES,
  DROPSY_MARGIN_MINUTES,
  DROPSY_POPULATION,
  DROPSY_SCENARIO,
  DROPSY_SPECIES,
  DROPSY_START_NITRITE,
  DROPSY_START_SICK,
} from './classroom-scenario-dropsy';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { DROPSY_ADVANCED_AT, DROPSY_HEAL_SPEED, DROPSY_VISIBLE_AT, dropsyStage } from './dropsy';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { FIN_ROT_NITRITE, finRotCauses } from './fin-rot';
import { initialMaintenance, maintenanceDone, type MaintenanceTask } from './maintenance';
import {
  NO_QUARANTINE_FACTS,
  QUARANTINE_TANK_NAME,
  QUARANTINE_TANK_SIZE,
  quarantineFacts,
  quarantineView,
  sameQuarantine,
} from './quarantine';
import { addTank, findTank, syncRoom, type RoomState } from './room-state';
import { DROPSY_START_PROGRESS, countDropsyVisible, swellAtStartInPlace } from './scenario-dropsy';
import { validateScenario } from './scenario-validation';
import { transferFish } from './tank-transfer';
import { TREATMENT_KINDS } from './treatment';
import { changeWorldWaterInPlace, cloneWorld, treatWorldInPlace } from './world';
import { stepDiseasesInPlace } from './world-step-life';
import type { MutableWorld, World } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins par seconde (`SIM_DT` = 1/60 s) : le compteur `tick` avance comme en jeu. */
const TICKS_PER_SECOND = 60;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = DROPSY_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

/**
 * Partie à gros pas : le bac principal (`main`) et, une fois posé, le bac de quarantaine
 * (`quarantine`), mondes indépendants comme dans la pièce (ADR 0061), avancés chacun de son côté
 * (même méthode que « Un nouvel arrivant »).
 */
interface Run {
  room: RoomState;
  readonly mainId: number;
  quarantineId: number | null;
  main: MutableWorld;
  quarantine: MutableWorld | null;
  progress: ScenarioProgress;
  elapsed: number;
}

/**
 * `world` avancé d'un gros pas, en place : l'écosystème puis les maladies, que l'avance à gros pas
 * ne fait pas, compteur de pas fins compris. Nourri au début de chaque jour de jeu.
 */
function stepWorld(world: MutableWorld, elapsed: number): void {
  if (elapsed % DEFAULT_DAY_LENGTH_SECONDS === 0 && world.entities.length > 0) {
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
function factsOf(run: Run): ScenarioFacts {
  const view = quarantineView(currentRoom(run), run.mainId, { world: run.main });
  return scenarioFacts(run.main, quarantineFacts(view));
}

function observe(run: Run): void {
  run.progress = advanceScenario(DROPSY_SCENARIO, run.progress, factsOf(run));
}

function startRun(): Run {
  const main = scenarioStartWorld(DROPSY_SCENARIO);
  const synced = syncRoom(null, main, []);
  return {
    room: synced.room,
    mainId: synced.selectedTankId,
    quarantineId: null,
    main,
    quarantine: null,
    progress: startScenario(DROPSY_SCENARIO, scenarioFacts(main)),
    elapsed: 0,
  };
}

/** Avance la partie de `seconds` secondes simulées, relevé après chaque pas. */
function runFor(run: Run, seconds: number): void {
  const until = run.elapsed + seconds;
  while (run.elapsed < until) {
    stepWorld(run.main, run.elapsed);
    if (run.quarantine) {
      stepWorld(run.quarantine, run.elapsed);
    }
    run.elapsed += BIG_STEP;
    observe(run);
  }
}

/** Tâche `task` notée au journal d'entretien du bac principal, comme le fait l'interface. */
function note(run: Run, task: MaintenanceTask): void {
  const world = run.main;
  world.maintenance = maintenanceDone(world.maintenance ?? initialMaintenance(0), task, world.time);
  observe(run);
}

/** Bouton « Changer l'eau » du bac principal : l'eau change, puis la tâche est notée. */
function changeWater(run: Run): void {
  changeWorldWaterInPlace(run.main);
  note(run, 'waterChange');
}

/** Le guppy du bac principal, ou `undefined` s'il n'y est plus. */
function guppyIn(world: World) {
  return world.entities.find((e) => e.species === DROPSY_SPECIES);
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
  const moved = transferFish(added.room, run.mainId, added.id, guppyIn(run.main)!.id);
  if (!moved.ok) {
    throw new Error(`transfert refusé : ${moved.message}`);
  }
  run.room = moved.room;
  run.quarantineId = added.id;
  run.main = cloneWorld(findTank(moved.room, run.mainId)!.world);
  run.quarantine = cloneWorld(findTank(moved.room, added.id)!.world);
  observe(run);
}

/** Avance jusqu'à la fin du scénario ou du temps imparti ; renvoie le temps écoulé. */
function runUntilDone(run: Run): number {
  while (run.progress.done < DROPSY_SCENARIO.steps.length && run.elapsed < ALLOWED) {
    runFor(run, BIG_STEP);
  }
  return run.elapsed;
}

describe('scénario « Le ventre gonflé » (#1243)', () => {
  const start = scenarioStartWorld(DROPSY_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(DROPSY_SCENARIO, facts);

  it('valide, proposé vingt-troisième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(DROPSY_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('hydropisie')).toBe(DROPSY_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-23)).toBe(DROPSY_SCENARIO);
    expect(DROPSY_SCENARIO.level).toBe('intermediaire');
    expect(DROPSY_SCENARIO.durationMinutes).toBe(25);
    expect(DROPSY_SCENARIO.steps.map((step) => step.id)).toEqual([
      'observe',
      'isolate',
      'water',
      'check',
    ]);
    for (const step of DROPSY_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    expect(DROPSY_SCENARIO.steps.map((step) => step.condition.kind)).toEqual([
      'maintenance-done',
      'animal-in-quarantine',
      'compound-at-most',
      'dropsy-visible-at-most',
    ]);
  });

  it('bac de départ : filtre neuf, nitrites « mauvais », un guppy au ventre gonflé, huit néons sains', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(true);
    const total = DROPSY_POPULATION.reduce((sum, group) => sum + group.count, 0);
    expect(start.entities).toHaveLength(total);
    expect(start.entities.filter((e) => e.species === DROPSY_SPECIES)).toHaveLength(1);
    expect(start.entities[0]).toMatchObject({
      species: DROPSY_SPECIES,
      dropsy: DROPSY_START_PROGRESS,
    });
    expect(dropsyStage(start.entities[0].dropsy)).toBe('gonfle');
    expect(start.entities.slice(1).every((e) => e.dropsy === undefined)).toBe(true);
    expect(facts.dropsyVisible).toBe(DROPSY_START_SICK);
    expect(start.water.nitrite).toBe(DROPSY_START_NITRITE);
    expect(DROPSY_START_NITRITE).toBeGreaterThan(FIN_ROT_NITRITE);
    expect(finRotCauses(start.water)).toBe(1);
  });

  it('les délais affichés sont ceux des constantes, sans chiffre dans les indices', () => {
    expect(DROPSY_START_PROGRESS).toBe((DROPSY_VISIBLE_AT + DROPSY_ADVANCED_AT) / 2);
    expect(DROPSY_MARGIN_MINUTES).toBe((DROPSY_ADVANCED_AT - DROPSY_START_PROGRESS) / 60);
    expect(DROPSY_DEFLATE_MINUTES).toBeCloseTo(
      (DROPSY_START_PROGRESS - DROPSY_VISIBLE_AT) / DROPSY_HEAL_SPEED / 60,
      12,
    );
    expect(DROPSY_SCENARIO.steps[1].action).toContain(`${DROPSY_MARGIN_MINUTES} minutes de jeu`);
    expect(DROPSY_SCENARIO.steps[3].action).toContain(`${DROPSY_DEFLATE_MINUTES} minutes de jeu`);
    for (const step of DROPSY_SCENARIO.steps) {
      expect(step.hint, step.id).not.toMatch(/\d/);
    }
  });

  it(
    'le bon geste : test, isolement, deux changements d’eau, puis le ventre dégonfle : terminé',
    () => {
      const run = startRun();
      note(run, 'waterTest');
      expect(run.progress.done).toBe(1);
      isolate(run);
      expect(run.progress.done).toBe(2);
      expect(factsOf(run).dropsyVisible).toBe(1);
      changeWater(run);
      expect(run.progress.done).toBe(2);
      changeWater(run);
      expect(run.progress.done).toBe(3);
      // Isolé, le guppy n'est plus dans le bac, mais son ventre gonflé compte encore.
      expect(conditionMet(DROPSY_SCENARIO.steps[3].condition, run.progress, factsOf(run))).toBe(
        false,
      );
      const elapsed = runUntilDone(run);
      expect(run.progress.done).toBe(DROPSY_SCENARIO.steps.length);
      // Le dégonflement prend le temps annoncé, à un gros pas près.
      expect(elapsed).toBeGreaterThanOrEqual(DROPSY_DEFLATE_MINUTES * 60);
      expect(elapsed).toBeLessThanOrEqual(DROPSY_DEFLATE_MINUTES * 60 + BIG_STEP);
      expect(countDropsyVisible(run.quarantine!.entities)).toBe(0);
      expect(countDropsyVisible(run.main.entities)).toBe(0);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : sel, chaleur ou médicament au lieu de l’isolement ne terminent rien',
    () => {
      for (const kind of TREATMENT_KINDS) {
        const run = startRun();
        note(run, 'waterTest');
        treatWorldInPlace(run.main, kind, 1);
        runFor(run, ALLOWED);
        expect(run.progress.done, kind).toBe(1);
        // Dans l'eau mauvaise, le guppy atteint le stade avancé : son ventre reste gonflé.
        expect(dropsyStage(guppyIn(run.main)?.dropsy), kind).toBe('herisse');
        expect(factsOf(run).dropsyVisible, kind).toBeGreaterThanOrEqual(1);
      }
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : changer l’eau sans isoler fait dégonfler le guppy, mais l’isolement manque',
    () => {
      const run = startRun();
      note(run, 'waterTest');
      changeWater(run);
      changeWater(run);
      runFor(run, ALLOWED);
      expect(factsOf(run).dropsyVisible).toBe(0);
      expect(run.progress.done).toBe(1);
    },
    LONG_TEST_MS,
  );

  it(
    'isolé trop tard, au stade avancé, le guppy ne dégonfle plus : la vérification reste ouverte',
    () => {
      const run = startRun();
      note(run, 'waterTest');
      runFor(run, DROPSY_MARGIN_MINUTES * 60 + BIG_STEP);
      expect(dropsyStage(guppyIn(run.main)?.dropsy)).toBe('herisse');
      isolate(run);
      changeWater(run);
      changeWater(run);
      expect(run.progress.done).toBe(3);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(3);
      expect(dropsyStage(run.quarantine!.entities[0].dropsy)).toBe('herisse');
    },
    LONG_TEST_MS,
  );
});

describe('condition « dropsy-visible-at-most » (#1243)', () => {
  const facts = scenarioFacts(scenarioStartWorld(DROPSY_SCENARIO));
  const progress = startScenario(DROPSY_SCENARIO, facts);

  const atMost = (count: number): ScenarioCondition => ({ kind: 'dropsy-visible-at-most', count });
  const withDropsy = (dropsyVisible: number): ScenarioFacts => ({ ...facts, dropsyVisible });

  it('bornes incluses : vraie au seuil, fausse au-dessus', () => {
    expect(conditionMet(atMost(0), progress, withDropsy(0))).toBe(true);
    expect(conditionMet(atMost(0), progress, withDropsy(1))).toBe(false);
    expect(conditionMet(atMost(2), progress, withDropsy(2))).toBe(true);
    expect(conditionMet(atMost(2), progress, withDropsy(3))).toBe(false);
  });

  it('fait non fini : jamais remplie', () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(conditionMet(atMost(MAX_TOTAL_FISH - 1), progress, withDropsy(value))).toBe(false);
    }
  });

  it('seuil entier dans [0, MAX_TOTAL_FISH − 1] seulement', () => {
    for (const value of [0, 1, MAX_TOTAL_FISH - 1]) {
      expect(unreachable(atMost(value)), String(value)).toBeNull();
    }
    for (const value of [-1, 0.5, MAX_TOTAL_FISH, Number.NaN, Infinity]) {
      expect(unreachable(atMost(value)), String(value)).toContain('ventre gonflé');
    }
  });

  it('compte le bac et la quarantaine ensemble', () => {
    const world = scenarioStartWorld(DROPSY_SCENARIO);
    expect(scenarioFacts(world).dropsyVisible).toBe(1);
    expect(scenarioFacts(world, NO_QUARANTINE_FACTS).dropsyVisible).toBe(1);
    const isolated = { quarantined: [DROPSY_SPECIES] as const, quarantineTreatment: false };
    expect(scenarioFacts(world, { ...isolated, dropsyVisible: 2 }).dropsyVisible).toBe(3);
  });
});

describe('hydropisie au départ et dans la quarantaine (#1243)', () => {
  /** Animaux du bac de départ, sans maladie. */
  const healthy = () =>
    cloneWorld(
      scenarioStartWorld({
        ...DROPSY_SCENARIO,
        start: { ...DROPSY_SCENARIO.start, dropsyVisible: 0 },
      }),
    ).entities.map((e) => ({ ...e }));

  it('les premiers qui peuvent l’attraper, au milieu du stade « ventre gonflé »', () => {
    const animals = healthy();
    swellAtStartInPlace(animals, 'tropical', 3);
    expect(animals.slice(0, 3).every((a) => a.dropsy === DROPSY_START_PROGRESS)).toBe(true);
    expect(animals.slice(3).every((a) => a.dropsy === undefined)).toBe(true);
    expect(countDropsyVisible(animals)).toBe(3);
  });

  it('nul, négatif ou non fini : personne ; trop grand : tous', () => {
    for (const count of [0, -2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const animals = healthy();
      swellAtStartInPlace(animals, 'tropical', count);
      expect(countDropsyVisible(animals), String(count)).toBe(0);
    }
    const animals = healthy();
    swellAtStartInPlace(animals, 'tropical', 100);
    expect(countDropsyVisible(animals)).toBe(animals.length);
  });

  it('début sans signe : pas compté ; stade avancé : compté', () => {
    expect(countDropsyVisible([{ dropsy: 0 }, { dropsy: DROPSY_VISIBLE_AT - 1 }, {}])).toBe(0);
    expect(
      countDropsyVisible([{ dropsy: DROPSY_VISIBLE_AT }, { dropsy: DROPSY_ADVANCED_AT }]),
    ).toBe(2);
  });

  it('bac de départ hors bornes refusé par la validation', () => {
    for (const dropsyVisible of [-1, 1.5, MAX_TOTAL_FISH + 1, Number.NaN]) {
      const scenario = { ...DROPSY_SCENARIO, start: { ...DROPSY_SCENARIO.start, dropsyVisible } };
      expect(validateScenario(scenario).ok, String(dropsyVisible)).toBe(false);
    }
  });

  it('la vue de la quarantaine compte les ventres gonflés et change avec eux', () => {
    const run = startRun();
    isolate(run);
    const view = quarantineView(currentRoom(run), run.mainId, { world: run.main });
    expect(view.tanks[0].dropsy).toBe(1);
    expect(quarantineFacts(view).dropsyVisible).toBe(1);
    const healed = { ...view, tanks: [{ ...view.tanks[0], dropsy: 0 }] };
    expect(sameQuarantine(view, healed)).toBe(false);
    expect(
      sameQuarantine(healed, { ...healed, tanks: [{ ...healed.tanks[0], dropsy: undefined }] }),
    ).toBe(true);
  });
});
