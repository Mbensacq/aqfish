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
  type ScenarioProgress,
} from './classroom-scenario';
import {
  HARD_WATER_COUNT,
  HARD_WATER_GH,
  HARD_WATER_KH,
  HARD_WATER_RANGES,
  HARD_WATER_SCENARIO,
  HARD_WATER_SOFT_SPECIES,
  HARD_WATER_SPECIES,
  HARD_WATER_TAP_GH,
  hardWaterRangeFr,
} from './classroom-scenario-hard-water';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace } from './ecosystem-step';
import { livesIn } from './environment';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { setPopulationInPlace } from './population';
import { careUnreachable } from './scenario-care-conditions';
import {
  applyStartHardnessInPlace,
  hardnessCompatible,
  hardnessFacts,
  hardnessFits,
} from './scenario-hardness';
import { invalidStart } from './scenario-start-check';
import { validateScenario } from './scenario-validation';
import { SPECIES, type SpeciesId } from './species';
import { speciesSheet } from './species-sheet';
import {
  MAX_HARDNESS,
  TAP_HARDNESS,
  hardnessAfterWaterChange,
  waterHardness,
} from './water-hardness';
import { advanceInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins (`SIM_DT`) d'une seconde de jeu. */
const SECOND_STEPS = 60;

/** Délai des tests qui simulent un jour de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

const STEPS = HARD_WATER_SCENARIO.steps.length;

/** Partie simulée. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(HARD_WATER_SCENARIO);
  return { world, progress: startScenario(HARD_WATER_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(HARD_WATER_SCENARIO, run.progress, scenarioFacts(run.world));
  return run.progress.done;
}

/** « Fait » sur « Test de l'eau » du panneau Entretien. */
function testWater(run: Run): number {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'waterTest',
    world.time,
  );
  return follow(run);
}

/** Effectif de `species` porté à `count`, comme « Ajouter au bac » ou le panneau Population. */
function setCount(run: Run, species: SpeciesId, count: number): number {
  setPopulationInPlace(run.world, species, count);
  return follow(run);
}

/** Fait avancer `run` à gros pas pendant `seconds` secondes simulées, en suivant les consignes. */
function runFor(run: Run, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds && run.progress.done < STEPS; elapsed += BIG_STEP) {
    advanceEcosystemInPlace(run.world, BIG_STEP);
    follow(run);
  }
}

