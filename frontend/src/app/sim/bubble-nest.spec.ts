// @vitest-environment node
import {
  NEST_ABANDON_CELSIUS,
  NEST_ABANDON_HEALTH,
  NEST_ABANDON_HUNGER,
  NEST_BUBBLES,
  NEST_DISSOLVE_SECONDS,
  NEST_FED_HUNGER,
  NEST_MAX_BUILD_SECONDS,
  NEST_MIN_BUILD_SECONDS,
  NEST_MIN_HEALTH,
  NEST_WARM_CELSIUS,
  bubbleNestState,
  isNestBuilder,
  nestBubbleCount,
  nestBuildSeconds,
  nestConditions,
  nextBubbleNest,
  type BubbleNest,
  type NestAnimal,
  type NestStep,
} from './bubble-nest';

const MALE: NestAnimal = { id: 4, species: 'gourami', hunger: 0.2, health: 1 };
const WARM = { temperature: 26 };

function step(over: Partial<NestStep> = {}): NestStep {
  return { seed: 42, time: 10, dt: 1, conditions: 'favorable', ...over };
}

function nest(over: Partial<BubbleNest> = {}): BubbleNest {
  return {
    builder: 4,
    x: 0.1,
    z: -0.05,
    phase: 'construction',
    buildSeconds: 100,
    built: 0,
    since: 0,
    ...over,
  };
}

describe('nid de bulles : bâtisseur', () => {
  it('seul un gourami nain adulte d’identifiant pair est un bâtisseur', () => {
    expect(isNestBuilder(MALE)).toBe(true);
    expect(isNestBuilder({ ...MALE, id: 0 })).toBe(true);
    expect(isNestBuilder({ ...MALE, id: 5 })).toBe(false);
    expect(isNestBuilder({ ...MALE, growth: 10 })).toBe(false);
    expect(isNestBuilder({ ...MALE, species: 'miel' })).toBe(false);
    expect(isNestBuilder({ ...MALE, species: 'neon' })).toBe(false);
    expect(isNestBuilder({ ...MALE, id: 2.5 })).toBe(false);
  });
});

describe('nid de bulles : conditions', () => {
  it('favorables : mâle adulte nourri, en santé, eau chaude, courant coupé ou doux', () => {
    expect(nestConditions(MALE, WARM, 'coupe')).toBe('favorable');
    expect(nestConditions(MALE, WARM, 'doux')).toBe('favorable');
  });

  it('jamais sans mâle adulte ni avec un courant fort', () => {
    expect(nestConditions(undefined, WARM, 'coupe')).toBe('defavorable');
    expect(nestConditions({ ...MALE, id: 3 }, WARM, 'coupe')).toBe('defavorable');
    expect(nestConditions({ ...MALE, growth: 0 }, WARM, 'coupe')).toBe('defavorable');
    expect(nestConditions(MALE, WARM, 'fort')).toBe('defavorable');
  });

  it('bornes de la faim : favorable jusqu’au seuil inclus, tenable ensuite, défavorable au seuil d’abandon', () => {
    expect(nestConditions({ ...MALE, hunger: 0 }, WARM, 'coupe')).toBe('favorable');
    expect(nestConditions({ ...MALE, hunger: NEST_FED_HUNGER }, WARM, 'coupe')).toBe('favorable');
    expect(nestConditions({ ...MALE, hunger: NEST_FED_HUNGER + 0.01 }, WARM, 'coupe')).toBe(
      'tenable',
    );
    expect(nestConditions({ ...MALE, hunger: NEST_ABANDON_HUNGER - 1e-9 }, WARM, 'coupe')).toBe(
      'tenable',
    );
    expect(nestConditions({ ...MALE, hunger: NEST_ABANDON_HUNGER }, WARM, 'coupe')).toBe(
      'defavorable',
    );
    expect(nestConditions({ ...MALE, hunger: 1 }, WARM, 'coupe')).toBe('defavorable');
    expect(nestConditions({ ...MALE, hunger: Number.NaN }, WARM, 'coupe')).toBe('defavorable');
  });

  it('bornes de la santé', () => {
    expect(nestConditions({ ...MALE, health: NEST_MIN_HEALTH }, WARM, 'coupe')).toBe('favorable');
    expect(nestConditions({ ...MALE, health: NEST_MIN_HEALTH - 0.01 }, WARM, 'coupe')).toBe(
      'tenable',
    );
    expect(nestConditions({ ...MALE, health: NEST_ABANDON_HEALTH }, WARM, 'coupe')).toBe('tenable');
    expect(nestConditions({ ...MALE, health: NEST_ABANDON_HEALTH - 0.01 }, WARM, 'coupe')).toBe(
      'defavorable',
    );
  });

  it('bornes de la température : eau chaude pour construire, tiède pour garder', () => {
    const at = (temperature: number) => nestConditions(MALE, { temperature }, 'coupe');
    expect(at(NEST_WARM_CELSIUS)).toBe('favorable');
    expect(at(NEST_WARM_CELSIUS - 0.1)).toBe('tenable');
    expect(at(NEST_ABANDON_CELSIUS)).toBe('tenable');
    expect(at(NEST_ABANDON_CELSIUS - 0.1)).toBe('defavorable');
    expect(at(24)).toBe('tenable'); // eau du bac tropical par défaut : rien ne commence
    expect(at(Number.NaN)).toBe('defavorable');
  });
});

