// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  LONELY_SCHOOL_COUNT,
  LONELY_SCHOOL_MIN_GROUP,
  LONELY_SCHOOL_SCENARIO,
  LONELY_SCHOOL_SPECIES,
  LONELY_SCHOOL_START,
} from './classroom-scenario-lonely-school';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { livesIn } from './environment';
import { setPopulationInPlace } from './population';
import { careUnreachable } from './scenario-care-conditions';
import {
  GROUP_SPECIES,
  SCHOOL_COUNT_BOUNDS,
  isGroupSpecies,
  schoolComplete,
  schoolFacts,
} from './scenario-school';
import { validateScenario } from './scenario-validation';
import { SPECIES, type SpeciesId } from './species';
import { speciesSheet } from './species-sheet';
import { advanceInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins (`SIM_DT`) d'une seconde de jeu. */
const SECOND_STEPS = 60;

/** Délai des tests qui simulent un jour de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 60_000;

const STEPS = LONELY_SCHOOL_SCENARIO.steps.length;

/** Partie simulée. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(LONELY_SCHOOL_SCENARIO);
  return { world, progress: startScenario(LONELY_SCHOOL_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(LONELY_SCHOOL_SCENARIO, run.progress, scenarioFacts(run.world));
  return run.progress.done;
}

/** Repas du bouton « Nourrir » : le compteur de granulés avance (`docs/PIEGES.md`, cycle 445). */
function feed(run: Run): number {
  feedAnimalsInPlace(run.world);
  run.world.nextFoodId += 1;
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

/** Nombre d'animaux de `species` dans `run`. */
function countOf(run: Run, species: SpeciesId): number {
  return run.world.entities.filter((animal) => animal.species === species).length;
}

describe('scénario « Le banc qui se sent seul » (#1302)', () => {
  it('valide, proposé quatrième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(LONELY_SCHOOL_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('banc-seul')).toBe(LONELY_SCHOOL_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-4)).toBe(LONELY_SCHOOL_SCENARIO);
    expect(LONELY_SCHOOL_SCENARIO.level).toBe('decouverte');
    expect(LONELY_SCHOOL_SCENARIO.durationMinutes).toBe(15);
    expect(LONELY_SCHOOL_SCENARIO.steps.map((step) => step.id)).toEqual([
      'count',
      'complete',
      'wait',
      'check',
    ]);
    expect(LONELY_SCHOOL_SCENARIO.steps.map((step) => step.condition)).toEqual([
      { kind: 'fed' },
      { kind: 'school-complete', count: LONELY_SCHOOL_COUNT },
      { kind: 'days-elapsed-at-least', days: 1 },
      { kind: 'school-complete', count: LONELY_SCHOOL_COUNT },
    ]);
    const run = startRun();
    for (const step of LONELY_SCHOOL_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, scenarioFacts(run.world)), step.id).toBe(
        false,
      );
      expect(unreachable(step.condition), step.id).toBeNull();
    }
  });

  it('part d’un bac tropical mûr avec deux néons, un banc sous son groupe minimal', () => {
    const world = scenarioStartWorld(LONELY_SCHOOL_SCENARIO);
    expect(world.environment).toBe('tropical');
    expect(world.entities.map((animal) => animal.species)).toEqual(['neon', 'neon']);
    expect(LONELY_SCHOOL_START).toBe(2);
    expect(livesIn('tropical', LONELY_SCHOOL_SPECIES)).toBe(true);
    expect(LONELY_SCHOOL_MIN_GROUP).toBe(speciesSheet('neon').minGroup.value);
    expect(LONELY_SCHOOL_MIN_GROUP).toBeGreaterThanOrEqual(6);
    const facts = scenarioFacts(world);
    expect(facts.schoolsComplete).toBe(0);
    expect(facts.schoolsShort).toBe(1);
  });

  it(
    'bon geste : nourrir, compléter le banc de néons, un jour de jeu, le scénario se termine',
    () => {
      const run = startRun();
      expect(feed(run)).toBe(1);
      expect(setCount(run, LONELY_SCHOOL_SPECIES, LONELY_SCHOOL_MIN_GROUP - 1)).toBe(1);
      expect(setCount(run, LONELY_SCHOOL_SPECIES, LONELY_SCHOOL_MIN_GROUP)).toBe(2);
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS * 1.5);
      expect(run.progress.done).toBe(STEPS);
      expect(countOf(run, LONELY_SCHOOL_SPECIES)).toBeGreaterThanOrEqual(LONELY_SCHOOL_MIN_GROUP);
    },
    LONG_TEST_MS,
  );

  it('le banc complété nage et garde la consigne vraie au pas fin', () => {
    const run = startRun();
    feed(run);
    setCount(run, LONELY_SCHOOL_SPECIES, LONELY_SCHOOL_MIN_GROUP);
    for (let s = 0; s < 30; s++) {
      advanceInPlace(run.world, SECOND_STEPS);
    }
    const facts = scenarioFacts(run.world);
    expect(facts.schoolsComplete).toBe(1);
    expect(facts.schoolsShort).toBe(0);
    expect(conditionMet(LONELY_SCHOOL_SCENARIO.steps[3].condition, run.progress, facts)).toBe(true);
  });

  it(
    'mauvais geste : un seul néon de plus ne termine pas le scénario, même après un jour',
    () => {
      const run = startRun();
      feed(run);
      expect(setCount(run, LONELY_SCHOOL_SPECIES, LONELY_SCHOOL_START + 1)).toBe(1);
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS * 1.5);
      expect(run.progress.done).toBe(1);
      expect(scenarioFacts(run.world).schoolsShort).toBe(1);
    },
    LONG_TEST_MS,
  );

  for (const [species, count] of [
    ['ancistrus', 1],
    ['platy', 6],
  ] as const) {
    it(
      `mauvais geste : ${count} ${species} au lieu de néons ne terminent pas le scénario`,
      () => {
        const run = startRun();
        feed(run);
        expect(setCount(run, species, count)).toBe(1);
        runFor(run, DEFAULT_DAY_LENGTH_SECONDS * 1.5);
        expect(run.progress.done).toBe(1);
        expect(scenarioFacts(run.world).schoolsShort).toBe(1);
      },
      LONG_TEST_MS,
    );
  }

  it('retirer les deux néons ne termine pas le scénario : plus aucun banc dans le bac', () => {
    const run = startRun();
    feed(run);
    expect(setCount(run, LONELY_SCHOOL_SPECIES, 0)).toBe(1);
    expect(scenarioFacts(run.world)).toMatchObject({ schoolsComplete: 0, schoolsShort: 0 });
  });

  it(
    'un banc trop petit ajouté plus tard bloque la vérification ; le compléter débloque',
    () => {
      const run = startRun();
      feed(run);
      expect(setCount(run, LONELY_SCHOOL_SPECIES, LONELY_SCHOOL_MIN_GROUP)).toBe(2);
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS / 2);
      expect(setCount(run, 'corydora', 2)).toBe(2);
      runFor(run, DEFAULT_DAY_LENGTH_SECONDS);
      expect(run.progress.done).toBe(3);
      expect(setCount(run, 'corydora', speciesSheet('corydora').minGroup.value)).toBe(STEPS);
    },
    LONG_TEST_MS,
  );

  it('aucun titre de consigne ne nomme une espèce : le titre ne souffle pas la réponse (#1299)', () => {
    const names = (Object.keys(SPECIES) as SpeciesId[]).flatMap((id) => [
      id,
      SPECIES[id].name.toLowerCase(),
    ]);
    for (const step of LONELY_SCHOOL_SCENARIO.steps) {
      const title = step.title.toLowerCase();
      for (const name of names) {
        expect(title.includes(name), `${step.id} : « ${step.title} » contient « ${name} »`).toBe(
          false,
        );
      }
    }
  });
});

