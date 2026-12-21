// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  NEST_ABANDON_CELSIUS,
  NEST_FED_HUNGER,
  NEST_WARM_CELSIUS,
  isNestBuilder,
  nestConditions,
  type BubbleNest,
  type BubbleNestState,
} from './bubble-nest';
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
  BUBBLE_NEST_COLD,
  BUBBLE_NEST_HEATER,
  BUBBLE_NEST_POPULATION,
  BUBBLE_NEST_SCENARIO,
  BUBBLE_NEST_WARM,
} from './classroom-scenario-bubble-nest';
import { CLASSROOM_SCENARIOS, classroomScenarioById } from './classroom-scenarios';
import { advanceEcosystemInPlace, feedAnimalsInPlace } from './ecosystem-step';
import { isFilterCycling } from './filter-maturation';
import { FOOD_PER_DROP } from './food';
import { initialMaintenance, maintenanceDone } from './maintenance';
import { NEST_GOALS, isNestGoal, nestAtLeast } from './scenario-bubble-nest';
import { validateScenario } from './scenario-validation';
import { setHeaterInPlace, type MutableWaterState } from './water';
import { cloneWorld, setWorldCurrentInPlace, worldCurrentLevel } from './world';
import { stepDiseasesInPlace } from './world-step-life';
import type { MutableWorld, World } from './world-types';

/** Pas long de la simulation à gros pas, en secondes simulées. */
const BIG_STEP = 5;

/** Pas fins par seconde (`SIM_DT` = 1/60 s) : le compteur `tick` avance comme en jeu. */
const TICKS_PER_SECOND = 60;

/**
 * Temps imparti, en secondes simulées : la durée de la séance (15 minutes) à la vitesse ×4 que
 * donnent les consignes, soit trois jours de jeu.
 */
const ALLOWED = BUBBLE_NEST_SCENARIO.durationMinutes * 60 * 4;

/** Gestes de la séance, appliqués au début du gros pas qui commence à `at` secondes. */
interface Gestures {
  readonly heatAt?: number;
  readonly feedAt?: number;
  readonly strongCurrentAt?: number;
}

/** `world` avancé d'un gros pas, en place, avec le compteur de pas fins avancé comme en jeu. */
function bigStep(world: MutableWorld): void {
  advanceEcosystemInPlace(world, BIG_STEP);
  world.tick += BIG_STEP * TICKS_PER_SECOND;
  stepDiseasesInPlace(world, BIG_STEP);
}

/** Un clic sur « Nourrir » : les gouramis mangent à leur faim, le compteur de granulés avance. */
function feed(world: MutableWorld): void {
  feedAnimalsInPlace(world);
  world.nextFoodId += FOOD_PER_DROP;
}

/** Gestes dus au temps `elapsed`, appliqués à `world`. */
function act(world: MutableWorld, elapsed: number, gestures: Gestures): void {
  if (gestures.heatAt === elapsed) {
    setHeaterInPlace(world.water as MutableWaterState, BUBBLE_NEST_HEATER);
  }
  if (gestures.feedAt === elapsed) {
    feed(world);
  }
  if (gestures.strongCurrentAt === elapsed) {
    setWorldCurrentInPlace(world, 'fort');
  }
}

/** Séance jouée de bout en bout : avancement, états du nid vus, bac final. */
interface Session {
  readonly world: MutableWorld;
  readonly progress: ScenarioProgress;
  readonly states: ReadonlySet<BubbleNestState>;
  /** Temps simulé où la séance s'est terminée, `null` si elle ne l'a pas été. */
  readonly finishedAt: number | null;
}

/**
 * Séance de `seconds` secondes simulées (défaut : le temps imparti), eau testée au début, avec
 * les `gestures` ; le relevé du scénario se fait à chaque gros pas.
 */
function play(gestures: Gestures, seconds = ALLOWED): Session {
  const world = cloneWorld(scenarioStartWorld(BUBBLE_NEST_SCENARIO));
  let progress = startScenario(BUBBLE_NEST_SCENARIO, scenarioFacts(world));
  world.maintenance = maintenanceDone(initialMaintenance(world.time), 'waterTest', world.time);
  const states = new Set<BubbleNestState>();
  let finishedAt: number | null = null;
  for (let elapsed = 0; elapsed < seconds; elapsed += BIG_STEP) {
    act(world, elapsed, gestures);
    bigStep(world);
    const facts = scenarioFacts(world);
    states.add(facts.bubbleNest);
    progress = advanceScenario(BUBBLE_NEST_SCENARIO, progress, facts);
    if (finishedAt === null && progress.done === BUBBLE_NEST_SCENARIO.steps.length) {
      finishedAt = world.time;
    }
  }
  return { world, progress, states, finishedAt };
}

