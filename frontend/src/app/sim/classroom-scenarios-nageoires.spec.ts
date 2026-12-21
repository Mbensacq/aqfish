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
  FIN_ROT_AFTER_ONE_CHANGE,
  FIN_ROT_CHANGE_PERCENT,
  FIN_ROT_POPULATION,
  FIN_ROT_SCENARIO,
  FIN_ROT_START_NITRITE,
  FIN_ROT_START_SICK,
  FIN_ROT_TARGET_NITRITE,
} from './classroom-scenario-fin-rot';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import {
  FIN_ROT_ADVANCED_AT,
  FIN_ROT_MAX,
  FIN_ROT_NITRITE,
  FIN_ROT_VISIBLE_AT,
  finRotCauses,
  type FinRotSubject,
} from './fin-rot';
import { isFilterCycling } from './filter-maturation';
import { initialMaintenance, maintenanceDone, type MaintenanceTask } from './maintenance';
import { countFinRotVisible, rotFinsAtStartInPlace } from './scenario-fin-rot';
import { invalidStart } from './scenario-start-check';
import { validateScenario } from './scenario-validation';
import { WATER_CHANGE_SHARE } from './water';
import { COMPOUND_THRESHOLDS } from './water-quality';
import { changeWorldWaterInPlace, cloneWorld, treatWorldInPlace } from './world';
import { stepDiseasesInPlace } from './world-step-life';
import type { MutableWorld, World } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins par seconde (`SIM_DT` = 1/60 s) : le compteur `tick` avance comme en jeu. */
const TICKS_PER_SECOND = 60;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (20 minutes) à la vitesse ×4 que
 * donnent les consignes, soit quatre jours de jeu.
 */
const ALLOWED = FIN_ROT_SCENARIO.durationMinutes * 60 * 4;

/**
 * `world` avancé de `seconds` secondes simulées **à gros pas**, en place : l'écosystème puis les
 * maladies (`stepDiseasesInPlace`, que l'avance à gros pas ne fait pas), avec le compteur de pas
 * fins avancé comme en jeu. Nourri au début de chaque jour de jeu.
 */
function advanceBig(world: MutableWorld, seconds: number): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    if (world.time % DEFAULT_DAY_LENGTH_SECONDS < BIG_STEP) {
      feedAnimalsInPlace(world);
    }
    advanceEcosystemInPlace(world, BIG_STEP);
    world.tick += BIG_STEP * TICKS_PER_SECOND;
    stepDiseasesInPlace(world, BIG_STEP);
  }
}

/** Tâche `task` notée au journal d'entretien de `world`, maintenant. */
function note(world: MutableWorld, task: MaintenanceTask): void {
  world.maintenance = maintenanceDone(world.maintenance ?? initialMaintenance(0), task, world.time);
}

/** Changement d'eau fait et noté, comme le bouton « Changer l'eau ». */
function changeWater(world: MutableWorld): void {
  changeWorldWaterInPlace(world);
  note(world, 'waterChange');
}

/** Relevé du scénario après `seconds` secondes simulées, relevé à chaque gros pas. */
function run(world: MutableWorld, progress: ScenarioProgress, seconds: number): ScenarioProgress {
  let current = progress;
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    advanceBig(world, BIG_STEP);
    current = advanceScenario(FIN_ROT_SCENARIO, current, scenarioFacts(world));
  }
  return current;
}

/** Copie du bac de départ, avec son avancement commencé. */
function fresh(): { world: MutableWorld; progress: ScenarioProgress } {
  const world = cloneWorld(scenarioStartWorld(FIN_ROT_SCENARIO));
  return { world, progress: startScenario(FIN_ROT_SCENARIO, scenarioFacts(world)) };
}

