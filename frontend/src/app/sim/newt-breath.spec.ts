import { describe, expect, it } from 'vitest';

import { groundHeight, type WalkerGround } from './axolotl';
import { GULP_MIN_GAP, gillBubbleRise, gulpAt, NEWT_GULP_TIMING } from './axolotl-gulp';
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { environmentWater, PALUDARIUM } from './environment';
import { frogModeOf, isOnLand, restHeight, stepFrog } from './frog';
import { breathLift, breathWeight, SNOUT_OUT, type BreathPlace } from './newt-breath';
import { GRENOUILLE, TRITON } from './species';
import type { Fish, SwimBounds } from './swimmer';
import { advanceInPlace, boundsFor, cloneWorld, createWorld } from './world';
import type { MutableWorld } from './world-types';

/** Le triton monte respirer en surface (#1393). */

const PARAMS = TRITON.amphibian!;
const WATER = environmentWater('paludarium');
const BOUNDS = boundsFor('triton', 'paludarium');
const GROUND: WalkerGround = { water: WATER, terrain: PALUDARIUM.terrain };
const SURFACE = WATER.maxY;
const HALF = TRITON.bodyLength / 2;
const SEED = 42;
const QUIET = { foodInTank: false, rest: 0 };
const GESTURE = NEWT_GULP_TIMING.rise + NEWT_GULP_TIMING.mouth + NEWT_GULP_TIMING.dive;

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const snout = (fish: Fish) => fish.y + HALF * Math.sin(fish.pitch);

function newtWorld(seed: number, count: number): MutableWorld {
  return cloneWorld(
    createWorld(seed, [{ species: 'triton', count }], [], [], 'paludarium'),
  ) as MutableWorld;
}

/** Triton 0 à la nage au large, à plat. */
function swimmingNewt(species: 'triton' | 'grenouille' = 'triton'): Mutable<Fish> {
  const world = createWorld(SEED, [{ species, count: 1 }], [], [], 'paludarium');
  const fish = { ...world.entities[0] } as Mutable<Fish>;
  const params = (species === 'triton' ? TRITON : GRENOUILLE).amphibian!;
  fish.x = 0.3;
  fish.z = 0;
  fish.y = restHeight(fish.x, fish.z, params, GROUND);
  fish.pitch = 0;
  fish.ascent = 0;
  return fish;
}

/** Premier début de montée du triton 0 pendant lequel il veut rester dans l'eau. */
function firstStart(): number {
  const fish = swimmingNewt();
  const mode = (time: number) => frogModeOf(fish, SEED, time, GROUND);
  for (let k = 1; ; k++) {
    const time = k * SIM_DT;
    const moment = gulpAt(fish, SEED, time, QUIET);
    if (moment.stage === 'montee' && moment.elapsed < SIM_DT) {
      if (mode(time) === 'nage' && mode(time + GESTURE) === 'nage') {
        return time - moment.elapsed;
      }
    }
  }
}

const START = firstStart();

/** Fait nager `fish` de `from` à `until` ; `check` à chaque pas. */
function swim(
  fish: Mutable<Fish>,
  from: number,
  until: number,
  options: { foodInTank?: (time: number) => boolean; bounds?: SwimBounds } = {},
  check: (time: number) => void = () => undefined,
): void {
  for (let time = from; time <= until; time += SIM_DT) {
    const foodInTank = options.foodInTank?.(time) ?? false;
    stepFrog(fish, SIM_DT, SEED, time, options.bounds ?? BOUNDS, GROUND, { foodInTank });
    check(time);
  }
}

