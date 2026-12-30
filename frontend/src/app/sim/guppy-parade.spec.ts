import {
  activeBehavior,
  behaviorGesture,
  behaviorTarget,
  boutRemaining,
  PARADE_QUIVER,
  speciesBehavior,
  type BehaviorContext,
  type BehaviorGesture,
  type BehaviorParams,
} from './behaviors';
import { SIM_DT } from './constants';
import { environmentWater } from './environment';
import { isFemale } from './fry';
import {
  isParadingMale,
  PARADE_RADIUS,
  PARADE_SIDE_LENGTHS,
  paradePartner,
  paradeSpot,
} from './guppy-parade';
import { FULL_MOTION, REDUCED_MOTION } from '../core/reduced-motion/reduced-motion';
import { sheetRows } from './species-sheet';
import { SPECIES, type SpeciesId } from './species';
import { swimBounds, type Fish, type SwimBounds } from './swimmer';

const PARADE = speciesBehavior('guppy') as BehaviorParams;
const GUPPY_LENGTH = SPECIES.guppy.bodyLength;
const SEEDS = [0, 1, 42, 777, 4294967295];

function bounds(species: SpeciesId = 'guppy'): SwimBounds {
  return swimBounds(SPECIES[species], environmentWater('tropical'));
}

function fish(
  species: SpeciesId,
  id: number,
  at: { x: number; y: number; z: number; yaw?: number; growth?: number },
): Fish {
  const { x, y, z } = at;
  const yaw = at.yaw ?? 0;
  return {
    id,
    kind: 'fish',
    species,
    x,
    y,
    z,
    yaw,
    pitch: 0,
    speed: SPECIES[species].cruiseSpeed,
    turn: 0,
    pitchTarget: 0,
    phase: 0,
    ascent: 0,
    hunger: 0.5,
    health: 1,
    rng: 1,
    px: x,
    py: y,
    pz: z,
    pyaw: yaw,
    ppitch: 0,
    pphase: 0,
    ...(at.growth === undefined ? {} : { growth: at.growth }),
  };
}

/** Guppy mâle (identifiant pair, alternance des apparences) et femelle (impair). */
const male = (at: { x: number; y: number; z: number; yaw?: number; growth?: number }, id = 0) =>
  fish('guppy', id, at);
const female = (at: { x: number; y: number; z: number; yaw?: number; growth?: number }, id = 1) =>
  fish('guppy', id, at);

function ctx(partial: Partial<BehaviorContext>): BehaviorContext {
  return { seed: 1, time: 0, landedFood: false, fishes: [], obstacles: [], ...partial };
}

/** Premier temps (au pas) où l'épisode du poisson est actif. */
function firstActive(seed: number, id: number): number {
  for (let t = 0; t < 10 * PARADE.period; t += SIM_DT) {
    if (boutRemaining(PARADE, seed, id, t) > 0) {
      return t;
    }
  }
  throw new Error('aucun épisode');
}

function target(f: Fish, c: BehaviorContext) {
  return behaviorTarget(f, GUPPY_LENGTH, SPECIES.guppy.wallMargin, bounds(), c, {
    x: 0,
    y: 0,
    z: 0,
  });
}

