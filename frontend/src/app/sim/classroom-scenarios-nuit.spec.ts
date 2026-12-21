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
  NIGHT_PACE_PERCENT,
  NIGHT_REST_HEALTH,
  NIGHT_REST_HEALTH_PERCENT,
  NIGHT_REST_POPULATION,
  NIGHT_REST_SCENARIO,
  NIGHT_REST_START_HOUR,
} from './classroom-scenario-night-rest';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { createDayClock, hourAt, type DayClock } from './daylight';
import { DIURNAL } from './day-rhythm';
import { SICK_HEALTH } from './health-summary';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { careUnreachable, isCareCondition } from './scenario-care-conditions';
import { nightRestFacts, nightRestObserved } from './scenario-night-rest';
import { validateScenario } from './scenario-validation';
import { TREATMENT_KINDS } from './treatment';
import { environmentWater } from './environment';
import { advanceInPlace, feedInPlace } from './world';
import type { MutableWorld } from './world-types';
import { treatWorldInPlace } from './world-water-care';

/** Pas fins (`SIM_DT`) d'une seconde de jeu. */
const SECOND_STEPS = 60;

/** Délai des tests qui simulent plusieurs minutes de jeu (lents sous couverture, en CI). */
const LONG_TIMEOUT_MS = 60_000;

/** Partie simulée, avec l'horloge de l'hôte. */
interface Run {
  readonly world: MutableWorld;
  readonly clock: DayClock;
  progress: ScenarioProgress;
}

/** Horloge du scénario : en marche, à l'heure de départ (`scenarioSettings` de la session). */
const START_CLOCK = createDayClock(NIGHT_REST_START_HOUR);

function factsOf(run: Pick<Run, 'world' | 'clock'>): ScenarioFacts {
  return scenarioFacts(run.world, undefined, hourAt(run.clock, run.world.time));
}

function startRun(clock: DayClock = START_CLOCK): Run {
  const world = scenarioStartWorld(NIGHT_REST_SCENARIO);
  const run = { world, clock };
  return { ...run, progress: startScenario(NIGHT_REST_SCENARIO, factsOf(run)) };
}

function follow(run: Run): number {
  run.progress = advanceScenario(NIGHT_REST_SCENARIO, run.progress, factsOf(run));
  return run.progress.done;
}

/** « Fait » sur « Test de l'eau » du panneau Entretien. */
function testWater(run: Run): void {
  const { world } = run;
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'waterTest',
    world.time,
  );
}

/** Un clic sur « Nourrir », au milieu du bac. */
function feedOnce(world: MutableWorld): void {
  const water = environmentWater(world);
  feedInPlace(world, (water.minX + water.maxX) / 2, (water.minZ + water.maxZ) / 2);
}

/** Fait avancer `run` de `seconds` secondes de jeu à pas fins, horloge comprise. */
function runSeconds(run: Run, seconds: number): void {
  for (let s = 0; s < seconds; s++) {
    advanceInPlace(run.world, SECOND_STEPS, run.clock);
    follow(run);
  }
}

/** Hauteur moyenne des animaux de l'espèce `species`. */
function meanHeight(world: MutableWorld, species: string): number {
  const animals = world.entities.filter((animal) => animal.species === species);
  return animals.reduce((sum, animal) => sum + animal.y, 0) / animals.length;
}

/** Instantané neutre pour les tests de la condition seule. */
function factsWith(nightRest: number, diurnalHealth: number): ScenarioFacts {
  return { ...scenarioFacts(scenarioStartWorld(NIGHT_REST_SCENARIO)), nightRest, diurnalHealth };
}