describe('scénario « Le nid de bulles » (#1229)', () => {
  const start: World = scenarioStartWorld(BUBBLE_NEST_SCENARIO);
  const facts = scenarioFacts(start);
  const progress = startScenario(BUBBLE_NEST_SCENARIO, facts);

  it('valide, proposé vingt-cinquième en partant de la fin, découverte, quatre consignes toutes fausses au départ', () => {
    expect(validateScenario(BUBBLE_NEST_SCENARIO)).toEqual({ ok: true });
    expect(classroomScenarioById('nid-de-bulles')).toBe(BUBBLE_NEST_SCENARIO);
    expect(CLASSROOM_SCENARIOS.at(-25)).toBe(BUBBLE_NEST_SCENARIO);
    expect(BUBBLE_NEST_SCENARIO.level).toBe('decouverte');
    expect(BUBBLE_NEST_SCENARIO.durationMinutes).toBe(15);
    expect(BUBBLE_NEST_SCENARIO.steps.map((step) => step.id)).toEqual([
      'test',
      'heat',
      'feed',
      'nest',
    ]);
    for (const step of BUBBLE_NEST_SCENARIO.steps) {
      expect(conditionMet(step.condition, progress, facts), step.id).toBe(false);
    }
    expect(BUBBLE_NEST_SCENARIO.steps.map((step) => step.condition)).toEqual([
      { kind: 'maintenance-done', task: 'waterTest' },
      { kind: 'heater-at-least', celsius: BUBBLE_NEST_HEATER },
      { kind: 'fed' },
      { kind: 'bubble-nest-at-least', phase: 'acheve' },
    ]);
  });

  it('bac de départ : tropical mûr, un couple de gouramis adultes, eau tenable mais trop fraîche pour bâtir', () => {
    expect(start.environment).toBe('tropical');
    expect(isFilterCycling(start.water)).toBe(false);
    expect(start.entities).toHaveLength(BUBBLE_NEST_POPULATION[0].count);
    expect(start.entities.every((animal) => animal.species === 'gourami')).toBe(true);
    // Le premier est le mâle bâtisseur, le second ne l'est pas.
    expect(start.entities.map((animal) => isNestBuilder(animal))).toEqual([true, false]);
    expect(start.bubbleNest).toBeUndefined();
    expect(facts.bubbleNest).toBe('absent');
    expect(worldCurrentLevel(start)).toBe('coupe');
    // Assez chaude pour garder un nid, trop fraîche pour en commencer un : le problème.
    expect(start.water.temperature).toBeGreaterThanOrEqual(NEST_ABANDON_CELSIUS);
    expect(start.water.temperature).toBeLessThan(NEST_WARM_CELSIUS);
    expect(facts.heater).toBeLessThan(BUBBLE_NEST_HEATER);
    expect(nestConditions(start.entities[0], start.water, 'coupe')).toBe('tenable');
  });

  it('les valeurs des consignes sont celles des constantes', () => {
    const [test, heat] = BUBBLE_NEST_SCENARIO.steps;
    expect(BUBBLE_NEST_WARM).toBe(NEST_WARM_CELSIUS);
    expect(BUBBLE_NEST_COLD).toBe(NEST_ABANDON_CELSIUS);
    expect(BUBBLE_NEST_HEATER).toBeGreaterThan(BUBBLE_NEST_WARM);
    expect(test.why).toContain(`au moins ${NEST_WARM_CELSIUS} °C`);
    expect(heat.title).toBe(`Régler le chauffage à ${BUBBLE_NEST_HEATER} °C`);
    expect(heat.why).toContain(`Sous ${NEST_ABANDON_CELSIUS} °C`);
    // Aucun chiffre dans les indices (règle de #1180).
    for (const step of BUBBLE_NEST_SCENARIO.steps) {
      expect(step.hint, step.id).not.toMatch(/\d/);
    }
  });

  it('du début à la réussite : chauffer et nourrir, le nid s’achève bien avant la fin de la séance', () => {
    const session = play({ heatAt: 0, feedAt: 0 });
    expect(session.finishedAt).not.toBeNull();
    // Le nid passe par la construction avant d'être achevé, en moins d'un jour de jeu.
    expect(session.states.has('construction')).toBe(true);
    expect(session.finishedAt as number).toBeLessThan(ALLOWED / 3);
    expect(session.world.water.temperature).toBeGreaterThanOrEqual(NEST_WARM_CELSIUS);
    expect(session.world.entities).toHaveLength(BUBBLE_NEST_POPULATION[0].count);
  });

  it('gestes plus tard dans la séance, un seul repas : même réussite', () => {
    const session = play({ heatAt: 300, feedAt: 600 });
    expect(session.finishedAt).not.toBeNull();
    expect(session.finishedAt as number).toBeLessThan(ALLOWED);
  });

  it('le mauvais geste, chauffer sans nourrir : aucun nid, la séance ne se termine pas', () => {
    const session = play({ heatAt: 0 });
    expect(session.progress.done).toBe(2);
    expect([...session.states]).toEqual(['absent']);
    // L'eau est pourtant chaude : c'est la faim qui manque.
    expect(session.world.water.temperature).toBeGreaterThanOrEqual(NEST_WARM_CELSIUS);
    expect(session.world.entities[0].hunger).toBeGreaterThan(NEST_FED_HUNGER);
  });

  it('nourrir sans chauffer : aucun nid, la consigne du chauffage bloque', () => {
    const session = play({ feedAt: 0 });
    expect(session.progress.done).toBe(1);
    expect([...session.states]).toEqual(['absent']);
    expect(session.world.water.temperature).toBeLessThan(NEST_WARM_CELSIUS);
  });

  it('chauffer, nourrir mais mettre le courant fort : aucun nid, trois consignes sur quatre', () => {
    const session = play({ heatAt: 0, feedAt: 0, strongCurrentAt: 0 });
    expect(session.progress.done).toBe(3);
    expect([...session.states]).toEqual(['absent']);
  });

  it('le courant fort après coup défait le nid achevé', () => {
    const session = play({ heatAt: 0, feedAt: 0, strongCurrentAt: 600 }, 900);
    expect(session.progress.done).toBe(BUBBLE_NEST_SCENARIO.steps.length);
    expect(session.states.has('abandonne')).toBe(true);
    expect(scenarioFacts(session.world).bubbleNest).not.toBe('acheve');
  });
});

