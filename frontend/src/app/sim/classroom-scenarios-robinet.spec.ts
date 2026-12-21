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
  TAP_WATER_HARMFUL,
  TAP_WATER_POPULATION,
  TAP_WATER_SCENARIO,
  TAP_WATER_START_CHLORINE,
} from './classroom-scenario-tap-water';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { advanceEcosystemInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { initialMaintenance, maintenanceDone, type MaintenanceTask } from './maintenance';
import {
  applyStartTapWaterInPlace,
  chlorineAtMost,
  chlorineThresholdOutOf,
} from './scenario-tap-water';
import { validateScenario } from './scenario-validation';
import { WATER_CHANGE_SHARE, type MutableWaterState } from './water';
import { CHLORINE_HARMFUL, CHLORINE_TRACE, MAX_CHLORINE, TAP_CHLORINE } from './water-conditioner';
import { waterQuality } from './water-quality';
import {
  changeWorldWaterInPlace,
  cloneWorld,
  doseWorldConditionerInPlace,
  setWorldUntreatedTapInPlace,
} from './world';
import type { MutableWorld, World } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Copie du bac de départ, avec son avancement commencé. */
function begin(): { world: MutableWorld; progress: ScenarioProgress } {
  const world = cloneWorld(scenarioStartWorld(TAP_WATER_SCENARIO));
  return { world, progress: startScenario(TAP_WATER_SCENARIO, scenarioFacts(world)) };
}

/** Tâche `task` notée au journal d'entretien de `world`, maintenant, comme le fait l'interface. */
function note(world: MutableWorld, task: MaintenanceTask): void {
  world.maintenance = maintenanceDone(world.maintenance ?? initialMaintenance(0), task, world.time);
}

/** Changement d'eau du bouton « Changer l'eau » : l'eau change, puis la tâche est notée. */
function changeWater(world: MutableWorld): void {
  changeWorldWaterInPlace(world);
  note(world, 'waterChange');
}

/** `world` avancé de `seconds` secondes à gros pas, puis l'avancement relu. */
function run(world: MutableWorld, progress: ScenarioProgress, seconds: number): ScenarioProgress {
  let current = progress;
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    advanceEcosystemInPlace(world, BIG_STEP);
    current = advanceScenario(TAP_WATER_SCENARIO, current, scenarioFacts(world));
  }
  return current;
}

/** Avancement relu sur l'instantané de `world`, sans faire passer le temps. */
function look(world: World, progress: ScenarioProgress): ScenarioProgress {
  return advanceScenario(TAP_WATER_SCENARIO, progress, scenarioFacts(world));
}