describe('parade du guppy mâle (#1327) : qui parade, devant qui', () => {
  it('comportement du guppy : parade, épisodes courts dans une fenêtre plus longue', () => {
    expect(PARADE.kind).toBe('parade');
    expect(PARADE.minDuration).toBeGreaterThan(0);
    expect(PARADE.maxDuration).toBeLessThan(PARADE.period);
  });

  it('seul un guppy mâle adulte parade', () => {
    expect(isFemale({ id: 0, species: 'guppy' })).toBe(false);
    expect(isFemale({ id: 1, species: 'guppy' })).toBe(true);
    expect(isParadingMale(male({ x: 0, y: 0.1, z: 0 }), 1)).toBe(true);
    expect(isParadingMale(female({ x: 0, y: 0.1, z: 0 }), 1)).toBe(false);
    expect(isParadingMale(male({ x: 0, y: 0.1, z: 0, growth: 10 }), 1)).toBe(false);
    expect(isParadingMale(fish('neon', 0, { x: 0, y: 0.1, z: 0 }), 1)).toBe(false);
    expect(isParadingMale(fish('platy', 0, { x: 0, y: 0.1, z: 0 }), 1)).toBe(false);
  });

  it('partenaire : la femelle adulte la plus proche, dans le rayon seulement', () => {
    const m = male({ x: 0, y: 0.1, z: 0 });
    const far = female({ x: 0.2, y: 0.1, z: 0 }, 1);
    const near = female({ x: -0.1, y: 0.1, z: 0 }, 3);
    const tooFar = female({ x: PARADE_RADIUS + 0.01, y: 0.1, z: 0 }, 5);
    const fry = female({ x: 0.01, y: 0.1, z: 0, growth: 10 }, 7);
    const otherMale = male({ x: 0.02, y: 0.1, z: 0 }, 2);
    const neon = fish('neon', 9, { x: 0.01, y: 0.1, z: 0 });
    expect(paradePartner(m, [m, far, near, tooFar, fry, otherMale, neon], 1)).toBe(near);
    expect(paradePartner(m, [m, far], 1)).toBe(far);
    expect(paradePartner(m, [m, tooFar, fry, otherMale, neon], 1)).toBeNull();
    expect(paradePartner(m, [], 1)).toBeNull();
  });

  it('partenaire : jamais la femelle d’une autre espèce vivipare, même plus proche', () => {
    const m = male({ x: 0, y: 0.1, z: 0 });
    const platy = fish('platy', 3, { x: 0.02, y: 0.1, z: 0 });
    const her = female({ x: 0.1, y: 0.1, z: 0 });
    expect(isFemale(platy, 1)).toBe(true);
    expect(paradePartner(m, [m, platy], 1)).toBeNull();
    expect(paradePartner(m, [m, platy, her], 1)).toBe(her);
  });

  it('partenaire : jamais le poisson lui-même', () => {
    const self = female({ x: 0, y: 0.1, z: 0 });
    const her = female({ x: 0.1, y: 0.1, z: 0 }, 3);
    expect(paradePartner(self, [self], 1)).toBeNull();
    expect(paradePartner(self, [self, her], 1)).toBe(her);
  });

  it('partenaire : distance mesurée sur les trois axes, dans les deux sens', () => {
    const m = male({ x: 0, y: 0.3, z: 0 });
    const near = female({ x: 0.1, y: 0.3, z: 0 }, 1);
    for (const offset of [-0.2, 0.2]) {
      const inHeight = female({ x: 0, y: 0.3 + offset, z: 0 }, 3);
      const inDepth = female({ x: 0, y: 0.3, z: offset }, 5);
      expect(paradePartner(m, [m, inHeight, inDepth, near], 1)).toBe(near);
      expect(paradePartner(m, [m, near, inHeight, inDepth], 1)).toBe(near);
    }
  });

  it('partenaire : la première à égalité, aucune à la distance exacte du rayon', () => {
    const m = male({ x: 0, y: 0.1, z: 0 });
    const right = female({ x: 0.1, y: 0.1, z: 0 }, 1);
    const left = female({ x: -0.1, y: 0.1, z: 0 }, 3);
    expect(paradePartner(m, [m, right, left], 1)).toBe(right);
    expect(paradePartner(m, [m, left, right], 1)).toBe(left);
    const atRadius = female({ x: PARADE_RADIUS, y: 0.1, z: 0 }, 5);
    expect(paradePartner(m, [m, atRadius], 1)).toBeNull();
  });

  it('place : au flanc de la femelle, du côté où est déjà le mâle, dans le bac', () => {
    const b = bounds();
    const out = { x: 0, y: 0, z: 0 };
    const her = female({ x: 0, y: 0.12, z: 0, yaw: 0 });
    const gap = PARADE_SIDE_LENGTHS * GUPPY_LENGTH;
    // Cap +X : flancs en ±Z.
    paradeSpot(male({ x: 0.05, y: 0.1, z: 0.03 }), her, GUPPY_LENGTH, b, out);
    expect(out.x).toBeCloseTo(0, 12);
    expect(out.y).toBe(0.12);
    expect(out.z).toBeCloseTo(gap, 12);
    paradeSpot(male({ x: 0.05, y: 0.1, z: -0.03 }), her, GUPPY_LENGTH, b, out);
    expect(out.z).toBeCloseTo(-gap, 12);
    // Femelle contre la vitre : point gardé dans le volume dur.
    const atWall = female({ x: 0, y: b.hard.maxY, z: b.hard.maxZ, yaw: 0 });
    paradeSpot(male({ x: 0, y: 0.1, z: b.hard.maxZ }), atWall, GUPPY_LENGTH, b, out);
    expect(out.z).toBeLessThanOrEqual(b.hard.maxZ);
    expect(out.y).toBeLessThanOrEqual(b.hard.maxY);
  });

  it('place : gardée au-dessus du minimum du volume dur, côté fixe si le mâle est dans l’axe', () => {
    const b = bounds();
    const out = { x: 0, y: 0, z: 0 };
    const atWall = female({ x: 0, y: b.hard.minY, z: b.hard.minZ, yaw: 0 });
    paradeSpot(male({ x: 0, y: 0.1, z: b.hard.minZ - 0.01 }), atWall, GUPPY_LENGTH, b, out);
    expect(out.z).toBe(b.hard.minZ);
    expect(out.y).toBe(b.hard.minY);
    const her = female({ x: 0, y: 0.12, z: 0, yaw: 0 });
    paradeSpot(male({ x: 0.05, y: 0.12, z: 0 }), her, GUPPY_LENGTH, b, out);
    expect(out.z).toBeCloseTo(PARADE_SIDE_LENGTHS * GUPPY_LENGTH, 12);
  });
});