describe('condition « bubble-nest-at-least » (#1229)', () => {
  const facts = scenarioFacts(scenarioStartWorld(BUBBLE_NEST_SCENARIO));
  const progress = startScenario(BUBBLE_NEST_SCENARIO, facts);

  function met(phase: unknown, bubbleNest: BubbleNestState): boolean {
    const seen: ScenarioFacts = { ...facts, bubbleNest };
    const condition = { kind: 'bubble-nest-at-least', phase } as ScenarioCondition;
    return conditionMet(condition, progress, seen);
  }

  it('« construction » : vraie en construction et achevé, fausse sans nid ou abandonné', () => {
    expect(met('construction', 'absent')).toBe(false);
    expect(met('construction', 'construction')).toBe(true);
    expect(met('construction', 'acheve')).toBe(true);
    expect(met('construction', 'abandonne')).toBe(false);
  });

  it('« acheve » : vraie seulement pour un nid achevé', () => {
    expect(met('acheve', 'absent')).toBe(false);
    expect(met('acheve', 'construction')).toBe(false);
    expect(met('acheve', 'acheve')).toBe(true);
    expect(met('acheve', 'abandonne')).toBe(false);
  });

  it('un état visé inconnu n’est jamais atteint', () => {
    for (const phase of ['abandonne', 'absent', '', 'ACHEVE', undefined, Number.NaN, 2]) {
      expect(met(phase, 'acheve'), String(phase)).toBe(false);
      expect(nestAtLeast('acheve', phase as 'acheve'), String(phase)).toBe(false);
    }
  });

  it('ne lit que le nid, pas la température ni la nourriture', () => {
    const others: ScenarioFacts = { ...facts, temperature: 28, heater: 28, foodDropped: 100 };
    const condition: ScenarioCondition = { kind: 'bubble-nest-at-least', phase: 'construction' };
    expect(conditionMet(condition, progress, others)).toBe(false);
  });

  it('fait `bubbleNest` : état de `World.bubbleNest`, `absent` quand il manque', () => {
    const world = cloneWorld(scenarioStartWorld(BUBBLE_NEST_SCENARIO));
    expect(scenarioFacts(world).bubbleNest).toBe('absent');
    const nest: BubbleNest = {
      builder: world.entities[0].id,
      x: 0,
      z: 0,
      phase: 'construction',
      buildSeconds: 60,
      built: 10,
      since: 0,
    };
    for (const phase of ['construction', 'acheve', 'abandonne'] as const) {
      world.bubbleNest = { ...nest, phase };
      expect(scenarioFacts(world).bubbleNest).toBe(phase);
    }
  });

  it('bornes : seuls `construction` et `acheve` sont des états visés', () => {
    expect(NEST_GOALS).toEqual(['construction', 'acheve']);
    for (const phase of NEST_GOALS) {
      expect(isNestGoal(phase)).toBe(true);
      const condition: ScenarioCondition = { kind: 'bubble-nest-at-least', phase };
      expect(unreachable(condition)).toBeNull();
    }
    for (const phase of ['abandonne', 'absent', '', null, undefined, Number.NaN, Infinity]) {
      expect(isNestGoal(phase), String(phase)).toBe(false);
      const condition = { kind: 'bubble-nest-at-least', phase } as ScenarioCondition;
      expect(unreachable(condition), String(phase)).toContain('état de nid');
    }
  });
});
