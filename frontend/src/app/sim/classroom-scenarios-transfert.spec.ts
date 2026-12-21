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
  type ScenarioProgress,
} from './classroom-scenario';
import {
  TRANSFER_ARRIVAL_PH,
  TRANSFER_ARRIVAL_TEMPERATURE,
  TRANSFER_PH_DOSES,
  TRANSFER_PH_GAP,
  TRANSFER_POPULATION,
  TRANSFER_SCENARIO,
  TRANSFER_SPECIES,
  TRANSFER_START_PH,
  TRANSFER_START_TEMPERATURE,
  TRANSFER_TEMPERATURE_GAP,
  TRANSFER_WATCH_DAYS,
} from './classroom-scenario-transfer';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { SICK_HEALTH } from './health-summary';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { PH_REGULATOR_WAIT_SECONDS } from './ph-regulator';
import {
  QUARANTINE_TANK_NAME,
  QUARANTINE_TANK_SIZE,
  quarantineFacts,
  quarantineView,
} from './quarantine';
import { addTank, findTank, syncRoom, type RoomState } from './room-state';
import { speciesSheet } from './species-sheet';
import { validateScenario } from './scenario-validation';
import {
  MAX_TRANSFER_PH_GAP,
  MAX_TRANSFER_TEMPERATURE_GAP,
  transferAcclimated,
  transferFacts,
  transferUnreachable,
} from './scenario-transfer';
import { transferFish } from './tank-transfer';
import { cloneWorld, doseWorldPhRegulatorInPlace, setWorldHeaterInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 10;

/** Délai des tests qui simulent un jour de jeu ou plus (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = TRANSFER_SCENARIO.durationMinutes * 60 * 4;

/**
 * Partie à gros pas : le bac du magasin (`main`, le bac affiché, qui avance) et, une fois posé, le
 * bac de transfert (`transfer`), figé comme tout bac posé de la pièce (ADR 0061).
 */
interface Run {
  room: RoomState;
  readonly mainId: number;
  transferId: number | null;
  main: MutableWorld;
  progress: ScenarioProgress;
}

/** Pièce du scénario mise à jour avec le monde affiché de `run`. */
function currentRoom(run: Run): RoomState {
  return {
    ...run.room,
    tanks: run.room.tanks.map((tank) =>
      tank.id === run.mainId ? { ...tank, world: run.main } : tank,
    ),
  };
}

/** Relevé du scénario : le bac affiché, et les bacs posés vus par la liste des bacs. */
function factsOf(run: Run) {
  const view = quarantineView(currentRoom(run), run.mainId, { world: run.main });
  return scenarioFacts(run.main, quarantineFacts(view));
}

function observe(run: Run): number {
  run.progress = advanceScenario(TRANSFER_SCENARIO, run.progress, factsOf(run));
  return run.progress.done;
}

function startRun(): Run {
  const main = scenarioStartWorld(TRANSFER_SCENARIO);
  const synced = syncRoom(null, main, []);
  return {
    room: synced.room,
    mainId: synced.selectedTankId,
    transferId: null,
    main,
    progress: startScenario(TRANSFER_SCENARIO, scenarioFacts(main)),
  };
}

/** Avance le bac affiché de `seconds` secondes de jeu, relevé à chaque gros pas. */
function runFor(run: Run, seconds: number): void {
  const until = run.main.time + seconds;
  while (run.main.time < until) {
    advanceEcosystemInPlace(run.main, BIG_STEP);
    observe(run);
  }
}

/** « Isoler en quarantaine » : pose le bac de transfert (`addTank`, comme `TankRoomController`). */
function installTransferTank(run: Run): void {
  const added = addTank(currentRoom(run), {
    environment: 'tropical',
    size: QUARANTINE_TANK_SIZE,
    placement: { supportId: null, x: 2.5, z: 2, quarter: 0 },
    name: QUARANTINE_TANK_NAME,
  });
  if (!added.ok) {
    throw new Error(`pose refusée : ${added.reason}`);
  }
  run.room = added.room;
  run.transferId = added.id;
  observe(run);
}

/** Relit le bac affiché dans la pièce `room` après un transfert. */
function adopt(run: Run, room: RoomState): void {
  run.room = room;
  run.main = cloneWorld(findTank(room, run.mainId)!.world);
  observe(run);
}

/** « Transférer à l'épuisette » le platy du bac `fromId` au bac `toId`. */
function move(run: Run, fromId: number, toId: number): void {
  const room = currentRoom(run);
  const platy = findTank(room, fromId)!.world.entities.find((e) => e.species === TRANSFER_SPECIES);
  const moved = transferFish(room, fromId, toId, platy!.id);
  if (!moved.ok) {
    throw new Error(`transfert refusé : ${moved.message}`);
  }
  adopt(run, moved.room);
}

/** « Fait » sur « Test de l'eau » au calendrier du bac affiché. */
function testWater(run: Run): void {
  run.main.maintenance = maintenanceDone(
    run.main.maintenance ?? initialMaintenance(0),
    'waterTest',
    run.main.time,
  );
  observe(run);
}

/** Chauffage réglé sur l'eau d'arrivée, puis les doses de « pH − » espacées de l'attente. */
function matchWater(run: Run): void {
  setWorldHeaterInPlace(run.main, TRANSFER_ARRIVAL_TEMPERATURE);
  for (let dose = 0; dose < TRANSFER_PH_DOSES; dose++) {
    expect(doseWorldPhRegulatorInPlace(run.main, -1).ok, `dose ${dose + 1}`).toBe(true);
    runFor(run, PH_REGULATOR_WAIT_SECONDS);
  }
}

function stepId(run: Run): string | null {
  return TRANSFER_SCENARIO.steps[run.progress.done]?.id ?? null;
}

describe('scénario « Un bac de transfert pour l’achat » (#1277)', () => {
  it('valide, proposé onzième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(TRANSFER_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('bac-transfert')).toBe(TRANSFER_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-11)).toBe(TRANSFER_SCENARIO);
    expect(TRANSFER_SCENARIO.level).toBe('intermediaire');
    expect(TRANSFER_SCENARIO.durationMinutes).toBe(20);
    expect(TRANSFER_SCENARIO.steps.map((step) => step.id)).toEqual([
      'compare',
      'match',
      'transfer',
      'watch',
    ]);
    const run = startRun();
    for (const step of TRANSFER_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, factsOf(run)), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, huit néons et le platy, eau à 21,5 °C et pH 7,4', () => {
    const run = startRun();
    const { main } = run;
    expect(main.environment).toBe('tropical');
    expect(TRANSFER_SCENARIO.start.newFilter).toBe(false);
    for (const { species, count } of TRANSFER_POPULATION) {
      expect(
        main.entities.filter((e) => e.species === species),
        species,
      ).toHaveLength(count);
    }
    expect(main.water.temperature).toBe(TRANSFER_START_TEMPERATURE);
    expect(main.water.heater).toBe(TRANSFER_START_TEMPERATURE);
    expect(main.water.ph).toBe(TRANSFER_START_PH);
    // Dans la plage tolérée du platy et du néon : le transfert n'est pas refusé pour la température.
    for (const species of [TRANSFER_SPECIES, 'neon'] as const) {
      const tolerated = speciesSheet(species).temperatureTolerated.value;
      expect(TRANSFER_START_TEMPERATURE).toBeGreaterThanOrEqual(tolerated.min);
      expect(TRANSFER_ARRIVAL_TEMPERATURE).toBeLessThanOrEqual(tolerated.max);
    }
    expect(factsOf(run).transferGaps).toEqual([]);
  });

  it('le bac de transfert posé a l’eau annoncée par les consignes : 24 °C, pH 7', () => {
    const run = startRun();
    installTransferTank(run);
    const water = findTank(run.room, run.transferId!)!.world.water;
    expect(water.temperature).toBe(TRANSFER_ARRIVAL_TEMPERATURE);
    expect(water.ph).toBe(TRANSFER_ARRIVAL_PH);
    const [gap] = factsOf(run).transferGaps;
    expect(gap.temperature).toBeCloseTo(2.5, 9);
    expect(gap.ph).toBeCloseTo(0.4, 9);
    expect(gap.temperature).toBeGreaterThan(TRANSFER_TEMPERATURE_GAP);
    expect(gap.ph).toBeGreaterThan(TRANSFER_PH_GAP);
    expect(TRANSFER_PH_DOSES).toBe(2);
  });

  it(
    'dans l’ordre : comparer, rapprocher l’eau du départ, transférer, surveiller un jour',
    () => {
      const run = startRun();
      installTransferTank(run);
      testWater(run);
      expect(stepId(run)).toBe('match');
      matchWater(run);
      expect(stepId(run)).toBe('transfer');
      move(run, run.mainId, run.transferId!);
      expect(stepId(run)).toBe('watch');
      // Les néons restés au magasin sont nourris d'un clic, comme le demande la consigne.
      feedAnimalsInPlace(run.main);
      runFor(run, TRANSFER_WATCH_DAYS * DEFAULT_DAY_LENGTH_SECONDS);
      expect(run.progress.done).toBe(TRANSFER_SCENARIO.steps.length);
      expect(run.main.time).toBeLessThanOrEqual(ALLOWED);
      const platy = findTank(currentRoom(run), run.transferId!)!.world.entities.find(
        (e) => e.species === TRANSFER_SPECIES,
      );
      expect(platy?.health).toBeGreaterThanOrEqual(SICK_HEALTH);
      const neons = run.main.entities.filter((e) => e.species === 'neon');
      expect(neons).toHaveLength(8);
      expect(Math.min(...neons.map((e) => e.health))).toBeGreaterThanOrEqual(SICK_HEALTH);
    },
    LONG_TEST_MS,
  );

  it(
    'le mauvais geste : transférer tout de suite bloque l’acclimatation, pas de fin',
    () => {
      const run = startRun();
      installTransferTank(run);
      testWater(run);
      move(run, run.mainId, run.transferId!);
      expect(stepId(run)).toBe('match');
      // L'eau rapprochée après coup ne rattrape rien : le platy n'est plus au départ.
      matchWater(run);
      runFor(run, ALLOWED - run.main.time);
      expect(stepId(run)).toBe('match');
      expect(run.progress.done).toBeLessThan(TRANSFER_SCENARIO.steps.length);
      // Ramené au départ, l'eau maintenant proche : l'acclimatation se coche, puis le transfert.
      move(run, run.transferId!, run.mainId);
      expect(stepId(run)).toBe('transfer');
      move(run, run.mainId, run.transferId!);
      expect(stepId(run)).toBe('watch');
    },
    LONG_TEST_MS,
  );

  it(
    'le chauffage seul ne suffit pas : l’écart de pH garde la consigne fausse',
    () => {
      const run = startRun();
      installTransferTank(run);
      testWater(run);
      setWorldHeaterInPlace(run.main, TRANSFER_ARRIVAL_TEMPERATURE);
      runFor(run, ALLOWED - run.main.time);
      expect(stepId(run)).toBe('match');
      expect(factsOf(run).transferGaps[0].temperature).toBeLessThanOrEqual(
        TRANSFER_TEMPERATURE_GAP,
      );
    },
    LONG_TEST_MS,
  );

  it('sans bac de transfert, ou sans rien régler, l’acclimatation reste fausse', () => {
    const run = startRun();
    testWater(run);
    runFor(run, DEFAULT_DAY_LENGTH_SECONDS / 2);
    expect(stepId(run)).toBe('match');
    installTransferTank(run);
    runFor(run, DEFAULT_DAY_LENGTH_SECONDS / 2);
    expect(stepId(run)).toBe('match');
  });
});