describe('groupes d’espèces : faits et condition (#1302)', () => {
  it('espèce de groupe : fiche à deux individus au moins ; néon oui, ancistrus non', () => {
    expect(isGroupSpecies('neon')).toBe(true);
    expect(isGroupSpecies('ancistrus')).toBe(false);
    expect(GROUP_SPECIES).toContain('neon');
    expect(GROUP_SPECIES).not.toContain('ancistrus');
    for (const species of GROUP_SPECIES) {
      expect(speciesSheet(species).minGroup.value, species).toBeGreaterThanOrEqual(2);
    }
    expect(SCHOOL_COUNT_BOUNDS).toEqual([1, GROUP_SPECIES.length]);
  });

  it('compte les bancs complets et trop petits ; aucun animal : zéro partout', () => {
    expect(schoolFacts([])).toEqual({ schoolsComplete: 0, schoolsShort: 0 });
    const neons = (n: number) => Array.from({ length: n }, () => ({ species: 'neon' as const }));
    expect(schoolFacts(neons(LONELY_SCHOOL_MIN_GROUP - 1))).toEqual({
      schoolsComplete: 0,
      schoolsShort: 1,
    });
    expect(schoolFacts(neons(LONELY_SCHOOL_MIN_GROUP))).toEqual({
      schoolsComplete: 1,
      schoolsShort: 0,
    });
    const mixed = [...neons(LONELY_SCHOOL_MIN_GROUP), { species: 'corydora' as const }];
    expect(schoolFacts(mixed)).toEqual({ schoolsComplete: 1, schoolsShort: 1 });
    // Une espèce qui peut vivre seule n'est jamais un banc trop petit.
    expect(schoolFacts([{ species: 'ancistrus' }])).toEqual({
      schoolsComplete: 0,
      schoolsShort: 0,
    });
  });

  it('condition : seuil atteint sans banc trop petit ; relevé non fini refusé', () => {
    expect(schoolComplete(1, { schoolsComplete: 1, schoolsShort: 0 })).toBe(true);
    expect(schoolComplete(2, { schoolsComplete: 3, schoolsShort: 0 })).toBe(true);
    expect(schoolComplete(1, { schoolsComplete: 0, schoolsShort: 0 })).toBe(false);
    expect(schoolComplete(2, { schoolsComplete: 1, schoolsShort: 0 })).toBe(false);
    expect(schoolComplete(1, { schoolsComplete: 4, schoolsShort: 1 })).toBe(false);
    expect(schoolComplete(1, { schoolsComplete: Number.NaN, schoolsShort: 0 })).toBe(false);
    expect(schoolComplete(1, { schoolsComplete: Infinity, schoolsShort: 0 })).toBe(false);
    expect(schoolComplete(1, { schoolsComplete: 1, schoolsShort: Number.NaN })).toBe(false);
  });

  it('nombre d’espèces entier dans [1, nombre d’espèces de groupe], sinon inatteignable', () => {
    const at = (count: number) => careUnreachable({ kind: 'school-complete', count });
    const max = GROUP_SPECIES.length;
    expect(at(1)).toBeNull();
    expect(at(max)).toBeNull();
    for (const count of [0, -1, 1.5, max + 1, Number.NaN, Infinity]) {
      expect(at(count), String(count)).not.toBeNull();
    }
  });
});
