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
  GLASS_TAP_CALM_DAYS,
  GLASS_TAP_POPULATION,
  GLASS_TAP_SCENARIO,
  GLASS_TAP_TRY,
} from './classroom-scenario-glass-tap';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { TAP_STRESS_COUNT, TAP_STRESS_WINDOW } from './glass-tap';
import { careUnreachable, isCareCondition } from './scenario-care-conditions';
import { scenarioCurveSeries } from './scenario-curve';
import {
  GLASS_TAP_COUNT_BOUNDS,
  glassTapBurst,
  glassTapStressMet,
  NO_GLASS_TAPS,
  noteGlassTaps,
} from './scenario-glass-tap';
import { validateScenario } from './scenario-validation';
import { frontGlassCenter, tapWorldGlassInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Un jour de jeu, en secondes simulées. */
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Temps imparti, en secondes simulées : la durée de la séance à la vitesse ×4 des consignes. */
const ALLOWED = GLASS_TAP_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent un jour de jeu ou plus (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Partie simulée à gros pas. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
}

function startRun(): Run {
  const world = scenarioStartWorld(GLASS_TAP_SCENARIO);
  return { world, progress: startScenario(GLASS_TAP_SCENARIO, scenarioFacts(world)) };
}

function follow(run: Run): void {
  run.progress = advanceScenario(GLASS_TAP_SCENARIO, run.progress, scenarioFacts(run.world));
}

/** Repas du bouton « Nourrir » : le compteur de granulés avance (`docs/PIEGES.md`, cycle 445). */
function feed(run: Run): void {
  feedAnimalsInPlace(run.world);
  run.world.nextFoodId += 1;
  follow(run);
}

/** Fait avancer `run` de `seconds` secondes simulées par pas de `step`, relevé à chaque pas. */
function runFor(run: Run, seconds: number, step = BIG_STEP): void {
  for (let elapsed = 0; elapsed < seconds; elapsed += step) {
    advanceEcosystemInPlace(run.world, step);
    follow(run);
  }
}

/** `count` tapotements au centre de la vitre avant, une seconde simulée entre deux. */
function tapTimes(run: Run, count: number): void {
  for (let i = 0; i < count; i++) {
    if (i > 0) {
      runFor(run, 1, 1);
    }
    tapWorldGlassInPlace(run.world, frontGlassCenter(run.world));
    follow(run);
  }
}

function stepsDone(run: Run): readonly string[] {
  return GLASS_TAP_SCENARIO.steps.slice(0, run.progress.done).map((step) => step.id);
}

/** Santé moyenne des animaux de `world`. */
function meanHealth(world: MutableWorld): number {
  return world.entities.reduce((sum, e) => sum + e.health, 0) / world.entities.length;
}

describe('scénario « Ne tapez pas sur la vitre » (#1261)', () => {
  const start = scenarioStartWorld(GLASS_TAP_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(GLASS_TAP_SCENARIO, facts);

  it('valide, proposé dix-septième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(GLASS_TAP_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('vitre-tapotee')).toBe(GLASS_TAP_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-17)).toBe(GLASS_TAP_SCENARIO);
    expect(GLASS_TAP_SCENARIO.level).toBe('decouverte');
    expect(GLASS_TAP_SCENARIO.durationMinutes).toBe(15);
    expect(GLASS_TAP_SCENARIO.steps.map((step) => step.id)).toEqual([
      'observe',
      'tap',
      'calm',
      'health',
    ]);
    for (const step of GLASS_TAP_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
  });

  it('part de l’état attendu : bac tropical mûr, dix néons, aucun tapotement', () => {
    expect(start.environment).toBe('tropical');
    expect(start.water.cycling).toBeUndefined();
    expect(start.entities).toHaveLength(GLASS_TAP_POPULATION[0].count);
    expect(start.entities.every((e) => e.species === 'neon')).toBe(true);
    expect(start.glassTap).toBeUndefined();
    expect(facts.glassTaps).toBe(NO_GLASS_TAPS);
    expect(progress.tapPeak).toBeUndefined();
    expect(GLASS_TAP_CALM_DAYS).toBe(1);
    // « Pour voir » se coche dès le premier tapotement sans stress (#1269) : un double clic ne
    // la bloque pas, seul le mauvais geste la laisse fausse.
    expect(GLASS_TAP_TRY).toBe(TAP_STRESS_COUNT);
    expect(GLASS_TAP_SCENARIO.steps[1].condition).toEqual({
      kind: 'glass-tap-stress-at-most',
      count: GLASS_TAP_TRY,
    });
    // La vérification vise le seuil de stress du tapotement.
    expect(GLASS_TAP_SCENARIO.steps[3].condition).toEqual({
      kind: 'glass-tap-stress-at-most',
      count: TAP_STRESS_COUNT,
    });
  });

  it(
    'bon geste : le repas, un seul tapotement, un jour de calme ; le scénario se termine',
    () => {
      const run = startRun();
      runFor(run, 30);
      feed(run);
      expect(stepsDone(run)).toEqual(['observe']);

      tapTimes(run, 1);
      expect(run.progress.tapPeak).toBe(1);
      expect(stepsDone(run)).toEqual(['observe', 'tap']);

      runFor(run, DAY - 60);
      expect(stepsDone(run)).toEqual(['observe', 'tap']);
      runFor(run, 60);
      expect(run.progress.done).toBe(GLASS_TAP_SCENARIO.steps.length);
      expect(run.world.glassTap).toBeUndefined();
      expect(run.world.time).toBeLessThan(ALLOWED);
    },
    LONG_TEST_MS,
  );

  it(
    'quelques tapotements espacés, jamais plus de cinq en dix secondes : la santé est épargnée',
    () => {
      const run = startRun();
      feed(run);
      tapTimes(run, 1);
      runFor(run, 30);
      tapTimes(run, TAP_STRESS_COUNT);
      expect(run.progress.tapPeak).toBe(TAP_STRESS_COUNT);
      runFor(run, DAY);
      expect(run.progress.done).toBe(GLASS_TAP_SCENARIO.steps.length);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste : des tapotements répétés stressent le banc, la vérification ne se coche pas',
    () => {
      const run = startRun();
      const twin = startRun();
      feed(run);
      feed(twin);
      tapTimes(run, 1);
      runFor(run, 30);
      runFor(twin, 31, 1);
      tapTimes(run, TAP_STRESS_COUNT + 1);
      runFor(twin, TAP_STRESS_COUNT, 1);
      expect(run.progress.tapPeak).toBe(TAP_STRESS_COUNT + 1);
      runFor(run, TAP_STRESS_WINDOW, 1);
      runFor(twin, TAP_STRESS_WINDOW, 1);
      expect(meanHealth(run.world)).toBeLessThan(meanHealth(twin.world));
      expect(stepsDone(run)).toEqual(['observe', 'tap']);

      runFor(run, ALLOWED);
      expect(stepsDone(run)).toEqual(['observe', 'tap', 'calm']);
      expect(run.progress.tapPeak).toBe(TAP_STRESS_COUNT + 1);
    },
    LONG_TEST_MS,
  );

  it(
    'double clic involontaire sur la vitre (#1269) : « pour voir » se coche, le scénario se termine',
    () => {
      const run = startRun();
      feed(run);
      tapWorldGlassInPlace(run.world, frontGlassCenter(run.world));
      tapWorldGlassInPlace(run.world, frontGlassCenter(run.world));
      follow(run);
      expect(run.progress.tapPeak).toBe(2);
      expect(stepsDone(run)).toEqual(['observe', 'tap']);
      runFor(run, DAY);
      expect(run.progress.done).toBe(GLASS_TAP_SCENARIO.steps.length);
      expect(run.world.time).toBeLessThan(ALLOWED);
    },
    LONG_TEST_MS,
  );

  it(
    'mauvais geste dès le départ : tapotements répétés avant la consigne « pour voir », elle ne se coche jamais',
    () => {
      const run = startRun();
      tapTimes(run, TAP_STRESS_COUNT + 1);
      feed(run);
      expect(run.progress.tapPeak).toBe(TAP_STRESS_COUNT + 1);
      expect(stepsDone(run)).toEqual(['observe']);
      runFor(run, ALLOWED);
      expect(stepsDone(run)).toEqual(['observe']);
    },
    LONG_TEST_MS,
  );

  it(
    'sans geste, seul le repas se coche pendant toute la séance',
    () => {
      const run = startRun();
      feed(run);
      runFor(run, ALLOWED);
      expect(stepsDone(run)).toEqual(['observe']);
      expect(run.progress.tapPeak).toBeUndefined();
    },
    LONG_TEST_MS,
  );

  it('courbe du bilan : aucune consigne sur l’eau, la courbe par défaut des nitrates', () => {
    expect(scenarioCurveSeries(GLASS_TAP_SCENARIO)).toBe('nitrate');
  });

  it('relancer le scénario oublie les tapotements d’avant', () => {
    const run = startRun();
    feed(run);
    tapTimes(run, TAP_STRESS_COUNT + 1);
    expect(run.progress.tapPeak).toBe(TAP_STRESS_COUNT + 1);
    runFor(run, 1, 1);
    const again = startScenario(GLASS_TAP_SCENARIO, scenarioFacts(run.world));
    expect(again.tapPeak).toBeUndefined();
    // Les tapotements d'avant le nouveau départ, encore dans l'état, ne comptent pas.
    expect(advanceScenario(GLASS_TAP_SCENARIO, again, scenarioFacts(run.world)).tapPeak).toBe(
      undefined,
    );
  });
});

describe('condition glass-tap-stress-at-most (#1261)', () => {
  const condition = (count: number): ScenarioCondition => ({
    kind: 'glass-tap-stress-at-most',
    count,
  });
  const base: ScenarioProgress = { scenario: 'x', startedAt: 100, foodAtStart: 0, done: 0 };
  const at = (
    time: number,
    glassTaps: readonly number[],
  ): Pick<ScenarioFacts, 'time' | 'glassTaps'> => ({ time, glassTaps });

  it('rangée avec les conditions de soin', () => {
    expect(isCareCondition(condition(1))).toBe(true);
  });

  it('fausse sans tapotement, vraie de 1 à `count`, fausse au-delà', () => {
    expect(glassTapStressMet(5, {})).toBe(false);
    expect(glassTapStressMet(5, { tapPeak: 0 })).toBe(false);
    expect(glassTapStressMet(5, { tapPeak: 1 })).toBe(true);
    expect(glassTapStressMet(5, { tapPeak: 5 })).toBe(true);
    expect(glassTapStressMet(5, { tapPeak: 6 })).toBe(false);
    expect(glassTapStressMet(1, { tapPeak: 1 })).toBe(true);
    expect(glassTapStressMet(1, { tapPeak: 2 })).toBe(false);
    expect(glassTapStressMet(Number.NaN, { tapPeak: 1 })).toBe(false);
    const facts = scenarioFacts(scenarioStartWorld(GLASS_TAP_SCENARIO));
    expect(conditionMet(condition(2), base, facts)).toBe(false);
    expect(conditionMet(condition(2), { ...base, tapPeak: 2 }, facts)).toBe(true);
    expect(conditionMet(condition(2), { ...base, tapPeak: 3 }, facts)).toBe(false);
  });

  it('bornes : entier dans [1, TAP_STRESS_COUNT], valeurs non finies refusées', () => {
    expect(GLASS_TAP_COUNT_BOUNDS).toEqual([1, TAP_STRESS_COUNT]);
    for (const count of [1, 3, TAP_STRESS_COUNT]) {
      expect(unreachable(condition(count)), String(count)).toBeNull();
    }
    for (const count of [
      0,
      -1,
      1.5,
      TAP_STRESS_COUNT + 1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(unreachable(condition(count)), String(count)).toContain('tapotements sur la vitre');
      expect(
        careUnreachable({ kind: 'glass-tap-stress-at-most', count }),
        String(count),
      ).not.toBeNull();
    }
  });

  it('compte les tapotements de la fenêtre qui précède le dernier, depuis le début', () => {
    expect(glassTapBurst(100, at(200, []))).toBe(0);
    expect(glassTapBurst(100, at(200, [150]))).toBe(1);
    expect(glassTapBurst(100, at(200, [150, 151, 152]))).toBe(3);
    // Relu plus tard, le compte reste celui de l'instant du dernier tapotement.
    expect(glassTapBurst(100, at(400, [150, 151, 152]))).toBe(3);
    // Fenêtre ouverte à gauche : un tapotement juste dix secondes avant le dernier n'y est plus.
    expect(glassTapBurst(100, at(200, [150, 150 + TAP_STRESS_WINDOW]))).toBe(1);
    expect(glassTapBurst(100, at(200, [150.5, 150 + TAP_STRESS_WINDOW]))).toBe(2);
    // Avant le début du scénario ou après le relevé : ignorés.
    expect(glassTapBurst(100, at(200, [95, 99, 101]))).toBe(1);
    expect(glassTapBurst(100, at(200, [150, 250]))).toBe(1);
    // Temps non finis ignorés.
    expect(glassTapBurst(100, at(200, [Number.NaN, 150, Number.POSITIVE_INFINITY]))).toBe(1);
    expect(glassTapBurst(100, at(200, [Number.NEGATIVE_INFINITY]))).toBe(0);
  });

  it('note le plus fort compte, sans jamais redescendre ; même objet si rien ne change', () => {
    expect(noteGlassTaps(base, at(200, NO_GLASS_TAPS))).toBe(base);
    expect(noteGlassTaps(base, at(200, [50, 99]))).toBe(base);
    expect(noteGlassTaps(base, at(Number.NaN, [150]))).toBe(base);
    const one = noteGlassTaps(base, at(150, [150]));
    expect(one).toEqual({ ...base, tapPeak: 1 });
    expect(noteGlassTaps(one, at(155, [150]))).toBe(one);
    const three = noteGlassTaps(one, at(152, [150, 151, 152]));
    expect(three.tapPeak).toBe(3);
    // Fenêtre passée, nouveau tapotement isolé : le pic reste 3.
    expect(noteGlassTaps(three, at(300, [300]))).toBe(three);
  });
});