describe('condition « transfer-acclimated » (#1277)', () => {
  const ok = { species: 'platy', temperature: 1, ph: 0.2 } as const;

  it('relevé : espèces du bac affiché sans doublon, écart absolu avec chaque bac de transfert', () => {
    const facts = transferFacts(
      [{ species: 'neon' }, { species: 'platy' }, { species: 'neon' }],
      { temperature: 21.5, ph: 7.4 },
      [
        { temperature: 24, ph: 7 },
        { temperature: 20, ph: 7.6 },
      ],
    );
    expect(facts.speciesHere).toEqual(['neon', 'platy']);
    expect(facts.transferGaps).toHaveLength(2);
    expect(facts.transferGaps[0].temperature).toBeCloseTo(2.5, 9);
    expect(facts.transferGaps[0].ph).toBeCloseTo(0.4, 9);
    expect(facts.transferGaps[1].temperature).toBeCloseTo(1.5, 9);
    expect(facts.transferGaps[1].ph).toBeCloseTo(0.2, 9);
    expect(transferFacts([], { temperature: 24, ph: 7 })).toEqual({
      speciesHere: [],
      transferGaps: [],
    });
  });

  it('vraie au seuil exact, malgré l’arrondi des doses de 0,1 ; fausse juste au-dessus', () => {
    const here = (temperature: number, ph: number) =>
      transferFacts([{ species: 'platy' }], { temperature, ph }, [{ temperature: 24, ph: 7 }]);
    expect(transferAcclimated(ok, here(23, 7.4 - 0.1 - 0.1))).toBe(true);
    expect(transferAcclimated(ok, here(25, 6.8))).toBe(true);
    expect(transferAcclimated(ok, here(22.9, 7))).toBe(false);
    expect(transferAcclimated(ok, here(24, 7.25))).toBe(false);
    expect(transferAcclimated(ok, here(Number.NaN, 7))).toBe(false);
    expect(transferAcclimated(ok, here(24, Number.POSITIVE_INFINITY))).toBe(false);
  });

  it('bornes : espèce du catalogue, écarts dans ]0, max] et finis', () => {
    expect(transferUnreachable(ok)).toBeNull();
    expect(
      transferUnreachable({
        ...ok,
        temperature: MAX_TRANSFER_TEMPERATURE_GAP,
        ph: MAX_TRANSFER_PH_GAP,
      }),
    ).toBeNull();
    const invalid: readonly Record<string, unknown>[] = [
      { species: 'licorne' },
      { temperature: 0 },
      { temperature: -1 },
      { temperature: MAX_TRANSFER_TEMPERATURE_GAP + 0.1 },
      { temperature: Number.NaN },
      { temperature: Number.POSITIVE_INFINITY },
      { ph: 0 },
      { ph: MAX_TRANSFER_PH_GAP + 0.1 },
      { ph: Number.NaN },
    ];
    for (const change of invalid) {
      const condition = {
        kind: 'transfer-acclimated',
        ...ok,
        ...change,
      } as ScenarioCondition;
      expect(unreachable(condition), JSON.stringify(change)).not.toBeNull();
    }
  });
});