describe('scénario « La nuit, le bac dort » (#1276)', () => {
  it('valide, proposé douzième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(NIGHT_REST_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('nuit-repos')).toBe(NIGHT_REST_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-12)).toBe(NIGHT_REST_SCENARIO);
    expect(NIGHT_REST_SCENARIO.level).toBe('decouverte');
    expect(NIGHT_REST_SCENARIO.durationMinutes).toBe(15);
    expect(NIGHT_REST_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'feed',
      'dusk',
      'night',
    ]);
    const run = startRun();
    expect(run.progress.done).toBe(0);
    for (const step of NIGHT_REST_SCENARIO.steps) {
      expect(conditionMet(step.condition, run.progress, factsOf(run)), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, huit néons et trois corydoras, 17 h, en bonne santé', () => {
    const run = startRun();
    const { world } = run;
    expect(world.environment).toBe('tropical');
    expect(NIGHT_REST_SCENARIO.start.newFilter).toBe(false);
    expect(world.entities).toHaveLength(11);
    for (const { species, count } of NIGHT_REST_POPULATION) {
      expect(
        world.entities.filter((animal) => animal.species === species),
        species,
      ).toHaveLength(count);
    }
    expect(DIURNAL.neon).toBe(true);
    expect(DIURNAL.corydora).toBe(false);
    expect(hourAt(run.clock, world.time)).toBe(NIGHT_REST_START_HOUR);
    const facts = factsOf(run);
    expect(facts.nightRest).toBeGreaterThan(0);
    expect(facts.nightRest).toBeLessThan(0.5);
    expect(facts.diurnalHealth).toBeGreaterThanOrEqual(NIGHT_REST_HEALTH);
    expect(NIGHT_REST_HEALTH).toBe(SICK_HEALTH);
    expect(NIGHT_REST_HEALTH_PERCENT).toBe(80);
    expect(NIGHT_PACE_PERCENT).toBe(50);
  });

  it(
    'dans l’ordre : mesure, un clic, soir, pleine nuit ; la santé des néons ne baisse pas',
    () => {
      const run = startRun();
      testWater(run);
      expect(follow(run)).toBe(1);
      feedOnce(run.world);
      expect(follow(run)).toBe(2);
      runSeconds(run, 30);
      expect(run.progress.done).toBe(2);
      runSeconds(run, 45);
      expect(run.progress.done).toBe(3);
      runSeconds(run, 90);
      expect(run.progress.done).toBe(NIGHT_REST_SCENARIO.steps.length);
      expect(hourAt(run.clock, run.world.time)).toBeGreaterThanOrEqual(20);
      expect(factsOf(run).diurnalHealth).toBeGreaterThanOrEqual(NIGHT_REST_HEALTH);
    },
    LONG_TIMEOUT_MS,
  );

  it(
    'la nuit, les néons se tiennent plus bas que de jour ; les corydoras ne se reposent pas',
    () => {
      const day = startRun(createDayClock(12, undefined, true));
      const night = startRun(createDayClock(0, undefined, true));
      runSeconds(day, 60);
      runSeconds(night, 60);
      expect(meanHeight(night.world, 'neon')).toBeLessThan(meanHeight(day.world, 'neon'));
      expect(nightRestFacts([{ species: 'corydora', health: 1 }], 0).nightRest).toBe(0);
    },
    LONG_TIMEOUT_MS,
  );

  it(
    'le mauvais geste : figer l’heure en plein jour, pas de fin',
    () => {
      const run = startRun(createDayClock(12, undefined, true));
      testWater(run);
      feedOnce(run.world);
      expect(follow(run)).toBe(2);
      runSeconds(run, 180);
      expect(run.progress.done).toBe(2);
    },
    LONG_TIMEOUT_MS,
  );

  it('le mauvais geste : traiter un bac sans malade est refusé et ne termine rien', () => {
    const run = startRun();
    testWater(run);
    feedOnce(run.world);
    expect(follow(run)).toBe(2);
    const water = structuredClone(run.world.water);
    for (const kind of TREATMENT_KINDS) {
      const outcome = treatWorldInPlace(run.world, kind, 1);
      expect(outcome.ok, kind).toBe(false);
      expect(follow(run), kind).toBe(2);
    }
    expect(run.world.water).toEqual(water);
  });

  it('sans heure (validation, tests), c’est le plein jour : les consignes de nuit sont fausses', () => {
    const world = scenarioStartWorld(NIGHT_REST_SCENARIO);
    expect(scenarioFacts(world).nightRest).toBe(0);
    expect(scenarioFacts(world, undefined, Number.NaN).nightRest).toBe(0);
    expect(scenarioFacts(world, undefined, 0).nightRest).toBe(1);
  });
});