describe('scénario « La nageoire qui s’effiloche » (#1225)', () => {
  const start: World = scenarioStartWorld(FIN_ROT_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(FIN_ROT_SCENARIO, facts);

  it('valide, proposé vingt-neuvième en partant de la fin, intermédiaire, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(FIN_ROT_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('nageoires-effilochees')).toBe(FIN_ROT_SCENARIO);
    // Proposé juste avant « Le velours n’est pas des points blancs » (#1226), ajouté après lui.
    expect(CLASSROOM_SCENARIOS.at(-29)).toBe(FIN_ROT_SCENARIO);
    expect(FIN_ROT_SCENARIO.level).toBe('intermediaire');
    expect(FIN_ROT_SCENARIO.durationMinutes).toBe(20);
    expect(FIN_ROT_SCENARIO.steps.map((step) => step.id)).toEqual([
      'observe',
      'change',
      'nitrite',
      'heal',
    ]);
    for (const step of FIN_ROT_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    expect(FIN_ROT_SCENARIO.steps[3].condition).toEqual({
      kind: 'fin-rot-visible-at-most',
      count: 0,
    });
  });

  it('bac de départ : tropical au filtre neuf, huit néons dont trois aux nageoires effilochées', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(true);
    expect(start.entities).toHaveLength(FIN_ROT_POPULATION[0].count);
    expect(start.entities.every((animal) => animal.species === 'neon')).toBe(true);
    expect(facts.finRotVisible).toBe(FIN_ROT_START_SICK);
    const sick = start.entities.filter((animal) => animal.finRot !== undefined);
    expect(sick.map((animal) => animal.finRot)).toEqual([
      FIN_ROT_VISIBLE_AT,
      FIN_ROT_VISIBLE_AT,
      FIN_ROT_VISIBLE_AT,
    ]);
    expect(start.water.nitrite).toBe(FIN_ROT_START_NITRITE);
    expect(finRotCauses(start.water)).toBeGreaterThan(0);
  });

  it('seuils : départ au-dessus de « mauvaise », un changement ne suffit pas, deux oui', () => {
    expect(FIN_ROT_NITRITE).toBe(COMPOUND_THRESHOLDS.nitrite.bad);
    expect(FIN_ROT_START_NITRITE).toBeGreaterThan(FIN_ROT_NITRITE);
    expect(FIN_ROT_AFTER_ONE_CHANGE).toBeCloseTo(0.7, 12);
    expect(FIN_ROT_AFTER_ONE_CHANGE).toBeGreaterThan(FIN_ROT_NITRITE);
    expect(FIN_ROT_TARGET_NITRITE).toBeLessThan(FIN_ROT_NITRITE);
    expect(FIN_ROT_TARGET_NITRITE).toBeGreaterThan(COMPOUND_THRESHOLDS.nitrite.watch);
    expect(FIN_ROT_START_NITRITE * (1 - WATER_CHANGE_SHARE) ** 2).toBeLessThan(
      FIN_ROT_TARGET_NITRITE,
    );
    expect(FIN_ROT_CHANGE_PERCENT).toBe(30);
  });

  it('les valeurs des consignes sont celles des constantes', () => {
    const [observe, change, nitrite] = FIN_ROT_SCENARIO.steps;
    expect(observe.why).toContain('à 1 mg/L');
    expect(observe.why).toContain('(0,625 mg/L)');
    expect(change.why).toContain('30 % des nitrites');
    expect(nitrite.title).toBe('Faire passer les nitrites sous 0,5 mg/L');
    expect(nitrite.why).toContain('il en reste 0,7 mg/L');
    expect(nitrite.condition).toEqual({
      kind: 'compound-at-most',
      compound: 'nitrite',
      mgPerLiter: FIN_ROT_TARGET_NITRITE,
    });
  });

  it('du début à la réussite : test, deux changements d’eau, nageoires guéries à temps', () => {
    const { world, progress: begun } = fresh();
    note(world, 'waterTest');
    let current = run(world, begun, 60);
    expect(current.done).toBe(1);
    changeWater(world);
    current = run(world, current, 60);
    expect(current.done).toBe(2);
    expect(world.water.nitrite).toBeGreaterThan(FIN_ROT_NITRITE);
    changeWater(world);
    current = run(world, current, BIG_STEP);
    expect(current.done).toBe(3);
    expect(finRotCauses(world.water)).toBe(0);
    expect(scenarioFacts(world).finRotVisible).toBeGreaterThan(0);
    let elapsed = 0;
    while (current.done < FIN_ROT_SCENARIO.steps.length && elapsed < ALLOWED) {
      current = run(world, current, 60);
      elapsed += 60;
    }
    expect(current.done).toBe(FIN_ROT_SCENARIO.steps.length);
    // Guéries en moins d'une demi-journée de jeu : à peu près le temps qu'a duré la maladie.
    expect(elapsed).toBeLessThanOrEqual(DEFAULT_DAY_LENGTH_SECONDS / 2);
    expect(world.entities.every((animal) => (animal.finRot ?? 0) < FIN_ROT_VISIBLE_AT)).toBe(true);
  });

  it('le mauvais geste, le médicament, ne termine pas : nageoires effilochées toute la séance', () => {
    const { world, progress: begun } = fresh();
    note(world, 'waterTest');
    // Le médicament ne vise que parasites et champignons : refusé pour la bonne raison (#1234),
    // la cause est l'eau ; l'eau ne change pas.
    const refused = treatWorldInPlace(world, 'medicament', 1);
    expect(refused).toMatchObject({ ok: false, reason: 'cause-eau' });
    expect(refused.message).toContain('ne soigne pas les nageoires effilochées');
    expect(refused.message).not.toContain('Aucun animal malade');
    expect(world.water.medication).toBeUndefined();
    let current = begun;
    for (let elapsed = 0; elapsed < ALLOWED; elapsed += 600) {
      current = run(world, current, 600);
      expect(world.water.nitrite, `t = ${world.time}`).toBeGreaterThan(FIN_ROT_NITRITE);
      expect(scenarioFacts(world).finRotVisible).toBeGreaterThanOrEqual(FIN_ROT_START_SICK);
    }
    expect(current.done).toBe(1);
  });

  it('un seul changement d’eau ne suffit pas : la consigne des nitrites reste à faire', () => {
    const { world, progress: begun } = fresh();
    note(world, 'waterTest');
    changeWater(world);
    const current = run(world, begun, ALLOWED);
    expect(current.done).toBe(2);
    expect(world.water.nitrite).toBeGreaterThan(FIN_ROT_TARGET_NITRITE);
  });
});

