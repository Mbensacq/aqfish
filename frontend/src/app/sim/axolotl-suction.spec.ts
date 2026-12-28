import { describe, expect, it } from 'vitest';

import {
  SUCTION_CLEARANCE,
  SUCTION_HEIGHT,
  SUCTION_REACH,
  SUCTION_REST_SECONDS,
  SUCTION_SECONDS,
  suctionApproachInto,
  suctionFeedInPlace,
  suctionPose,
  type SuctionApproach,
  type SuctionEater,
  type SuctionPlace,
} from './axolotl-suction';
import { HUNGRY_THRESHOLD, PELLET_SATIATION } from './feeding';
import { landingAge, type FoodPellet } from './food';
import { axolotlMeal } from './testing/axolotl-meal';
import { DIET_MATCH_SATIATION } from './food-kind';
import { parseWorld, serializeWorld } from './save';
import { AXOLOTL } from './species';
import { boundsFor, cloneWorld, createDefaultWorld } from './world';

const { hard } = boundsFor('axolotl', 'eaufroide');
const OPEN: SuctionPlace = { hard, obstacles: [], clearance: Number.POSITIVE_INFINITY };
/** Repas simulés au pas fin : la couverture en CI les ralentit de cinq fois (docs/PIEGES.md). */
const MEAL_TIMEOUT_MS = 60_000;
const HALF = AXOLOTL.bodyLength / 2;
const REST_Y = hard.minY - AXOLOTL.walker!.clearance + 0.002;

/** Pastille posée en (x, z), ou encore en chute (`landed` faux). */
function pellet(x: number, z: number, landed = true, id = 0): FoodPellet {
  const base: FoodPellet = {
    id,
    x,
    y: REST_Y,
    z,
    vy: 0,
    age: 0,
    floatY: 0.4,
    floatTime: 2,
    restY: REST_Y,
    kind: 'granules-coulants',
  };
  return { ...base, age: landed ? landingAge(base) : 0 };
}

/** Axolotl posé au milieu du bac, tourné vers +X. */
function axolotl(over: Partial<SuctionEater> = {}): SuctionEater {
  return { species: 'axolotl', x: 0, y: hard.minY, z: 0, yaw: 0, hunger: 0.8, ...over };
}

function approach(
  animal: SuctionEater,
  food: readonly FoodPellet[],
  place = OPEN,
): SuctionApproach | null {
  return suctionApproachInto(animal, food, place, { heading: null, speed: 0, above: false });
}

