// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  CATAPPA_DECAY_SECONDS,
  CATAPPA_PH_FLOOR,
  catappaStrength,
  MAX_CATAPPA_LEAVES,
} from './catappa';
import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ClassroomScenario,
  type ScenarioCondition,
  type ScenarioFacts,
  type ScenarioProgress,
} from './classroom-scenario';
import {
  CATAPPA_DECAY_DAYS,
  CATAPPA_LEAVES,
  CATAPPA_LOW_PH,
  CATAPPA_POPULATION,
  CATAPPA_SCENARIO,
  CATAPPA_START_PH,
  CATAPPA_TANNINS,
  CATAPPA_TARGET_PH,
} from './classroom-scenario-catappa';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace } from './ecosystem-step';
import { initialMaintenance, maintenanceDone } from './maintenance';
import {
  isProductCondition,
  productConditionMet,
  tanninsAtLeast,
  tanninsThresholdOutOf,
} from './scenario-catappa';
import { scenarioCurveSeries } from './scenario-curve';
import { validateScenario } from './scenario-validation';
import { changeWaterInPlace, type MutableWaterState } from './water';
import { SPECIES_PH } from './water-ph';
import { setWorldCatappaInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = CATAPPA_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(CATAPPA_SCENARIO);
  return { world, progress: startScenario(CATAPPA_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): void {
  run.progress = advanceScenario(CATAPPA_SCENARIO, run.progress, scenarioFacts(run.world));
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

/** `count` feuilles dans le bac, comme après autant de clics sur « Ajouter une feuille ». */
function setLeaves(run: Run, count: number): void {
  setWorldCatappaInPlace(run.world, count);
  follow(run);
}

/** Le scénario avec la condition de sa deuxième consigne remplacée par `condition`. */
function withLeavesCondition(condition: ScenarioCondition): ClassroomScenario {
  return {
    ...CATAPPA_SCENARIO,
    steps: CATAPPA_SCENARIO.steps.map((step) =>
      step.id === 'leaves' ? { ...step, condition } : step,
    ),
  };
}

describe('scénario « La feuille de catappa » (#1246)', () => {
  const start = scenarioStartWorld(CATAPPA_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(CATAPPA_SCENARIO, facts);

  it('valide, proposé vingtième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(CATAPPA_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('catappa')).toBe(CATAPPA_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-20)).toBe(CATAPPA_SCENARIO);
    expect(CATAPPA_SCENARIO.level).toBe('decouverte');
    expect(CATAPPA_SCENARIO.durationMinutes).toBe(20);
    expect(CATAPPA_SCENARIO.steps.map((step) => step.id)).toEqual(['test', 'leaves', 'ph', 'low']);
    for (const step of CATAPPA_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('bac de départ : tropical mûr, huit néons, eau calcaire à pH 7,6, aucune feuille', () => {
    expect(start.environment).toBe('tropical');
    expect(start.water.filter).toBe(1);
    expect(start.entities).toHaveLength(8);
    expect(start.entities.every((animal) => animal.species === 'neon')).toBe(true);
    expect(CATAPPA_POPULATION).toEqual([{ species: 'neon', count: 8 }]);
    expect(start.water.ph).toBe(CATAPPA_START_PH);
    expect(start.water.catappa).toBeUndefined();
    expect(facts.tannins).toBe(0);
    // Trop haut pour l'idéal du néon, encore dans sa plage tolérée : le banc ne souffre pas.
    expect(CATAPPA_START_PH).toBeGreaterThan(SPECIES_PH.neon.ideal.max);
    expect(CATAPPA_START_PH).toBeLessThanOrEqual(SPECIES_PH.neon.tolerated.max);
  });

  it('seuils nommés, cités tels quels dans les consignes', () => {
    expect(CATAPPA_START_PH).toBe(7.6);
    expect(CATAPPA_TARGET_PH).toBe(7.2);
    expect(CATAPPA_LOW_PH).toBe(6.8);
    expect(CATAPPA_LOW_PH).toBeLessThan(CATAPPA_TARGET_PH);
    expect(CATAPPA_LOW_PH).toBeGreaterThan(CATAPPA_PH_FLOOR);
    expect(CATAPPA_LEAVES).toBe(2);
    // Une feuille seule ne suffit pas, deux feuilles neuves si.
    expect(CATAPPA_TANNINS).toBeGreaterThan(1);
    expect(CATAPPA_TANNINS).toBeLessThan(CATAPPA_LEAVES);
    expect(CATAPPA_DECAY_DAYS).toBe(CATAPPA_DECAY_SECONDS / DAY);
    const [test, leaves, ph, low] = CATAPPA_SCENARIO.steps;
    expect(test.condition).toEqual({ kind: 'maintenance-done', task: 'waterTest' });
    expect(test.why).toContain('pH 7,6');
    expect(test.why).toContain('jusqu’à 7,2');
    expect(leaves.condition).toEqual({ kind: 'tannins-at-least', strength: CATAPPA_TANNINS });
    expect(leaves.action).toContain('« Ajouter une feuille de catappa », 2 fois');
    expect(ph.condition).toEqual({ kind: 'ph-at-most', ph: CATAPPA_TARGET_PH });
    expect(ph.action).toContain('jusqu’à 7,2');
    expect(low.condition).toEqual({ kind: 'ph-at-most', ph: CATAPPA_LOW_PH });
    expect(low.action).toContain('jusqu’à 6,8');
    expect(low.why).toContain('vers 6, jamais plus bas');
    expect(low.why).toContain('en 6 jours de jeu');
  });

  it('courbe du bilan : le pH, que les tanins font baisser', () => {
    expect(scenarioCurveSeries(CATAPPA_SCENARIO)).toBe('ph');
  });
});

describe('condition « tannins-at-least » (#1246)', () => {
  const facts = scenarioFacts(scenarioStartWorld(CATAPPA_SCENARIO));
  const progress = startScenario(CATAPPA_SCENARIO, facts);
  const withTannins = (tannins: number): ScenarioFacts => ({ ...facts, tannins });
  const condition: ScenarioCondition = { kind: 'tannins-at-least', strength: 1.5 };

  it('vraie à partir du seuil, seuil compris', () => {
    expect(conditionMet(condition, progress, withTannins(0))).toBe(false);
    expect(conditionMet(condition, progress, withTannins(1.4999))).toBe(false);
    expect(conditionMet(condition, progress, withTannins(1.5))).toBe(true);
    expect(conditionMet(condition, progress, withTannins(MAX_CATAPPA_LEAVES))).toBe(true);
  });

  it('jamais vraie pour une réserve ou un seuil non finis', () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(conditionMet(condition, progress, withTannins(value)), String(value)).toBe(false);
      expect(tanninsAtLeast(2, value), String(value)).toBe(false);
    }
  });

  it('rangée avec les produits versés dans l’eau, comme le chlore', () => {
    expect(isProductCondition(condition)).toBe(true);
    expect(isProductCondition({ kind: 'chlorine-at-most', mgPerLiter: 0 })).toBe(true);
    expect(isProductCondition({ kind: 'ph-at-most', ph: 7 })).toBe(false);
    expect(productConditionMet({ kind: 'chlorine-at-most', mgPerLiter: 0 }, facts)).toBe(true);
    expect(productConditionMet(condition, withTannins(2))).toBe(true);
  });

  it('lit la réserve des feuilles, qui baisse à mesure qu’elles se décomposent', () => {
    const world = scenarioStartWorld(CATAPPA_SCENARIO);
    setWorldCatappaInPlace(world, 2);
    expect(scenarioFacts(world).tannins).toBe(2);
    (world.water as MutableWaterState).catappa = [0.5, 0.25];
    expect(scenarioFacts(world).tannins).toBe(0.75);
    // État corrompu : les réserves non finies sont ignorées, jamais propagées.
    (world.water as MutableWaterState).catappa = [Number.NaN, 1];
    expect(scenarioFacts(world).tannins).toBe(catappaStrength([1]));
    setWorldCatappaInPlace(world, 0);
    expect(scenarioFacts(world).tannins).toBe(0);
  });

  it('atteignable dans ]0, MAX_CATAPPA_LEAVES], bornes comprises', () => {
    for (const strength of [0.01, 1, CATAPPA_TANNINS, MAX_CATAPPA_LEAVES]) {
      expect(tanninsThresholdOutOf(strength), String(strength)).toBeNull();
      expect(
        validateScenario(withLeavesCondition({ kind: 'tannins-at-least', strength })),
        String(strength),
      ).toEqual({ ok: true });
    }
    for (const strength of [
      0,
      -1,
      MAX_CATAPPA_LEAVES + 0.01,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(unreachable({ kind: 'tannins-at-least', strength }), String(strength)).toContain(
        'réserve de tanins dans ]0, 5]',
      );
      const result = validateScenario(withLeavesCondition({ kind: 'tannins-at-least', strength }));
      expect(result.ok, String(strength)).toBe(false);
      expect(result.ok ? '' : result.error, String(strength)).toContain('impossible à atteindre');
    }
  });
});

describe('« La feuille de catappa » à gros pas (#1246)', () => {
  it(
    'deux feuilles : 7,2 en moins d’un jour de jeu, les quatre consignes dans la séance, pH jamais sous le plancher',
    () => {
      const run = startRun();
      noteWaterTest(run);
      expect(run.progress.done).toBe(1);
      setLeaves(run, CATAPPA_LEAVES);
      expect(run.progress.done).toBe(2);
      let elapsed = 0;
      while (run.progress.done < 3 && elapsed < ALLOWED) {
        runFor(run, BIG_STEP);
        elapsed += BIG_STEP;
      }
      expect(run.progress.done).toBe(3);
      expect(elapsed).toBeLessThan(DAY);
      expect(run.world.water.ph).toBeLessThanOrEqual(CATAPPA_TARGET_PH);
      while (run.progress.done < 4 && elapsed < ALLOWED) {
        runFor(run, BIG_STEP);
        elapsed += BIG_STEP;
      }
      expect(run.progress.done).toBe(4);
      // La baisse ralentit : 6,8 en moins de trois jours de jeu, dans le temps de la séance.
      expect(elapsed).toBeLessThan(3 * DAY);
      expect(elapsed).toBeLessThan(ALLOWED);
      // Laissées jusqu'à leur décomposition complète : le pH reste au-dessus du plancher.
      runFor(run, CATAPPA_DECAY_SECONDS);
      expect(scenarioFacts(run.world).tannins).toBe(0);
      expect(run.world.water.ph).toBeGreaterThanOrEqual(CATAPPA_PH_FLOOR);
      expect(run.progress.done).toBe(4);
    },
    LONG_TEST_MS,
  );

  it(
    'feuilles posées avant le test de l’eau : la consigne se coche après le test',
    () => {
      const run = startRun();
      setLeaves(run, CATAPPA_LEAVES);
      expect(run.progress.done).toBe(0);
      runFor(run, 60);
      noteWaterTest(run);
      expect(run.progress.done).toBe(2);
    },
    LONG_TEST_MS,
  );

  it(
    'feuilles posées trop tôt (#1256) : épuisées en un jour et demi de jeu, une troisième coche la consigne',
    () => {
      const run = startRun();
      setLeaves(run, CATAPPA_LEAVES);
      // Réserve d'un quart en moins : 1 800 s de simulation, soit un jour et demi de jeu.
      const spent = CATAPPA_DECAY_SECONDS / 4;
      expect(spent).toBe(1.5 * DAY);
      runFor(run, spent - 10 * BIG_STEP);
      expect(scenarioFacts(run.world).tannins).toBeGreaterThanOrEqual(CATAPPA_TANNINS);
      runFor(run, 20 * BIG_STEP);
      expect(scenarioFacts(run.world).tannins).toBeLessThan(CATAPPA_TANNINS);
      noteWaterTest(run);
      expect(run.progress.done).toBe(1);
      // Aucun champ nouveau : l'indice le dit, une troisième feuille neuve suffit.
      const [, leaves] = CATAPPA_SCENARIO.steps;
      expect(leaves.hint).toContain('avant le test de l’eau');
      expect(leaves.hint).toContain('un jour et demi de jeu');
      expect(leaves.hint).toContain('posez-en alors une troisième');
      setLeaves(run, CATAPPA_LEAVES + 1);
      expect(scenarioFacts(run.world).tannins).toBeGreaterThanOrEqual(CATAPPA_TANNINS);
      // Les deux premières feuilles ont déjà baissé le pH sous 7,2 : la consigne suivante se
      // coche dans la foulée.
      expect(run.world.water.ph).toBeLessThanOrEqual(CATAPPA_TARGET_PH);
      expect(run.progress.done).toBe(3);
    },
    LONG_TEST_MS,
  );

  it(
    'sans feuille : le pH baisse à peine pendant la séance, le scénario ne se termine pas',
    () => {
      const run = startRun();
      noteWaterTest(run);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(1);
      expect(run.world.water.ph).toBeGreaterThan(CATAPPA_TARGET_PH);
      expect(run.world.water.ph).toBeGreaterThan(CATAPPA_START_PH - 0.05);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : une seule feuille ne coche pas la consigne, même quand le pH baisse',
    () => {
      const run = startRun();
      noteWaterTest(run);
      setLeaves(run, 1);
      runFor(run, ALLOWED);
      expect(run.progress.done).toBe(1);
      expect(run.world.water.ph).toBeLessThan(CATAPPA_START_PH);
      expect(scenarioFacts(run.world).tannins).toBeLessThan(CATAPPA_TANNINS);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : des changements d’eau à la place des feuilles ne terminent pas le scénario',
    () => {
      const run = startRun();
      noteWaterTest(run);
      for (let change = 0; change < 4; change++) {
        changeWaterInPlace(run.world.water as MutableWaterState, 'tropical');
        follow(run);
        runFor(run, DAY);
      }
      // Le pH rejoint celui de l'eau neuve, sous le seuil, mais la consigne des feuilles reste ouverte.
      expect(run.world.water.ph).toBeLessThanOrEqual(CATAPPA_TARGET_PH);
      expect(run.progress.done).toBe(1);
      const [, leaves, ph] = CATAPPA_SCENARIO.steps;
      const facts = scenarioFacts(run.world);
      expect(conditionMet(leaves.condition, run.progress, facts)).toBe(false);
      expect(conditionMet(ph.condition, run.progress, facts)).toBe(true);
    },
    LONG_TEST_MS,
  );
});