describe('triton : montée pour respirer (#1393)', () => {
  it('sort le bout du museau 1 à 2 s, puis revient à plat à sa profondeur de nage', () => {
    const fish = swimmingNewt();
    const rest = fish.y;
    let out = 0;
    let top = 0;
    swim(fish, START - 1, START + GESTURE + 0.5, {}, () => {
      out += snout(fish) >= SURFACE ? SIM_DT : 0;
      top = Math.max(top, snout(fish) - SURFACE);
      expect(fish.pitch).toBeLessThanOrEqual(TRITON.maxPitch);
      expect(Math.abs(fish.pitch - fish.ppitch)).toBeLessThanOrEqual(SIM_DT + 1e-9);
      expect(Math.abs(fish.y - fish.py)).toBeLessThan(0.001);
    });
    expect(out).toBeGreaterThanOrEqual(1);
    expect(out).toBeLessThanOrEqual(2);
    expect(top).toBeCloseTo(SNOUT_OUT, 6);
    expect(fish.y).toBe(rest);
    expect(fish.pitch).toBe(0);
  });

  it('sur plusieurs jours simulés : montées espacées de 2 min au moins, seulement dans l’eau', () => {
    const contacts = new Map<number, number[]>();
    const wasOut = new Map<number, boolean>();
    for (const seed of [1, SEED]) {
      const world = newtWorld(seed, 3);
      const steps = Math.round((3 * DEFAULT_DAY_LENGTH_SECONDS) / SIM_DT);
      for (let k = 0; k < steps; k++) {
        advanceInPlace(world, 1);
        for (const fish of world.entities) {
          const key = seed * 100 + fish.id;
          const inWater = fish.ascent <= 0 && !isOnLand(fish.x, fish.z, GROUND);
          const isOut = inWater && snout(fish) >= SURFACE && fish.pitch > 0.4;
          if (isOut && wasOut.get(key) !== true) {
            contacts.set(key, [...(contacts.get(key) ?? []), world.time]);
          }
          wasOut.set(key, isOut);
          if (!inWater) {
            expect(fish.pitch).toBeLessThan(0.2);
          }
        }
      }
    }
    // Chacun des six tritons respire au moins une fois, sans jamais recommencer aussitôt.
    expect(contacts.size).toBe(6);
    for (const times of contacts.values()) {
      expect(times.length).toBeLessThanOrEqual(15);
      for (let i = 1; i < times.length; i++) {
        expect(times[i] - times[i - 1]).toBeGreaterThanOrEqual(GULP_MIN_GAP - 1);
      }
    }
  }, 120_000);

  it('trajectoire vue de dessus inchangée : seules la hauteur et l’inclinaison diffèrent', () => {
    const [breathing, kept] = [swimmingNewt(), swimmingNewt()];
    swim(breathing, START - 1, START + GESTURE);
    swim(kept, START - 1, START + GESTURE, { foodInTank: () => true });
    expect([breathing.x, breathing.z, breathing.yaw]).toEqual([kept.x, kept.z, kept.yaw]);
    expect(breathing.rng).toBe(kept.rng);
  });

  it('à terre au moment prévu : il ne monte pas', () => {
    const fish = swimmingNewt();
    fish.x = -0.3;
    fish.y = restHeight(fish.x, fish.z, PARAMS, GROUND);
    swim(fish, START - 0.5, START + NEWT_GULP_TIMING.rise + 0.4, {}, () => {
      expect(isOnLand(fish.x, fish.z, GROUND)).toBe(true);
      expect(fish.pitch).toBeLessThan(0.2);
    });
  });

  it('pendant un repas : il reste à sa profondeur de nage', () => {
    const fish = swimmingNewt();
    swim(fish, START - 1, START + GESTURE, { foodInTank: () => true }, () => {
      expect(fish.y).toBeCloseTo(SURFACE - PARAMS.floatDepth, 9);
      expect(fish.pitch).toBe(0);
    });
  });

  it('repas servi en pleine montée : il redescend sans à-coup et ne remonte pas ensuite', () => {
    const fish = swimmingNewt();
    const served = START + NEWT_GULP_TIMING.rise;
    const foodInTank = (time: number) => time >= served && time < served + 1;
    swim(fish, START - 1, START + GESTURE, { foodInTank }, (time) => {
      expect(Math.abs(fish.y - fish.py)).toBeLessThan(0.001);
      if (time >= served + 0.6) {
        expect(fish.y).toBeCloseTo(SURFACE - PARAMS.floatDepth, 9);
        expect(fish.pitch).toBe(0);
      }
    });
  });

  it('sans surface libre au-dessus de lui (plafond sous la hauteur visée) : il ne monte pas', () => {
    const fish = swimmingNewt();
    const lid = SURFACE - PARAMS.floatDepth + 0.001;
    const bounds = { ...BOUNDS, hard: { ...BOUNDS.hard, maxY: lid } };
    swim(fish, START - 1, START + GESTURE, { bounds }, () => {
      expect(fish.pitch).toBe(0);
      expect(snout(fish)).toBeLessThan(SURFACE);
    });
  });

  it('eau trop peu profonde pour se cabrer, montée manquée : avancement nul', () => {
    const fish = swimmingNewt();
    const place: BreathPlace = {
      rest: fish.y,
      floor: groundHeight(fish.x, fish.z, GROUND),
      surface: SURFACE,
      ceiling: BOUNDS.hard.maxY,
    };
    const gulping = START + NEWT_GULP_TIMING.rise + 0.4;
    expect(breathWeight(fish, SEED, gulping, 0.003, place)).toBe(1);
    expect(breathWeight(fish, SEED, gulping, 0, place)).toBe(0);
    expect(breathWeight(fish, SEED, gulping, 0.003, { ...place, floor: fish.y - 0.01 })).toBe(0);
    expect(breathWeight(fish, SEED, START - 1, 0.003, place)).toBe(0);
  });

  it('déterministe ; la grenouille ne monte jamais ; pas de bulle aux branchies', () => {
    const [a, b] = [swimmingNewt(), swimmingNewt()];
    swim(a, START - 1, START + 3);
    swim(b, START - 1, START + 3);
    expect(b).toEqual(a);

    const frog = swimmingNewt('grenouille');
    expect(breathLift(frog, frog.y - 0.01)).toBe(0);
    expect(gulpAt(frog, SEED, START + 1, QUIET).stage).toBe('aucune');

    const dive = START + NEWT_GULP_TIMING.rise + NEWT_GULP_TIMING.mouth + 0.5;
    expect(gillBubbleRise(a, SEED, dive, SURFACE, HALF)).toBe(-1);
  });
});