describe('parade du guppy mâle (#1327) : épisodes et points visés', () => {
  it('pendant un épisode, femelle à portée : le mâle vise son flanc et parade', () => {
    for (const seed of SEEDS) {
      const t = firstActive(seed, 0);
      const her = female({ x: 0.05, y: 0.12, z: 0.01, yaw: 0.4 });
      const m = male({ x: -0.05, y: 0.1, z: 0 });
      const fishes = [m, her];
      const point = target(m, ctx({ seed, time: t, fishes }))!;
      expect(point).not.toBeNull();
      const expected = paradeSpot(m, her, GUPPY_LENGTH, bounds(), { x: 0, y: 0, z: 0 });
      expect(point).toEqual(expected);
      expect(Math.hypot(point.x - her.x, point.z - her.z)).toBeCloseTo(
        PARADE_SIDE_LENGTHS * GUPPY_LENGTH,
        12,
      );
      expect(activeBehavior(m, seed, t, false, fishes)).toBe('parade');
    }
  });

  it('nourriture dans le bac : aucune parade ne commence, le mâle reste au repas', () => {
    const her = female({ x: 0.05, y: 0.12, z: 0 });
    const m = male({ x: 0, y: 0.1, z: 0 });
    for (const seed of SEEDS) {
      const t = firstActive(seed, 0);
      expect(target(m, ctx({ seed, time: t, fishes: [m, her] }))).not.toBeNull();
      expect(target(m, ctx({ seed, time: t, fishes: [m, her], foodInTank: true }))).toBeNull();
    }
  });

  it('sans femelle : aucune parade, ni point visé ni geste, à aucun moment', () => {
    for (const seed of SEEDS) {
      const m = male({ x: 0, y: 0.1, z: 0 });
      const others = [
        m,
        male({ x: 0.03, y: 0.1, z: 0 }, 2),
        fish('neon', 3, { x: 0.02, y: 0.1, z: 0 }),
        female({ x: 0.01, y: 0.1, z: 0, growth: 10 }, 5),
      ];
      for (let t = 0; t < 2 * PARADE.period; t += 0.25) {
        expect(target(m, ctx({ seed, time: t, fishes: others }))).toBeNull();
        expect(activeBehavior(m, seed, t, false, others)).toBeNull();
        expect(activeBehavior(m, seed, t, false)).toBeNull();
      }
    }
  });

  it('la femelle ne parade jamais, même entourée de mâles', () => {
    const her = female({ x: 0, y: 0.1, z: 0 });
    const fishes = [her, male({ x: 0.03, y: 0.1, z: 0 }), male({ x: -0.03, y: 0.1, z: 0 }, 2)];
    for (let t = 0; t < 2 * PARADE.period; t += 0.25) {
      expect(target(her, ctx({ seed: 42, time: t, fishes }))).toBeNull();
      expect(activeBehavior(her, 42, t, false, fishes)).toBeNull();
    }
  });

  it('hors épisode : aucune cible ; « de temps en temps » : un épisode par fenêtre', () => {
    const her = female({ x: 0.05, y: 0.12, z: 0 });
    const m = male({ x: 0, y: 0.1, z: 0 });
    let on = 0;
    let n = 0;
    for (let t = 0; t < 10 * PARADE.period; t += SIM_DT) {
      const active = target(m, ctx({ seed: 7, time: t, fishes: [m, her] })) !== null;
      expect(active).toBe(boutRemaining(PARADE, 7, 0, t) > 0);
      on += active ? 1 : 0;
      n++;
    }
    expect(on / n).toBeGreaterThan(PARADE.minDuration / PARADE.period - 0.02);
    expect(on / n).toBeLessThan(PARADE.maxDuration / PARADE.period + 0.02);
  });

  it('déterminisme : même graine et même temps, même point ; rien n’est tiré au poisson', () => {
    const her = female({ x: 0.05, y: 0.12, z: 0.02, yaw: 1 });
    const m = male({ x: 0, y: 0.1, z: 0 });
    const before = JSON.stringify([m, her]);
    const t = firstActive(42, 0);
    const a = target(m, ctx({ seed: 42, time: t, fishes: [m, her] }));
    const b = target(m, ctx({ seed: 42, time: t, fishes: [m, her] }));
    expect(a).toEqual(b);
    expect(JSON.stringify([m, her])).toBe(before);
  });
});