describe('scénario « L’eau dure et les poissons d’eau douce » (#1290)', () => {
  it('valide, proposé sixième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(HARD_WATER_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('eau-dure')).toBe(HARD_WATER_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-6)).toBe(HARD_WATER_SCENARIO);
    expect(HARD_WATER_SCENARIO.level).toBe('decouverte');
    expect(HARD_WATER_SCENARIO.durationMinutes).toBe(15);
    expect(HARD_WATER_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'choose',
      'wait',
      'check',
    ]);
    expect(HARD_WATER_SCENARIO.steps.map((step) => step.condition)).toEqual([
      { kind: 'maintenance-done', task: 'waterTest' },
      { kind: 'hardness-compatible-species', count: HARD_WATER_COUNT },
      { kind: 'days-elapsed-at-least', days: 1 },
      { kind: 'hardness-compatible-species', count: HARD_WATER_COUNT },
    ]);
    const run = startRun();
    for (const step of HARD_WATER_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
      expect(unreachable(step.condition), step.id).toBeNull();
    }
  });

  it('part d’un bac tropical sans animaux, filtre mûr, eau dure écrite dans l’eau', () => {
    const world = scenarioStartWorld(HARD_WATER_SCENARIO);
    expect(world.environment).toBe('tropical');
    expect(world.entities).toEqual([]);
    expect(world.water.gh).toBe(HARD_WATER_GH);
    expect(world.water.kh).toBe(HARD_WATER_KH);
    expect(waterHardness(world.water, world.environment)).toEqual({
      gh: HARD_WATER_GH,
      kh: HARD_WATER_KH,
    });
    const facts = scenarioFacts(world);
    expect(facts.kh).toBe(HARD_WATER_KH);
    expect(facts.hardnessFit).toBe(0);
    expect(facts.hardnessMisfit).toBe(0);
  });

  it('l’eau du robinet du bac tropical ne départage pas les espèces : d’où une eau dure choisie', () => {
    expect(HARD_WATER_TAP_GH).toBe(TAP_HARDNESS.tropical.gh);
    expect(HARD_WATER_GH).toBeGreaterThan(HARD_WATER_TAP_GH);
    for (const species of [HARD_WATER_SPECIES, ...HARD_WATER_SOFT_SPECIES]) {
      expect(hardnessFits(species, TAP_HARDNESS.tropical), species).toBe(true);
    }
  });

  it('trois espèces du bac tropical : seule la plage du platy couvre l’eau du bac', () => {
    const hardness = { gh: HARD_WATER_GH, kh: HARD_WATER_KH };
    expect(livesIn('tropical', HARD_WATER_SPECIES)).toBe(true);
    expect(hardnessFits(HARD_WATER_SPECIES, hardness)).toBe(true);
    for (const species of HARD_WATER_SOFT_SPECIES) {
      expect(livesIn('tropical', species), species).toBe(true);
      expect(hardnessFits(species, hardness), species).toBe(false);
    }
    expect(HARD_WATER_COUNT).toBe(speciesSheet('platy').minGroup.value);
    expect(HARD_WATER_RANGES.platy).toBe(speciesSheet('platy').hardness.value);
    expect(hardWaterRangeFr('neon')).toBe('1 à 12');
    expect(hardWaterRangeFr('corydora')).toBe('0 à 12');
    expect(hardWaterRangeFr('platy')).toBe('10 à 25');
  });

  it(
    'bon geste : mesurer, ajouter trois platys, un jour de jeu, le scénario se termine',
    () => {
      const run = startRun();
      expect(testWater(run)).toBe(1);
      expect(setCount(run, HARD_WATER_SPECIES, HARD_WATER_COUNT - 1)).toBe(1);
      expect(setCount(run, HARD_WATER_SPECIES, HARD_WATER_COUNT)).toBe(2);
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS / 2);
      expect(run.progress.done).toBe(2);
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS);
      expect(run.progress.done).toBe(STEPS);
      expect(waterHardness(run.world.water, run.world.environment).gh).toBe(HARD_WATER_GH);
    },
    LONG_TEST_MS,
  );

  it('les platys nagent et gardent la consigne vraie au pas fin', () => {
    const run = startRun();
    testWater(run);
    setCount(run, HARD_WATER_SPECIES, HARD_WATER_COUNT);
    for (let s = 0; s < 30; s++) {
      advanceInPlace(run.world, SECOND_STEPS);
    }
    const facts = scenarioFacts(run.world);
    expect(facts.hardnessFit).toBeGreaterThanOrEqual(HARD_WATER_COUNT);
    expect(facts.hardnessMisfit).toBe(0);
    expect(conditionMet(HARD_WATER_SCENARIO.steps[3].condition, run.progress, facts)).toBe(true);
  });

  for (const species of HARD_WATER_SOFT_SPECIES) {
    it(
      `mauvais geste : des ${species} ne terminent pas le scénario, même après un jour`,
      () => {
        const run = startRun();
        testWater(run);
        expect(setCount(run, species, 6)).toBe(1);
        runFor(run, DEFAULT_DAY_LENGTH_SECONDS * 1.5);
        expect(run.progress.done).toBe(1);
        expect(scenarioFacts(run.world).hardnessMisfit).toBe(6);
      },
      LONG_TEST_MS,
    );
  }

  it(
    'un seul poisson d’eau douce avec les platys suffit à bloquer ; le retirer débloque',
    () => {
      const run = startRun();
      testWater(run);
      setCount(run, 'neon', 1);
      expect(setCount(run, HARD_WATER_SPECIES, HARD_WATER_COUNT)).toBe(1);
      expect(setCount(run, 'neon', 0)).toBe(2);
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS / 2);
      expect(setCount(run, 'corydora', 1)).toBe(2);
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS);
      expect(run.progress.done).toBe(3);
      expect(setCount(run, 'corydora', 0)).toBe(STEPS);
    },
    LONG_TEST_MS,
  );

  it('un changement d’eau avec l’eau du robinet laisse le platy dans sa plage, le néon dehors', () => {
    const gh = hardnessAfterWaterChange(HARD_WATER_GH, HARD_WATER_TAP_GH, 0.5);
    expect(gh).toBe(14);
    expect(hardnessFits('platy', { gh, kh: HARD_WATER_KH })).toBe(true);
    expect(hardnessFits('neon', { gh, kh: HARD_WATER_KH })).toBe(false);
  });

  it('aucun titre de consigne ne nomme une espèce : le titre ne souffle pas la réponse (#1299)', () => {
    const names = (Object.keys(SPECIES) as SpeciesId[]).flatMap((id) => [
      id,
      SPECIES[id].name.toLowerCase(),
    ]);
    for (const step of HARD_WATER_SCENARIO.steps) {
      const title = step.title.toLowerCase();
      for (const name of names) {
        expect(title.includes(name), `${step.id} : « ${step.title} » contient « ${name} »`).toBe(
          false,
        );
      }
    }
    expect(HARD_WATER_SCENARIO.steps.find((step) => step.id === 'wait')?.title).toBe(
      'Laisser les poissons s’installer',
    );
  });
});