describe('condition « fin-rot-visible-at-most » (#1225)', () => {
  const facts = scenarioFacts(scenarioStartWorld(FIN_ROT_SCENARIO));
  const progress = startScenario(FIN_ROT_SCENARIO, facts);

  function met(count: number, visible: number): boolean {
    const seen: ScenarioFacts = { ...facts, finRotVisible: visible };
    return conditionMet({ kind: 'fin-rot-visible-at-most', count }, progress, seen);
  }

  it('vraie au plus `count` animaux aux nageoires effilochées, fausse au-delà', () => {
    expect(met(0, 0)).toBe(true);
    expect(met(0, 1)).toBe(false);
    expect(met(2, 2)).toBe(true);
    expect(met(2, 3)).toBe(false);
    expect(met(MAX_TOTAL_FISH - 1, MAX_TOTAL_FISH - 1)).toBe(true);
    expect(met(MAX_TOTAL_FISH - 1, MAX_TOTAL_FISH)).toBe(false);
  });

  it('bornes : entier dans [0, MAX_TOTAL_FISH − 1], valeurs non finies refusées', () => {
    const condition = (count: number): ScenarioCondition => ({
      kind: 'fin-rot-visible-at-most',
      count,
    });
    expect(unreachable(condition(0))).toBeNull();
    expect(unreachable(condition(MAX_TOTAL_FISH - 1))).toBeNull();
    for (const count of [-1, 0.5, MAX_TOTAL_FISH, Number.NaN, Infinity, -Infinity]) {
      expect(unreachable(condition(count)), String(count)).toContain('nageoires effilochées');
    }
  });

  it('countFinRotVisible : stades effiloché et avancé seulement, valeurs invalides ignorées', () => {
    const animals: Pick<FinRotSubject, 'finRot'>[] = [
      {},
      { finRot: 0 },
      { finRot: FIN_ROT_VISIBLE_AT - 1 },
      { finRot: FIN_ROT_VISIBLE_AT },
      { finRot: FIN_ROT_ADVANCED_AT },
      { finRot: FIN_ROT_MAX },
      { finRot: FIN_ROT_MAX + 1 },
      { finRot: -1 },
      { finRot: Number.NaN },
      { finRot: Infinity },
    ];
    expect(countFinRotVisible(animals)).toBe(3);
    expect(countFinRotVisible([])).toBe(0);
  });

  it('rotFinsAtStartInPlace : les premiers qui peuvent l’attraper, sans dépasser le compte', () => {
    const subjects = (): FinRotSubject[] => [
      { id: 1, species: 'triton' },
      { id: 2, species: 'neon' },
      { id: 3, species: 'neon' },
      { id: 4, species: 'neon' },
    ];
    const two = subjects();
    rotFinsAtStartInPlace(two, 'tropical', 2);
    expect(two.map((animal) => animal.finRot)).toEqual([
      undefined,
      FIN_ROT_VISIBLE_AT,
      FIN_ROT_VISIBLE_AT,
      undefined,
    ]);
    const all = subjects();
    rotFinsAtStartInPlace(all, 'tropical', 10);
    expect(countFinRotVisible(all)).toBe(3);
    expect(all[0].finRot).toBeUndefined();
    for (const count of [0, -2, Number.NaN, Infinity]) {
      const none = subjects();
      rotFinsAtStartInPlace(none, 'tropical', count);
      expect(countFinRotVisible(none), String(count)).toBe(0);
    }
    const reef = subjects();
    rotFinsAtStartInPlace(reef, 'recif', 4);
    expect(countFinRotVisible(reef)).toBe(0);
  });

  it('bac de départ : malades bornés à [0, MAX_TOTAL_FISH], entiers', () => {
    const base = FIN_ROT_SCENARIO.start;
    expect(invalidStart(base)).toBeNull();
    expect(invalidStart({ ...base, finRotVisible: 0 })).toBeNull();
    expect(invalidStart({ ...base, finRotVisible: MAX_TOTAL_FISH })).toBeNull();
    for (const count of [-1, 1.5, MAX_TOTAL_FISH + 1, Number.NaN, Infinity]) {
      expect(invalidStart({ ...base, finRotVisible: count }), String(count)).toContain(
        'nageoires effilochées au départ',
      );
    }
    // Les porteurs des points blancs restent contrôlés avant (#1133).
    expect(invalidStart({ ...base, ichInfected: -1, finRotVisible: -1 })).toContain(
      'porteurs des points blancs',
    );
  });
});