describe('approche d’une pastille au fond (#1395)', () => {
  it('affamé : cap sur la pastille posée la plus proche, à la vitesse de croisière', () => {
    const goal = approach(axolotl(), [pellet(0.3, 0), pellet(0.2, 0.02)])!;
    expect(goal.heading).toBeCloseTo(Math.atan2(0.02, 0.2), 12);
    expect(goal.speed).toBe(AXOLOTL.cruiseSpeed);
  });

  it('rassasié, sans nourriture, pastille en chute ou autre espèce : rien', () => {
    const food = [pellet(0.2, 0)];
    expect(approach(axolotl({ hunger: HUNGRY_THRESHOLD - 0.01 }), food)).toBeNull();
    expect(approach(axolotl({ hunger: HUNGRY_THRESHOLD }), food)).not.toBeNull();
    expect(approach(axolotl(), [])).toBeNull();
    expect(approach(axolotl(), [pellet(0.2, 0, false)])).toBeNull();
    expect(approach(axolotl({ species: 'cerise' }), food)).toBeNull();
  });

  it('hors d’atteinte : trop loin, collée à la vitre ou perchée', () => {
    const far = AXOLOTL.feeding.perceptionRadius;
    expect(approach(axolotl({ x: hard.minX }), [pellet(hard.minX + far + 0.01, 0)])).toBeNull();
    expect(approach(axolotl(), [pellet(0, hard.maxZ + HALF + 0.005)])).toBeNull();
    expect(approach(axolotl(), [pellet(0, hard.maxZ + HALF - 0.005)])).not.toBeNull();
    const perched = { ...pellet(0.2, 0), y: hard.minY + SUCTION_HEIGHT + 0.01 };
    expect(approach(axolotl(), [perched])).toBeNull();
  });

  it('cachée derrière un obstacle : il le contourne ; entourée de toutes parts : rien', () => {
    const rock = {
      id: 0,
      shape: 'sphere',
      x: 0.12,
      y: hard.minY,
      z: 0,
      radius: 0.03,
    } as const;
    const goal = approach(axolotl(), [pellet(0.24, 0)], { ...OPEN, obstacles: [rock] })!;
    expect(Math.abs(goal.heading!)).toBeGreaterThan(0.2);
    const wall = { ...rock, x: 0.24, radius: 0.1 };
    expect(approach(axolotl(), [pellet(0.24, 0)], { ...OPEN, obstacles: [wall] })).toBeNull();
  });

  it('juste après une prise, il avale sur place, tout droit, même rassasié', () => {
    const goal = approach(axolotl({ hunger: 0, yaw: 0.7, suctionAt: 3 }), [pellet(-0.2, 0)])!;
    expect(goal).toEqual({ heading: 0.7, speed: AXOLOTL.minSpeed, above: false });
  });

  it('dos à la pastille il tourne presque sur place ; tout près il ralentit ; sous le ventre il avance', () => {
    expect(approach(axolotl({ yaw: Math.PI }), [pellet(0.2, 0)])!.speed).toBe(AXOLOTL.minSpeed);
    expect(approach(axolotl(), [pellet(HALF + 0.015, 0)])!.speed).toBe(AXOLOTL.walker!.walkSpeed);
    const under = approach(axolotl(), [pellet(0.01, 0)])!;
    expect(under.heading).toBeNull();
    expect(under.speed).toBe(AXOLOTL.cruiseSpeed);
  });
});

describe('pastille à la verticale du corps (#1422)', () => {
  it('du ventre au museau : oui ; plus loin, cachée ou en avalant : non', () => {
    for (const x of [0, 0.01, -HALF, HALF + SUCTION_REACH - 0.001]) {
      expect(approach(axolotl(), [pellet(x, 0)])!.above).toBe(true);
    }
    expect(approach(axolotl(), [pellet(HALF + SUCTION_REACH + 0.001, 0)])!.above).toBe(false);
    expect(approach(axolotl({ suctionAt: 3 }), [pellet(0, 0)])!.above).toBe(false);
    const rock = { id: 0, shape: 'sphere', x: 0.12, y: hard.minY, z: 0, radius: 0.03 } as const;
    const hidden = approach(axolotl(), [pellet(0.24, 0)], { ...OPEN, obstacles: [rock] })!;
    expect(hidden.above).toBe(false);
  });
});