describe('condition « night-rest-observed » (#1276)', () => {
  const at = (rest: number, health: number, facts: ScenarioFacts) =>
    conditionMet({ kind: 'night-rest-observed', rest, health }, startRun().progress, facts);

  it('relevé : repos commun des poissons diurnes, plus basse de leurs santés', () => {
    expect(nightRestFacts([], 0)).toEqual({ nightRest: 0, diurnalHealth: 0 });
    expect(nightRestFacts([{ species: 'corydora', health: 1 }], 0)).toEqual({
      nightRest: 0,
      diurnalHealth: 0,
    });
    expect(
      nightRestFacts(
        [
          { species: 'neon', health: 0.9 },
          { species: 'corydora', health: 0.1 },
          { species: 'guppy', health: 0.85 },
        ],
        0,
      ),
    ).toEqual({ nightRest: 1, diurnalHealth: 0.85 });
    expect(nightRestFacts([{ species: 'neon', health: 1 }], 12).nightRest).toBe(0);
    expect(nightRestFacts([{ species: 'neon', health: 1 }], null).nightRest).toBe(0);
    expect(nightRestFacts([{ species: 'neon', health: 1 }], Number.POSITIVE_INFINITY)).toEqual({
      nightRest: 0,
      diurnalHealth: 1,
    });
  });

  it('au moins `rest` et `health` : bornes incluses, fausse en dessous', () => {
    expect(at(0.5, 0.8, factsWith(0.5, 0.8))).toBe(true);
    expect(at(0.5, 0.8, factsWith(0.49, 0.8))).toBe(false);
    expect(at(0.5, 0.8, factsWith(0.5, 0.79))).toBe(false);
    expect(at(1, 0, factsWith(1, 0))).toBe(true);
    expect(at(1, 1, factsWith(1, 1))).toBe(true);
    expect(at(1, 1, factsWith(0.999, 1))).toBe(false);
  });

  it('un relevé non fini ne la rend jamais vraie', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(at(0.5, 0, factsWith(bad, 1)), `repos ${bad}`).toBe(false);
      expect(at(0.5, 0, factsWith(1, bad)), `santé ${bad}`).toBe(false);
      expect(
        nightRestObserved({ rest: 0.5, health: 0 }, { nightRest: bad, diurnalHealth: 1 }),
      ).toBe(false);
    }
  });

  it('repos dans ]0, 1], santé dans [0, 1] ; hors bornes ou non fini : inatteignable', () => {
    const ok: readonly [number, number][] = [
      [0.01, 0],
      [0.5, 0.8],
      [1, 1],
    ];
    for (const [rest, health] of ok) {
      const condition: ScenarioCondition = { kind: 'night-rest-observed', rest, health };
      expect(isCareCondition(condition)).toBe(true);
      expect(unreachable(condition), `${rest} ${health}`).toBeNull();
    }
    const bad: readonly [number, number][] = [
      [0, 0.5],
      [-0.1, 0.5],
      [1.01, 0.5],
      [Number.NaN, 0.5],
      [Number.POSITIVE_INFINITY, 0.5],
      [0.5, -0.01],
      [0.5, 1.01],
      [0.5, Number.NaN],
      [0.5, Number.NEGATIVE_INFINITY],
    ];
    for (const [rest, health] of bad) {
      const condition = { kind: 'night-rest-observed', rest, health } as const;
      expect(careUnreachable(condition), `${rest} ${health}`).not.toBeNull();
      expect(unreachable(condition), `${rest} ${health}`).not.toBeNull();
    }
  });
});
