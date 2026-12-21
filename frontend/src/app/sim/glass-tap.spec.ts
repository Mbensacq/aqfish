// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { SIM_DT } from './constants';
import {
  FLEE_MAX_SECONDS,
  FLEE_MIN_SECONDS,
  TAP_HEALTH_LOSS_RATE,
  TAP_RADIUS,
  TAP_STRESS_WINDOW,
  fleeGlassTapInPlace,
  glassTapActive,
  glassTapResponse,
  recentTaps,
  stressGlassTapInPlace,
  tapGlass,
  tapStressed,
  type GlassTapState,
} from './glass-tap';
import { HEALTH_FLOOR } from './health-scale';
import { SPECIES } from './species';
import { advance, createDefaultWorld, frontGlassCenter, tapWorldGlassInPlace } from './world';
import type { MutableWorld } from './world-types';

const TAP = { x: 0, y: 0.1, z: 0.2 };

function at(species: 'neon' | 'gourami' | 'rasbora' | 'guppy' | 'axolotl', d: number) {
  return { id: 1, species, x: TAP.x, y: TAP.y, z: TAP.z - d };
}

function tapsAt(times: readonly number[]): GlassTapState | undefined {
  let state: GlassTapState | undefined;
  for (const time of times) {
    state = tapGlass(state, [], TAP, time);
  }
  return state;
}

describe('glassTapResponse : intensité du sursaut (#905)', () => {
  it('au point d’impact, l’intensité vaut la sensibilité de l’espèce', () => {
    expect(glassTapResponse(at('neon', 0), TAP)).toBe(1);
    expect(glassTapResponse(at('gourami', 0), TAP)).toBeCloseTo(0.4, 12);
  });

  it('décroît avec la distance', () => {
    const near = glassTapResponse(at('neon', 0.05), TAP);
    const far = glassTapResponse(at('neon', 0.15), TAP);
    expect(near).toBeGreaterThan(far);
    expect(far).toBeGreaterThan(0);
  });

  it('est nulle au rayon et au-delà', () => {
    expect(glassTapResponse(at('neon', TAP_RADIUS), TAP)).toBe(0);
    expect(glassTapResponse(at('neon', TAP_RADIUS * 3), TAP)).toBe(0);
  });

  it('les espèces craintives sursautent plus que les curieuses', () => {
    const d = 0.1;
    expect(glassTapResponse(at('rasbora', d), TAP)).toBeGreaterThan(
      glassTapResponse(at('guppy', d), TAP),
    );
    expect(glassTapResponse(at('guppy', d), TAP)).toBeGreaterThan(
      glassTapResponse(at('gourami', d), TAP),
    );
  });

  it('un marcheur du fond ne sursaute pas', () => {
    expect(glassTapResponse(at('axolotl', 0), TAP)).toBe(0);
  });

  it('une position ou un point d’impact non fini donne 0', () => {
    expect(glassTapResponse({ ...at('neon', 0), x: Number.NaN }, TAP)).toBe(0);
    expect(glassTapResponse(at('neon', 0), { ...TAP, z: Infinity })).toBe(0);
  });
});

describe('tapGlass : état après un tapotement', () => {
  it('bac vide : aucun sursaut, le tapotement est compté', () => {
    const state = tapGlass(undefined, [], TAP, 3);
    expect(state?.startled).toEqual([]);
    expect(state?.recent).toEqual([3]);
  });

  it('fuite de 1 à 2 s selon l’intensité, seulement pour les animaux dans le rayon', () => {
    const state = tapGlass(
      undefined,
      [at('neon', 0), { ...at('neon', 0.1), id: 2 }, { ...at('neon', 1), id: 3 }],
      TAP,
      0,
    );
    expect(state?.startled.map((s) => s.id)).toEqual([1, 2]);
    expect(state?.startled[0].seconds).toBe(FLEE_MAX_SECONDS);
    expect(state?.startled[1].seconds).toBeGreaterThan(FLEE_MIN_SECONDS);
    expect(state?.startled[1].seconds).toBeLessThan(FLEE_MAX_SECONDS);
  });

  it('un point ou un temps non fini laisse l’état tel quel', () => {
    const previous = tapsAt([1]);
    expect(tapGlass(previous, [], { ...TAP, y: Number.NaN }, 2)).toBe(previous);
    expect(tapGlass(undefined, [], TAP, Infinity)).toBeUndefined();
  });

  it('oublie les tapotements plus vieux que la fenêtre', () => {
    expect(tapsAt([0, 1, 1 + TAP_STRESS_WINDOW])?.recent).toEqual([1 + TAP_STRESS_WINDOW]);
  });
});

describe('stress des tapotements répétés (borne incluse)', () => {
  it('5 tapotements en 10 s : aucun stress', () => {
    const state = tapsAt([0, 1, 2, 3, 4]);
    expect(recentTaps(state, 4)).toBe(5);
    expect(tapStressed(state, 4)).toBe(false);
  });

  it('6 tapotements en 10 s : stress', () => {
    expect(tapStressed(tapsAt([0, 1, 2, 3, 4, 9.5]), 9.5)).toBe(true);
  });

  it('6 tapotements étalés sur plus de 10 s : aucun stress', () => {
    expect(tapStressed(tapsAt([0, 2, 4, 6, 8, 10]), 10)).toBe(false);
  });

  it('sans état : aucun stress', () => {
    expect(recentTaps(undefined, 0)).toBe(0);
  });

  it('sous stress, la santé des nageurs baisse légèrement, sans passer sous le plancher', () => {
    const state = tapsAt([0, 1, 2, 3, 4, 5]);
    const fish = { species: 'neon' as const, health: 1 };
    const low = { species: 'neon' as const, health: HEALTH_FLOOR };
    const walker = { species: 'axolotl' as const, health: 1 };
    stressGlassTapInPlace([fish, low, walker], state, 5, 1);
    expect(fish.health).toBeCloseTo(1 - TAP_HEALTH_LOSS_RATE, 12);
    expect(low.health).toBe(HEALTH_FLOOR);
    expect(walker.health).toBe(1);
  });

  it('sans stress, la santé ne change pas', () => {
    const fish = { species: 'neon' as const, health: 0.8 };
    stressGlassTapInPlace([fish], tapsAt([0, 1, 2, 3, 4]), 4, 1);
    expect(fish.health).toBe(0.8);
  });

  it('l’état n’agit plus après la fenêtre de stress', () => {
    const state = tapsAt([0]) as GlassTapState;
    expect(glassTapActive(state, TAP_STRESS_WINDOW - 0.01)).toBe(true);
    expect(glassTapActive(state, TAP_STRESS_WINDOW)).toBe(false);
  });
});