describe('parade du guppy mâle (#1327) : geste et « Réduire les mouvements »', () => {
  const out: BehaviorGesture = { pitch: 0, yaw: 0 };

  it('mouvements normaux : le mâle frémit, sans incliner le museau', () => {
    const yaws = new Set<number>();
    for (let t = 0; t < 1; t += 0.03) {
      behaviorGesture('parade', t, 0, FULL_MOTION.behaviorGesture, out);
      expect(out.pitch).toBe(0);
      expect(Math.abs(out.yaw)).toBeLessThanOrEqual(PARADE_QUIVER);
      yaws.add(out.yaw);
    }
    expect(yaws.size).toBeGreaterThan(10);
  });

  it('mouvements réduits : frémissement atténué, la simulation ne change pas', () => {
    for (let t = 0; t < 2; t += 0.1) {
      const full = Math.abs(behaviorGesture('parade', t, 4, FULL_MOTION.behaviorGesture, out).yaw);
      const half = Math.abs(behaviorGesture('parade', t, 4, 0.5, out).yaw);
      expect(half).toBeCloseTo(full / 2, 12);
      expect(behaviorGesture('parade', t, 4, REDUCED_MOTION.behaviorGesture, out).yaw).toBe(0);
    }
  });
});

describe('parade du guppy mâle (#1327) : fiche', () => {
  it('ligne « Comportement » du guppy, marquée approximation de jeu', () => {
    const row = sheetRows('guppy').find((r) => r.field === 'behavior');
    expect(row?.value).toContain('parade');
    expect(row?.status).toBe('Approximation de jeu');
  });
});