describe('scénario « L’eau du robinet » (#1242)', () => {
  const start: World = scenarioStartWorld(TAP_WATER_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(TAP_WATER_SCENARIO, facts);

  it('valide, proposé vingt-quatrième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(TAP_WATER_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('eau-du-robinet')).toBe(TAP_WATER_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-24)).toBe(TAP_WATER_SCENARIO);
    expect(TAP_WATER_SCENARIO.level).toBe('decouverte');
    expect(TAP_WATER_SCENARIO.durationMinutes).toBe(15);
    expect(TAP_WATER_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'dose',
      'change',
      'check',
    ]);
    for (const step of TAP_WATER_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    expect(TAP_WATER_SCENARIO.steps.map((step) => step.condition)).toEqual([
      { kind: 'maintenance-done', task: 'waterTest' },
      { kind: 'chlorine-at-most', mgPerLiter: 0 },
      { kind: 'maintenance-done', task: 'waterChange' },
      { kind: 'chlorine-at-most', mgPerLiter: 0 },
    ]);
  });

  it('bac de départ : tropical mûr, huit néons, chlore d’un changement d’eau non traitée', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.entities).toHaveLength(TAP_WATER_POPULATION[0].count);
    expect(start.entities.every((animal) => animal.species === 'neon')).toBe(true);
    expect(TAP_WATER_START_CHLORINE).toBeCloseTo(WATER_CHANGE_SHARE * TAP_CHLORINE, 12);
    expect(start.water.chlorine).toBe(TAP_WATER_START_CHLORINE);
    expect(facts.chlorine).toBe(TAP_WATER_START_CHLORINE);
    expect(start.water.untreatedTap).toBe(true);
    // Plusieurs fois le seuil de nocivité : l'eau est « mauvaise » à cause du seul chlore.
    expect(TAP_WATER_START_CHLORINE).toBeGreaterThan(5 * CHLORINE_HARMFUL);
    expect(waterQuality(start.water, start.environment)).toBe('mauvaise');
    expect(waterQuality({ ...start.water, chlorine: undefined }, start.environment)).toBe('bonne');
  });

  it('les valeurs affichées sont celles des constantes, sans chiffre dans les indices', () => {
    expect(TAP_WATER_HARMFUL).toBe(CHLORINE_HARMFUL);
    expect(TAP_WATER_SCENARIO.steps[0].why).toContain('0,02 mg/L');
    for (const step of TAP_WATER_SCENARIO.steps) {
      expect(step.hint, step.id).not.toMatch(/\d/);
    }
  });

  it('le bon geste : test, conditionneur, robinet traité, changement d’eau : terminé', () => {
    const { world, progress: begun } = begin();
    note(world, 'waterTest');
    let current = look(world, begun);
    expect(current.done).toBe(1);
    expect(doseWorldConditionerInPlace(world, 'thiosulfate').ok).toBe(true);
    current = look(world, current);
    expect(current.done).toBe(2);
    setWorldUntreatedTapInPlace(world, false);
    changeWater(world);
    current = look(world, current);
    expect(world.water.chlorine).toBeUndefined();
    expect(current.done).toBe(TAP_WATER_SCENARIO.steps.length);
    // Le bac reste sain ensuite : aucune consigne ne se défait.
    current = run(world, current, 600);
    expect(current.done).toBe(TAP_WATER_SCENARIO.steps.length);
  });

  it('le conditionneur liant convient aussi, et doser de nouveau après un changement non traité', () => {
    const { world, progress: begun } = begin();
    note(world, 'waterTest');
    expect(doseWorldConditionerInPlace(world, 'liant').ok).toBe(true);
    let current = look(world, look(world, begun));
    expect(current.done).toBe(2);
    // Eau du robinet laissée non traitée : le changement ramène du chlore…
    changeWater(world);
    current = look(world, current);
    expect(current.done).toBe(3);
    expect(world.water.chlorine).toBeCloseTo(WATER_CHANGE_SHARE * TAP_CHLORINE, 12);
    // … qu'un nouveau conditionneur retire : la vérification se coche alors.
    expect(doseWorldConditionerInPlace(world, 'thiosulfate').ok).toBe(true);
    current = look(world, current);
    expect(current.done).toBe(TAP_WATER_SCENARIO.steps.length);
  });

  it('mauvais geste : changer l’eau au lieu du conditionneur ne termine rien', () => {
    const { world, progress: begun } = begin();
    note(world, 'waterTest');
    let current = look(world, begun);
    for (let change = 0; change < 5; change += 1) {
      changeWater(world);
      current = run(world, current, 60);
    }
    // L'eau non traitée rapproche le chlore de celui du robinet, jamais de 0.
    expect(world.water.chlorine).toBeGreaterThan(TAP_WATER_START_CHLORINE);
    expect(current.done).toBe(1);
  });

  it('mauvais geste : changer l’eau non traitée après le conditionneur laisse le dernier pas', () => {
    const { world, progress: begun } = begin();
    note(world, 'waterTest');
    doseWorldConditionerInPlace(world, 'thiosulfate');
    let current = look(world, look(world, begun));
    changeWater(world);
    current = run(world, current, 15 * 60);
    expect(world.water.chlorine).toBeGreaterThanOrEqual(CHLORINE_HARMFUL);
    expect(current.done).toBe(3);
  });

  it('sans geste, le temps seul ne retire pas le chlore', () => {
    const { world, progress: begun } = begin();
    const current = run(world, begun, TAP_WATER_SCENARIO.durationMinutes * 60 * 4);
    expect(world.water.chlorine).toBe(TAP_WATER_START_CHLORINE);
    expect(current.done).toBe(0);
  });
});

