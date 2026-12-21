// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  advanceScenario,
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  type ClassroomScenario,
  type ScenarioProgress,
} from './classroom-scenario';
import { validateScenario } from './scenario-validation';
import {
  OVERFED_DROPS,
  OVERFEEDING_AMMONIA,
  OVERFEEDING_LEFTOVERS,
  OVERFEEDING_SCENARIO,
  OVERFEEDING_START_AMMONIA,
} from './classroom-scenario-overfeeding';
import { classroomScenarioById } from './classroom-scenarios';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { advanceEcosystemInPlace, feedAnimalsInPlace, MEAN_PELLET_MASS } from './ecosystem-step';
import { environmentWater } from './environment';
import { FOOD_PER_DROP, isLanded, MAX_FOOD, pelletMass } from './food';
import { addDecayedFoodInPlace } from './food-decay';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { scenarioCurveSeries } from './scenario-curve';
import { scatterLeftoversInPlace } from './scenario-leftovers';
import { waterLiters, type MutableWaterState } from './water';
import { COMPOUND_THRESHOLDS } from './water-quality';
import { advanceInPlace, cloneWorld, siphonWorldInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Pas de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (20 minutes) à la vitesse ×4 que
 * donnent les consignes, soit quatre jours de jeu.
 */
const ALLOWED = OVERFEEDING_SCENARIO.durationMinutes * 60 * 4;

/** Délai des tests qui simulent plusieurs jours de jeu (`docs/PIEGES.md`, tests longs). */
const LONG_TEST_MS = 30_000;

/** Rayons verticaux, un au-dessus de chaque granulé posé : un passage de siphon sur tout le sol. */
function siphonEverything(world: MutableWorld): number {
  const top = environmentWater(world).maxY + 1;
  const rays = world.food.map((pellet) => ({
    origin: [pellet.x, top, pellet.z] as const,
    direction: [0, -1, 0] as const,
  }));
  return siphonWorldInPlace(world, rays).food;
}

function noteSiphon(world: MutableWorld): void {
  world.maintenance = maintenanceDone(
    world.maintenance ?? initialMaintenance(0),
    'siphon',
    world.time,
  );
}

const condition = (id: string) => OVERFEEDING_SCENARIO.steps.find((s) => s.id === id)!.condition;

describe('scénario « Trop à manger » (#1178)', () => {
  it('valide, proposé, quatre consignes dans l’ordre, courbe de l’ammoniaque', () => {
    expect(validateScenario(OVERFEEDING_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('trop-a-manger')).toBe(OVERFEEDING_SCENARIO);
    expect(OVERFEEDING_SCENARIO.steps.map((step) => step.id)).toEqual([
      'siphon',
      'ration',
      'eaten',
      'ammonia',
    ]);
    expect(scenarioCurveSeries(OVERFEEDING_SCENARIO)).toBe('ammonia');
    expect(OVERFED_DROPS * FOOD_PER_DROP).toBe(MAX_FOOD);
  });

  it('bac de départ : sol couvert de restes posés, eau chargée au-dessus du seuil « à surveiller »', () => {
    const world = scenarioStartWorld(OVERFEEDING_SCENARIO);
    expect(world.food).toHaveLength(OVERFEEDING_LEFTOVERS);
    expect(world.food.every(isLanded)).toBe(true);
    expect(world.water.ammonia).toBe(OVERFEEDING_START_AMMONIA);
    expect(OVERFEEDING_START_AMMONIA).toBeGreaterThan(COMPOUND_THRESHOLDS.ammonia.watch);
    expect(OVERFEEDING_AMMONIA).toBeLessThan(COMPOUND_THRESHOLDS.ammonia.watch);
    // Restes répartis sur le sol : aucun dépôt n'en concentre plus d'un sur huit.
    const xs = new Set(world.food.map((pellet) => Math.round(pellet.x * 10)));
    expect(xs.size).toBeGreaterThan(4);
    expect(scenarioFacts(world).leftoverFood).toBe(OVERFEEDING_LEFTOVERS);
    // Même bac pour toute la classe.
    expect(scenarioStartWorld(OVERFEEDING_SCENARIO).food).toEqual(world.food);
  });

  it('restes de départ : nombre borné, aucun sans demande, compteur de granulés avancé', () => {
    const world = scenarioStartWorld(OVERFEEDING_SCENARIO);
    const before = world.nextFoodId;
    const copy = cloneWorld(world);
    scatterLeftoversInPlace(copy, 0);
    scatterLeftoversInPlace(copy, -3);
    expect(copy.food).toHaveLength(OVERFEEDING_LEFTOVERS);
    scatterLeftoversInPlace(copy, 7);
    expect(copy.food).toHaveLength(OVERFEEDING_LEFTOVERS + 7);
    expect(copy.nextFoodId).toBeGreaterThan(before);
    scatterLeftoversInPlace(copy, MAX_FOOD);
    expect(copy.food).toHaveLength(MAX_FOOD);
    const bad: ClassroomScenario = {
      ...OVERFEEDING_SCENARIO,
      start: { ...OVERFEEDING_SCENARIO.start, leftoverFood: MAX_FOOD + 1 },
    };
    expect(validateScenario(bad).ok).toBe(false);
    const fractional: ClassroomScenario = {
      ...OVERFEEDING_SCENARIO,
      start: { ...OVERFEEDING_SCENARIO.start, leftoverFood: 2.5 },
    };
    expect(validateScenario(fractional).ok).toBe(false);
  });

  it('« au plus N restes » : fausse sans geste, vraie après le siphon', () => {
    const world = scenarioStartWorld(OVERFEEDING_SCENARIO);
    const progress = startScenario(OVERFEEDING_SCENARIO, scenarioFacts(world));
    const leftovers = condition('eaten');
    expect(conditionMet(leftovers, progress, scenarioFacts(world))).toBe(false);

    // Sans geste : quelques secondes plus tard, des restes traînent encore au fond.
    const waiting = cloneWorld(world);
    advanceInPlace(waiting, 120);
    expect(waiting.food.length).toBeGreaterThan(0);
    expect(conditionMet(leftovers, progress, scenarioFacts(waiting))).toBe(false);

    // Le siphon aspire tous les granulés posés.
    expect(siphonEverything(world)).toBe(OVERFEEDING_LEFTOVERS);
    expect(conditionMet(leftovers, progress, scenarioFacts(world))).toBe(true);
    expect(
      conditionMet({ kind: 'leftover-food-at-most', count: 5 }, progress, scenarioFacts(waiting)),
    ).toBe(waiting.food.length <= 5);
  });

  it('« au plus N restes » : bornes de la condition', () => {
    const at = (count: number): ClassroomScenario => ({
      ...OVERFEEDING_SCENARIO,
      steps: [
        { ...OVERFEEDING_SCENARIO.steps[2], condition: { kind: 'leftover-food-at-most', count } },
      ],
    });
    expect(validateScenario(at(0)).ok).toBe(true);
    expect(validateScenario(at(MAX_FOOD - 1)).ok).toBe(false); // déjà vraie (40 restes)
    expect(validateScenario(at(MAX_FOOD))).toEqual({
      ok: false,
      error: expect.stringContaining('impossible à atteindre') as string,
    });
    expect(validateScenario(at(-1)).ok).toBe(false);
    expect(validateScenario(at(1.5)).ok).toBe(false);
  });

  it('« Siphonner » : cochée par le siphon noté au calendrier, pas par un autre entretien', () => {
    const siphon = condition('siphon');
    expect(siphon).toEqual({ kind: 'maintenance-done', task: 'siphon' });
    const world = scenarioStartWorld(OVERFEEDING_SCENARIO);
    const progress = startScenario(OVERFEEDING_SCENARIO, scenarioFacts(world));
    expect(conditionMet(siphon, progress, scenarioFacts(world))).toBe(false);
    world.time += 10;
    world.maintenance = maintenanceDone(initialMaintenance(0), 'waterChange', world.time);
    expect(conditionMet(siphon, progress, scenarioFacts(world))).toBe(false);
    noteSiphon(world);
    expect(conditionMet(siphon, progress, scenarioFacts(world))).toBe(true);
  });
});

/** Partie à gros pas : restes de départ, repas d'une journée, ammoniaque relevée. */
interface Run {
  readonly world: MutableWorld;
  progress: ScenarioProgress;
  elapsed: number;
  /** Ammoniaque la plus basse relevée après le premier jour, en mg/L. */
  lowest: number;
  /** Secondes simulées avant le premier relevé sous le seuil d'observation ; `null` : jamais. */
  belowAt: number | null;
}

function startRun(): Run {
  const world = scenarioStartWorld(OVERFEEDING_SCENARIO);
  const progress = startScenario(OVERFEEDING_SCENARIO, scenarioFacts(world));
  return { world, progress, elapsed: 0, lowest: Number.POSITIVE_INFINITY, belowAt: null };
}

/**
 * Restes de départ laissés au fond : ils pourrissent tous (à gros pas, d'un coup) et leur azote
 * passe dans l'eau (`addDecayedFoodInPlace`, comme le pas fin).
 */
function rotLeftoversInPlace(world: MutableWorld): void {
  const mass = world.food.reduce((sum, pellet) => sum + pelletMass(pellet), 0);
  addDecayedFoodInPlace(
    world.water as MutableWaterState,
    mass,
    waterLiters(environmentWater(world)),
  );
  world.food = [];
}

/**
 * Repas : `drops` dépôts de `FOOD_PER_DROP` granulés ; les poissons mangent jusqu'à ne plus avoir
 * faim (`feedAnimalsInPlace`), le reste pourrit. Sans `drops`, une ration mangée en entier.
 */
function mealInPlace(world: MutableWorld, drops?: number): void {
  const eaten = feedAnimalsInPlace(world);
  world.nextFoodId += FOOD_PER_DROP * (drops ?? 1);
  if (drops !== undefined) {
    const rest = drops * FOOD_PER_DROP * MEAN_PELLET_MASS - eaten;
    if (rest > 0) {
      const liters = waterLiters(environmentWater(world));
      addDecayedFoodInPlace(world.water as MutableWaterState, rest, liters);
    }
  }
}

function runFor(run: Run, until: number, meal: (world: MutableWorld) => void): void {
  while (run.elapsed < until) {
    if (run.elapsed % DEFAULT_DAY_LENGTH_SECONDS === 0) {
      meal(run.world);
    }
    advanceEcosystemInPlace(run.world, BIG_STEP);
    run.elapsed += BIG_STEP;
    const ammonia = run.world.water.ammonia;
    if (run.elapsed > DEFAULT_DAY_LENGTH_SECONDS) {
      run.lowest = Math.min(run.lowest, ammonia);
    }
    if (run.belowAt === null && ammonia <= OVERFEEDING_AMMONIA) {
      run.belowAt = run.elapsed;
    }
    run.progress = advanceScenario(OVERFEEDING_SCENARIO, run.progress, scenarioFacts(run.world));
  }
}

describe('« Trop à manger » à gros pas : l’ammoniaque suit les restes (#1178)', () => {
  it(
    'sans siphon ni ration réduite : l’ammoniaque ne passe jamais sous le seuil d’observation',
    () => {
      const run = startRun();
      rotLeftoversInPlace(run.world);
      expect(run.world.water.ammonia).toBeGreaterThan(OVERFEEDING_START_AMMONIA);
      runFor(run, ALLOWED, (world) => mealInPlace(world, OVERFED_DROPS));
      expect(run.belowAt).toBeNull();
      expect(run.lowest).toBeGreaterThan(OVERFEEDING_AMMONIA);
      // Le siphon et le repas réduit manquent : la séance s'arrête à la première consigne.
      expect(run.progress.done).toBe(0);
    },
    LONG_TEST_MS,
  );

  it(
    'restes siphonnés et ration réduite : l’ammoniaque passe sous le seuil avant le deuxième jour, toutes les consignes cochées',
    () => {
      const run = startRun();
      expect(siphonEverything(run.world)).toBe(OVERFEEDING_LEFTOVERS);
      noteSiphon(run.world);
      runFor(run, ALLOWED, (world) => mealInPlace(world));
      expect(run.belowAt).not.toBeNull();
      expect(run.belowAt!).toBeLessThan(2 * DEFAULT_DAY_LENGTH_SECONDS);
      expect(run.progress.done).toBe(OVERFEEDING_SCENARIO.steps.length);
    },
    LONG_TEST_MS,
  );

  it(
    'ration réduite sans siphon : les restes de départ retardent la baisse sans l’empêcher',
    () => {
      const siphoned = startRun();
      siphonEverything(siphoned.world);
      runFor(siphoned, ALLOWED, (world) => mealInPlace(world));
      const rotted = startRun();
      rotLeftoversInPlace(rotted.world);
      runFor(rotted, ALLOWED, (world) => mealInPlace(world));
      expect(rotted.belowAt).not.toBeNull();
      expect(rotted.belowAt!).toBeGreaterThanOrEqual(siphoned.belowAt!);
    },
    LONG_TEST_MS,
  );
});