describe('dureté et espèces : faits et condition (#1290)', () => {
  it('bornes de plage comprises, valeur non finie hors plage', () => {
    const { min, max } = speciesSheet('platy').hardness.value;
    expect(hardnessFits('platy', { gh: min, kh: 0 })).toBe(true);
    expect(hardnessFits('platy', { gh: max, kh: 0 })).toBe(true);
    expect(hardnessFits('platy', { gh: min - 0.01, kh: 0 })).toBe(false);
    expect(hardnessFits('platy', { gh: max + 0.01, kh: 0 })).toBe(false);
    expect(hardnessFits('platy', { gh: Number.NaN, kh: 0 })).toBe(false);
    expect(hardnessFits('platy', { gh: Infinity, kh: 0 })).toBe(false);
  });

  it('les espèces de récif sont comparées sur le KH, pas sur la GH', () => {
    const reef = speciesSheet('clown').hardness.value;
    expect(reef.kind).toBe('kh');
    expect(hardnessFits('clown', TAP_HARDNESS.recif)).toBe(true);
    expect(hardnessFits('clown', { gh: TAP_HARDNESS.recif.gh, kh: reef.max + 1 })).toBe(false);
    expect(hardnessFits('clown', { gh: 0, kh: reef.min })).toBe(true);
  });

  it('compte les animaux dans et hors de leur plage, aucun animal : zéro partout', () => {
    const hardness = { gh: HARD_WATER_GH, kh: HARD_WATER_KH };
    expect(hardnessFacts([], hardness)).toEqual({ hardnessFit: 0, hardnessMisfit: 0 });
    const animals = [{ species: 'platy' }, { species: 'neon' }, { species: 'platy' }] as const;
    expect(hardnessFacts(animals, hardness)).toEqual({ hardnessFit: 2, hardnessMisfit: 1 });
  });

  it('condition : seuil atteint sans aucun animal hors plage ; relevé non fini refusé', () => {
    expect(hardnessCompatible(3, { hardnessFit: 3, hardnessMisfit: 0 })).toBe(true);
    expect(hardnessCompatible(3, { hardnessFit: 2, hardnessMisfit: 0 })).toBe(false);
    expect(hardnessCompatible(3, { hardnessFit: 9, hardnessMisfit: 1 })).toBe(false);
    expect(hardnessCompatible(1, { hardnessFit: Number.NaN, hardnessMisfit: 0 })).toBe(false);
    expect(hardnessCompatible(1, { hardnessFit: Infinity, hardnessMisfit: 0 })).toBe(false);
    expect(hardnessCompatible(1, { hardnessFit: 1, hardnessMisfit: Number.NaN })).toBe(false);
  });

  it('nombre d’animaux entier dans [1, MAX_TOTAL_FISH], sinon inatteignable', () => {
    const at = (count: number) => careUnreachable({ kind: 'hardness-compatible-species', count });
    expect(at(1)).toBeNull();
    expect(at(MAX_TOTAL_FISH)).toBeNull();
    for (const count of [0, -1, 1.5, MAX_TOTAL_FISH + 1, Number.NaN, Infinity]) {
      expect(at(count), String(count)).not.toBeNull();
    }
  });

  it('dureté de départ : écrite si donnée, rien sinon ; bornes de la dureté', () => {
    const water: { gh?: number; kh?: number } = {};
    applyStartHardnessInPlace(water, undefined, undefined);
    expect(water).toEqual({});
    applyStartHardnessInPlace(water, 18, undefined);
    expect(water).toEqual({ gh: 18 });
    applyStartHardnessInPlace(water, undefined, 10);
    expect(water).toEqual({ gh: 18, kh: 10 });
    const start = (patch: Partial<ClassroomScenario['start']>) =>
      invalidStart({ ...HARD_WATER_SCENARIO.start, ...patch });
    expect(start({})).toBeNull();
    expect(start({ gh: 0, kh: MAX_HARDNESS })).toBeNull();
    for (const value of [-0.1, MAX_HARDNESS + 1, Number.NaN, Infinity]) {
      expect(start({ gh: value }), `gh ${value}`).not.toBeNull();
      expect(start({ kh: value }), `kh ${value}`).not.toBeNull();
    }
  });
});