describe('nid de bulles : durée de construction', () => {
  it('entre une et trois minutes, propre à la graine et au bâtisseur, déterministe', () => {
    for (const seed of [0, 1, 42, 0xffffffff]) {
      for (const builder of [0, 2, 4, 1000]) {
        const seconds = nestBuildSeconds(seed, builder);
        expect(seconds).toBeGreaterThanOrEqual(NEST_MIN_BUILD_SECONDS);
        expect(seconds).toBeLessThan(NEST_MAX_BUILD_SECONDS);
        expect(nestBuildSeconds(seed, builder)).toBe(seconds);
      }
    }
    expect(nestBuildSeconds(42, 2)).not.toBe(nestBuildSeconds(42, 4));
    expect(nestBuildSeconds(1, 2)).not.toBe(nestBuildSeconds(2, 2));
  });
});

describe('nid de bulles : transitions', () => {
  it('absent → en construction sous le candidat, aux conditions favorables seulement', () => {
    const candidate = { id: 4, x: 0.1, z: 0.2 };
    const started = nextBubbleNest(undefined, step({ candidate, time: 7 }));
    expect(started).toEqual({
      builder: 4,
      x: 0.1,
      z: 0.2,
      phase: 'construction',
      buildSeconds: nestBuildSeconds(42, 4),
      built: 0,
      since: 7,
    });
    expect(bubbleNestState(started)).toBe('construction');
    expect(nextBubbleNest(undefined, step({ candidate, conditions: 'tenable' }))).toBeUndefined();
    expect(
      nextBubbleNest(undefined, step({ candidate, conditions: 'defavorable' })),
    ).toBeUndefined();
    expect(nextBubbleNest(undefined, step())).toBeUndefined();
    expect(bubbleNestState(undefined)).toBe('absent');
  });

  it('en construction : avance aux conditions favorables, attend aux conditions tenables', () => {
    const building = nest({ built: 10 });
    expect(nextBubbleNest(building, step({ dt: 2 }))).toEqual({ ...building, built: 12 });
    expect(nextBubbleNest(building, step({ conditions: 'tenable' }))).toBe(building);
  });

  it('en construction → achevé quand la durée est atteinte, sans la dépasser (gros pas)', () => {
    const building = nest({ built: 99 });
    expect(nextBubbleNest(building, step({ dt: 1, time: 50 }))).toEqual({
      ...building,
      phase: 'acheve',
      built: 100,
      since: 50,
    });
    const big = nextBubbleNest(nest(), step({ dt: 600, time: 600 }));
    expect(bubbleNestState(big)).toBe('acheve');
    expect(big?.built).toBe(100);
  });

  it('en construction → abandonné aux conditions défavorables', () => {
    const building = nest({ built: 40 });
    expect(nextBubbleNest(building, step({ conditions: 'defavorable', time: 33 }))).toEqual({
      ...building,
      phase: 'abandonne',
      since: 33,
    });
  });

  it('achevé : tient aux conditions favorables ou tenables, abandonné sinon', () => {
    const done = nest({ phase: 'acheve', built: 100, since: 20 });
    expect(nextBubbleNest(done, step())).toBe(done);
    expect(nextBubbleNest(done, step({ conditions: 'tenable' }))).toBe(done);
    expect(nextBubbleNest(done, step({ conditions: 'defavorable', time: 90 }))).toEqual({
      ...done,
      phase: 'abandonne',
      since: 90,
    });
  });

  it('abandonné : se défait, puis absent après la durée, quelles que soient les conditions', () => {
    const left = nest({ phase: 'abandonne', built: 50, since: 100 });
    const before = 100 + NEST_DISSOLVE_SECONDS - 0.01;
    expect(nextBubbleNest(left, step({ time: before }))).toBe(left);
    expect(nextBubbleNest(left, step({ time: 100 + NEST_DISSOLVE_SECONDS }))).toBeUndefined();
    expect(
      nextBubbleNest(left, step({ time: 100 + NEST_DISSOLVE_SECONDS, conditions: 'defavorable' })),
    ).toBeUndefined();
  });
});

describe('nid de bulles : bulles visibles', () => {
  it('aucune sans nid, au moins une dès le début, toutes une fois achevé', () => {
    expect(nestBubbleCount(undefined, 0)).toBe(0);
    expect(nestBubbleCount(nest(), 0)).toBe(1);
    expect(nestBubbleCount(nest({ built: 50 }), 0)).toBe(Math.ceil(NEST_BUBBLES / 2));
    expect(nestBubbleCount(nest({ built: 100 }), 0)).toBe(NEST_BUBBLES);
    expect(nestBubbleCount(nest({ phase: 'acheve', built: 100 }), 1e6)).toBe(NEST_BUBBLES);
  });

  it('décroissent pendant que le nid abandonné se défait', () => {
    const left = nest({ phase: 'abandonne', built: 100, since: 10 });
    expect(nestBubbleCount(left, 10)).toBe(NEST_BUBBLES);
    const half = nestBubbleCount(left, 10 + NEST_DISSOLVE_SECONDS / 2);
    expect(half).toBeLessThan(NEST_BUBBLES);
    expect(half).toBeGreaterThan(0);
    expect(nestBubbleCount(left, 10 + NEST_DISSOLVE_SECONDS)).toBe(0);
  });
});