describe('fleeGlassTapInPlace : fuite d’un nageur', () => {
  const def = SPECIES.neon;

  function startled(seconds = 0) {
    const fish = { ...at('neon', 0.05), yaw: Math.PI / 4, speed: def.cruiseSpeed };
    const state = tapGlass(undefined, [fish], TAP, 0);
    return { fish, state, time: seconds };
  }

  it('vire vers l’opposé du point d’impact et accélère', () => {
    const { fish, state } = startled();
    expect(fleeGlassTapInPlace(fish, state, 0.1, SIM_DT)).toBe(true);
    // Point d'impact en z + : le cap de fuite est −π/2, atteint en virant depuis +π/4.
    expect(fish.yaw).toBeLessThan(Math.PI / 4);
    expect(fish.speed).toBeGreaterThan(def.cruiseSpeed);
    expect(fish.speed).toBeLessThanOrEqual(def.maxSpeed);
  });

  it('sans effet après la durée de la fuite', () => {
    const { fish, state } = startled();
    expect(fleeGlassTapInPlace(fish, state, FLEE_MAX_SECONDS, SIM_DT)).toBe(false);
    expect(fish.yaw).toBe(Math.PI / 4);
  });

  it('sans effet sans tapotement ni sursaut', () => {
    const fish = { ...at('neon', 1), yaw: 0, speed: def.cruiseSpeed };
    expect(fleeGlassTapInPlace(fish, undefined, 0, SIM_DT)).toBe(false);
    expect(fleeGlassTapInPlace(fish, tapGlass(undefined, [fish], TAP, 0), 0.1, SIM_DT)).toBe(false);
    expect(fish.speed).toBe(def.cruiseSpeed);
  });
});

describe('tapotement dans le monde', () => {
  function tankWithNeonAtGlass(): MutableWorld {
    const world = createDefaultWorld(7, 'tropical') as MutableWorld;
    const tap = frontGlassCenter(world);
    const neon = world.entities.find((e) => e.species === 'neon');
    if (neon === undefined) {
      throw new Error('le bac tropical par défaut doit avoir des néons');
    }
    Object.assign(neon, { x: tap.x, y: tap.y, z: tap.z - 0.06, yaw: 0 });
    return world;
  }

  function distanceToTap(world: MutableWorld, id: number): number {
    const tap = frontGlassCenter(world);
    const e = world.entities.find((f) => f.id === id)!;
    return Math.hypot(e.x - tap.x, e.z - tap.z);
  }

  it('le néon près de la vitre s’écarte, puis l’état disparaît', () => {
    const tapped = tankWithNeonAtGlass();
    const calm = structuredClone(tapped);
    const id = tapped.entities.find((e) => e.species === 'neon')!.id;
    expect(tapWorldGlassInPlace(tapped, frontGlassCenter(tapped))).toBeGreaterThan(0);
    const steps = Math.round(1.5 / SIM_DT);
    const fled = advance(tapped, steps) as MutableWorld;
    const stayed = advance(calm, steps) as MutableWorld;
    expect(distanceToTap(fled, id)).toBeGreaterThan(distanceToTap(stayed, id) + 0.02);
    const later = advance(fled, Math.round(TAP_STRESS_WINDOW / SIM_DT));
    expect(later.glassTap).toBeUndefined();
  }, 30_000);

  it('la fuite finie, le néon reprend sa nage : plus aucun sursaut en cours', () => {
    const world = tankWithNeonAtGlass();
    tapWorldGlassInPlace(world, frontGlassCenter(world));
    const after = advance(world, Math.round(FLEE_MAX_SECONDS / SIM_DT) + 1) as MutableWorld;
    const neon = after.entities.find((e) => e.species === 'neon')!;
    const copy = { ...neon };
    expect(fleeGlassTapInPlace(copy, after.glassTap, after.time, SIM_DT)).toBe(false);
  });

  it('bac vide : le tapotement ne fait sursauter personne', () => {
    const world = createDefaultWorld(7, 'tropical') as MutableWorld;
    world.entities = [];
    expect(tapWorldGlassInPlace(world, frontGlassCenter(world))).toBe(0);
    expect(world.glassTap?.recent).toEqual([0]);
  });

  it('le bassin n’a pas de vitre : aucun effet', () => {
    const world = createDefaultWorld(7, 'bassin') as MutableWorld;
    expect(tapWorldGlassInPlace(world, frontGlassCenter(world))).toBe(0);
    expect(world.glassTap).toBeUndefined();
  });

  it('sans tapotement, aucun état n’apparaît', () => {
    expect(advance(createDefaultWorld(7, 'tropical'), 120).glassTap).toBeUndefined();
  });
});