describe('prise au museau (#1395)', () => {
  it('au museau : la pastille disparaît, la faim baisse, l’instant est noté', () => {
    const animal = axolotl();
    const food = [pellet(-0.2, 0, true, 1), pellet(HALF + SUCTION_REACH / 2, 0, true, 2)];
    expect(suctionFeedInPlace([animal], food, 12)).toBeGreaterThan(0);
    expect(food.map((p) => p.id)).toEqual([1]);
    expect(animal.hunger).toBeCloseTo(0.8 - PELLET_SATIATION, 12);
    expect(animal.suctionAt).toBe(12);
  });

  it('proies : son régime de carnivore, la faim baisse davantage', () => {
    const animal = axolotl();
    const fallen = { ...pellet(HALF, 0), kind: 'proies' } as const;
    const prey = { ...fallen, age: landingAge(fallen) };
    suctionFeedInPlace([animal], [prey], 0);
    expect(animal.hunger).toBeCloseTo(0.8 - DIET_MATCH_SATIATION, 12);
  });

  it('rien sous le ventre, hors de portée, en chute, trop haut, ni rassasié', () => {
    const missed: readonly [SuctionEater, FoodPellet][] = [
      [axolotl(), pellet(0, 0)],
      [axolotl(), pellet(HALF + SUCTION_REACH + 0.001, 0)],
      [axolotl(), pellet(HALF, 0, false)],
      [axolotl({ y: hard.minY + 0.1 }), pellet(HALF, 0)],
      [axolotl({ hunger: 0.1 }), pellet(HALF, 0)],
      [axolotl({ species: 'neon' }), pellet(HALF, 0)],
    ];
    for (const [animal, item] of missed) {
      const food = [item];
      expect(suctionFeedInPlace([animal], food, 1)).toBe(0);
      expect(food).toHaveLength(1);
      expect(animal.suctionAt).toBeUndefined();
    }
  });

  it('deux axolotls face à une seule pastille : le premier la mange, l’autre garde sa faim', () => {
    const first = axolotl();
    const second = axolotl({ x: 2 * HALF, yaw: Math.PI });
    const food = [pellet(HALF, 0)];
    suctionFeedInPlace([first, second], food, 3);
    expect(food).toHaveLength(0);
    expect(first.hunger).toBeLessThan(0.8);
    expect(second.hunger).toBe(0.8);
    expect(second.suctionAt).toBeUndefined();
  });

  it('il avale avant la prise suivante, puis l’instant est oublié', () => {
    const animal = axolotl({ hunger: 1 });
    const food = [pellet(HALF, 0, true, 1), pellet(HALF, 0, true, 2)];
    suctionFeedInPlace([animal], food, 5);
    suctionFeedInPlace([animal], food, 5 + SUCTION_REST_SECONDS / 2);
    expect(food).toHaveLength(1);
    suctionFeedInPlace([animal], food, 5 + SUCTION_REST_SECONDS);
    expect(food).toHaveLength(0);
    suctionFeedInPlace([animal], food, 7 + SUCTION_REST_SECONDS);
    expect('suctionAt' in animal).toBe(false);
  });
});

describe('pose de l’aspiration (#1395)', () => {
  it('bouche ouverte 0,2 à 0,4 s, grande dès la prise, refermée ensuite', () => {
    expect(SUCTION_SECONDS).toBeGreaterThanOrEqual(0.2);
    expect(SUCTION_SECONDS).toBeLessThanOrEqual(0.4);
    const fish = { suctionAt: 10 };
    expect(suctionPose(fish, 10)).toBe(1);
    expect(suctionPose(fish, 10 + SUCTION_SECONDS / 2)).toBe(1);
    const closing = suctionPose(fish, 10 + 0.9 * SUCTION_SECONDS);
    expect(closing).toBeGreaterThan(0);
    expect(closing).toBeLessThan(1);
    // Ouverte encore à 0,2 s.
    expect(suctionPose(fish, 10.2)).toBeGreaterThan(0.5);
    expect(suctionPose(fish, 10.001 + SUCTION_SECONDS)).toBe(0);
    expect(suctionPose(fish, 9.99)).toBe(0);
    expect(suctionPose({}, 10)).toBe(0);
    expect(suctionPose(fish, Number.NaN)).toBe(0);
  });
});

describe('repas dans le bac d’eau froide (#1395)', () => {
  it(
    'graines 1 et 2 : un axolotl rejoint la pastille, la mange, sans toucher le décor',
    () => {
      for (const seed of [1, 2]) {
        const { world, eaters, closest } = axolotlMeal(seed);
        expect(eaters).toBeGreaterThan(0);
        expect(world.entities.some((e) => e.hunger < HUNGRY_THRESHOLD)).toBe(true);
        expect(closest).toBeGreaterThanOrEqual(SUCTION_CLEARANCE - 1e-9);
      }
    },
    MEAL_TIMEOUT_MS,
  );

  it('l’instant de la prise n’est jamais sauvegardé', () => {
    const world = cloneWorld(createDefaultWorld(1, 'eaufroide'));
    (world.entities[0] as { suctionAt?: number }).suctionAt = 0;
    expect(serializeWorld(world)).not.toContain('suctionAt');
    expect(parseWorld(serializeWorld(world)).ok).toBe(true);
  });
});