describe('condition « chlorine-at-most » (#1242)', () => {
  const facts = scenarioFacts(scenarioStartWorld(TAP_WATER_SCENARIO));
  const progress = startScenario(TAP_WATER_SCENARIO, facts);

  /** Faits du bac de départ avec le chlore `chlorine`. */
  const withChlorine = (chlorine: number): ScenarioFacts => ({ ...facts, chlorine });

  /** Condition « au plus `mgPerLiter` ». */
  const atMost = (mgPerLiter: number): ScenarioCondition => ({
    kind: 'chlorine-at-most',
    mgPerLiter,
  });

  it('bornes incluses : vraie au seuil, fausse juste au-dessus', () => {
    expect(conditionMet(atMost(0), progress, withChlorine(0))).toBe(true);
    expect(conditionMet(atMost(0), progress, withChlorine(CHLORINE_TRACE))).toBe(false);
    expect(conditionMet(atMost(0.1), progress, withChlorine(0.1))).toBe(true);
    expect(conditionMet(atMost(0.1), progress, withChlorine(0.1000001))).toBe(false);
    expect(conditionMet(atMost(1.99), progress, withChlorine(MAX_CHLORINE))).toBe(false);
  });

  it('valeurs non finies : jamais remplie', () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(conditionMet(atMost(0.1), progress, withChlorine(value)), String(value)).toBe(false);
      expect(chlorineAtMost(0, value), String(value)).toBe(false);
    }
  });

  it('seuil atteignable dans [0, MAX_CHLORINE[ seulement', () => {
    for (const value of [0, CHLORINE_HARMFUL, MAX_CHLORINE - 0.01]) {
      expect(unreachable(atMost(value)), String(value)).toBeNull();
    }
    for (const value of [-0.001, MAX_CHLORINE, MAX_CHLORINE + 1, Number.NaN, Infinity]) {
      expect(unreachable(atMost(value)), String(value)).toContain('chlore dans [0, 2[ mg/L');
      expect(chlorineThresholdOutOf(value), String(value)).not.toBeNull();
    }
  });
});

describe('bac de départ : chlore et eau non traitée (#1242)', () => {
  /** Eau vide de chlore et de réglage. */
  const fresh = (): MutableWaterState => ({}) as MutableWaterState;

  it('pose le chlore et le réglage demandés', () => {
    const water = fresh();
    applyStartTapWaterInPlace(water, 0.15, true);
    expect(water.chlorine).toBe(0.15);
    expect(water.untreatedTap).toBe(true);
  });

  it('rien demandé, faux ou sous la trace : champs absents, comme le modèle', () => {
    for (const [chlorine, untreated] of [
      [undefined, undefined],
      [0, false],
      [CHLORINE_TRACE / 2, undefined],
    ] as const) {
      const water = fresh();
      applyStartTapWaterInPlace(water, chlorine, untreated);
      expect('chlorine' in water, String(chlorine)).toBe(false);
      expect('untreatedTap' in water, String(untreated)).toBe(false);
    }
  });

  it('au-delà du maximum ramené à MAX_CHLORINE ; valeur non finie ignorée', () => {
    const high = fresh();
    applyStartTapWaterInPlace(high, MAX_CHLORINE * 3, undefined);
    expect(high.chlorine).toBe(MAX_CHLORINE);
    for (const value of [Number.NaN, Infinity, -Infinity]) {
      const water = fresh();
      applyStartTapWaterInPlace(water, value, undefined);
      expect('chlorine' in water, String(value)).toBe(false);
    }
  });

  it('bac de départ hors bornes refusé par la validation', () => {
    for (const chlorine of [-0.1, MAX_CHLORINE + 0.1, Number.NaN]) {
      const scenario = { ...TAP_WATER_SCENARIO, start: { ...TAP_WATER_SCENARIO.start, chlorine } };
      expect(validateScenario(scenario).ok, String(chlorine)).toBe(false);
    }
  });
});
