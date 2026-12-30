import { describe, expect, it } from 'vitest';

import { groundHeight, type WalkerGround } from './axolotl';
import { environmentWater, PALUDARIUM } from './environment';
import {
  canHop,
  createFrog,
  hopArc,
  hopDrawAt,
  hopSlotAt,
  isOnLand,
  PITCH_RATE,
  restHeight,
  stepFrog,
  wantsWater,
  waterYaw,
} from './frog';
import { vigor } from './health-scale';
import { GRENOUILLE, TRITON } from './species';
import { random, wrapAngle, type Fish, type SwimBounds } from './swimmer';
import type { Box3 } from './tank';
import { shoreLineX } from './terrain';
import { tailBeatRate } from './undulation';
import { boundsFor } from './world';

// Mutants de `frog.ts`, lignes 301 à 549 (#450) : un seul pas de `stepFrog` depuis un état
// construit, comparé à un calcul refait ici. Les parcours longs sont dans `frog.spec.ts`.

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const PARAMS = GRENOUILLE.amphibian!;
const WATER = environmentWater('paludarium');
const BOUNDS = boundsFor('grenouille', 'paludarium');
const GROUND: WalkerGround = { water: WATER, terrain: PALUDARIUM.terrain };
/** Même terrain, l'eau vers −X. */
const MIRROR: WalkerGround = { water: WATER, terrain: { ...PALUDARIUM.terrain!, waterSide: -1 } };
/** Fond plat, sans berge : de l'eau partout. */
const FLAT: WalkerGround = { water: WATER, terrain: null };
const SEED = 42;
const DT = 1 / 60;
const TWO_PI = Math.PI * 2;

function hardBounds(hard: Partial<Box3>): SwimBounds {
  return { ...BOUNDS, hard: { ...BOUNDS.hard, ...hard } };
}

/** Grenouille au repos en (x, z), modifiée par `patch`. */
function frogAt(x: number, z: number, ground: WalkerGround, patch: Partial<Fish> = {}) {
  const fish = createFrog(SEED, 0, 'grenouille', BOUNDS, ground) as Mutable<Fish>;
  Object.assign(fish, { x, z, y: restHeight(x, z, PARAMS, ground), yaw: 0 });
  return Object.assign(fish, patch);
}

/** Milieu d'une période où la grenouille 0 veut (ou non) l'eau. */
function timeWhere(water: boolean): number {
  for (let t = 0; t < 1000; t += 0.1) {
    if ([0, 1, 2].every((d) => wantsWater(PARAMS, SEED, 0, t + d) === water)) {
      return t + 1;
    }
  }
  throw new Error('instant introuvable');
}

const IN_WATER = timeWhere(true);
const TO_LAND = timeWhere(false);

/** Débuts de créneau de saut : instants `k · DT` dont le pas change de créneau. */
function slotStarts(count: number): number[] {
  const starts: number[] = [];
  for (let k = 1; starts.length < count; k++) {
    if (hopSlotAt(PARAMS, SEED, 0, k * DT) !== hopSlotAt(PARAMS, SEED, 0, k * DT - DT)) {
      starts.push(k * DT);
    }
  }
  return starts;
}

describe('stepFrog : un pas de nage dans l’eau (#450)', () => {
  /** Distance de la sonde devant l'animal : demi-corps plus 1,5 s de nage. */
  const REACH = GRENOUILLE.bodyLength / 2 + PARAMS.swimSpeed * 1.5;
  const AVOID = GRENOUILLE.avoidTurnRate * DT;

  /** Cap et virage après un pas dans l'eau, depuis (0, 0), entre des bords donnés. */
  function steer(yaw: number, turn: number, hard: Partial<Box3>): { yaw: number; turn: number } {
    const fish = frogAt(0, 0, FLAT, { yaw, turn });
    stepFrog(fish, DT, SEED, IN_WATER, hardBounds(hard), FLAT);
    return { yaw: fish.yaw - yaw, turn: fish.turn };
  }

  function expectAvoids(side: 1 | -1, yaw: number, turn: number, hard: Partial<Box3>): void {
    const after = steer(yaw, turn, hard);
    expect(after.yaw).toBeCloseTo(side * AVOID, 12);
    expect(after.turn).toBe(side * GRENOUILLE.wanderTurnRate);
  }

  it.each([
    { dt: DT, turn: 0.3, health: 1 },
    { dt: DT, turn: -0.4, health: 0.5 },
    { dt: 0.25, turn: 0.2, health: 0.2 },
  ])('errance, avance et battement : dt $dt, virage $turn, santé $health', (state) => {
    const { dt, turn, health } = state;
    const fish = frogAt(0, 0, FLAT, { yaw: 0.7, turn, health, phase: 6.2 });
    const draw = random({ ...fish });
    const wander = turn * (1 - 0.5 * dt) + (draw * 2 - 1) * 4 * GRENOUILLE.wanderTurnRate * dt;
    expect(Math.abs(wander)).toBeLessThan(GRENOUILLE.wanderTurnRate);
    stepFrog(fish, dt, SEED, IN_WATER, BOUNDS, FLAT);

    const yaw = 0.7 + wander * dt;
    const step = PARAMS.swimSpeed * dt * vigor(health);
    expect(fish.turn).toBeCloseTo(wander, 12);
    expect(fish.yaw).toBeCloseTo(yaw, 12);
    expect(fish.x).toBeCloseTo(Math.cos(yaw) * step, 12);
    expect(fish.z).toBeCloseTo(Math.sin(yaw) * step, 12);
    const beat = 6.2 + tailBeatRate(GRENOUILLE, PARAMS.swimSpeed) * dt;
    expect(beat).toBeGreaterThan(TWO_PI);
    expect(fish.phase).toBeCloseTo(beat - TWO_PI, 12);
  });

  it.each([
    { bord: 'maxX', yaw: 0, at: REACH, inside: -1e-9 },
    { bord: 'minX', yaw: Math.PI, at: -REACH, inside: 1e-9 },
    { bord: 'maxZ', yaw: Math.PI / 2, at: REACH, inside: -1e-9 },
    { bord: 'minZ', yaw: -Math.PI / 2, at: -REACH, inside: 1e-9 },
  ])('sonde pile sur $bord : tout droit ; un cheveu au-delà : évitement', (edge) => {
    const { bord, yaw, at, inside } = edge;
    const straight = steer(yaw, 0.1, { [bord]: at });
    expect(Math.abs(wrapAngle(straight.yaw))).toBeLessThan(AVOID / 2);
    expect(Math.abs(straight.turn)).toBeLessThan(GRENOUILLE.wanderTurnRate / 2);
    const avoids = steer(yaw, 0.1, { [bord]: at + inside });
    expect(wrapAngle(avoids.yaw)).toBeCloseTo(AVOID, 12);
    expect(avoids.turn).toBe(GRENOUILLE.wanderTurnRate);
  });

  it('deux côtés libres, ou aucun : tourne du côté du virage en cours, à gauche si nul', () => {
    const ahead = { maxX: REACH * 0.9 };
    const corridor = { ...ahead, minZ: -REACH * 0.5, maxZ: REACH * 0.5 };
    for (const hard of [ahead, corridor]) {
      expectAvoids(1, 0, 0.1, hard);
      expectAvoids(1, 0, 0, hard);
      expectAvoids(-1, 0, -0.1, hard);
    }
  });

  it('un seul côté libre : tourne vers lui, contre le virage en cours', () => {
    // Le mur arrière (minX) est plus proche que la sonde : elle doit viser l'avant.
    const ahead = { minX: -REACH * 0.5, maxX: REACH * 0.9 };
    expectAvoids(1, 0, -0.1, { ...ahead, minZ: -REACH * 0.5 });
    expectAvoids(-1, 0, 0.1, { ...ahead, maxZ: REACH * 0.5 });
    // Cap oblique : la sonde à ±0,8 rad ne passe que du côté qui s'éloigne du mur maxX.
    expectAvoids(1, 0.3, -0.1, { maxX: REACH * 0.7 });
    expectAvoids(-1, -0.3, 0.1, { maxX: REACH * 0.7 });
  });

  it('dans l’eau, ne remonte pas sur la terre : position gardée au rivage', () => {
    const shore = shoreLineX(0, PALUDARIUM.terrain!);
    const x = shore + 1e-3;
    expect(isOnLand(x, 0, GROUND)).toBe(false);
    const fish = frogAt(x, 0, GROUND, { yaw: Math.PI });
    stepFrog(fish, 0.25, SEED, IN_WATER, BOUNDS, GROUND);
    expect(isOnLand(x + Math.cos(fish.yaw) * PARAMS.swimSpeed * 0.25, 0, GROUND)).toBe(true);
    expect([fish.x, fish.z]).toEqual([x, 0]);
  });
});

describe('stepFrog : un pas de sortie vers la berge (#450)', () => {
  it.each([
    { nom: 'eau vers +X', ground: GROUND, target: Math.PI },
    { nom: 'eau vers −X', ground: MIRROR, target: 0 },
  ])('$nom : vire au plus de avoidTurnRate, puis droit devant', ({ ground, target }) => {
    const x = ground === GROUND ? 0.3 : -0.3;
    expect(isOnLand(x, 0, ground)).toBe(false);
    const rate = GRENOUILLE.avoidTurnRate * DT;
    for (const [from, turned] of [
      [target + 1, target + 1 - rate],
      [target - 1, target - 1 + rate],
      [target + rate / 2, target],
      [target - rate / 2, target],
    ] as const) {
      const fish = frogAt(x, 0, ground, { yaw: wrapAngle(from), turn: 0.5 });
      stepFrog(fish, DT, SEED, TO_LAND, BOUNDS, ground);
      expect(wrapAngle(fish.yaw - turned)).toBeCloseTo(0, 12);
      expect(fish.turn).toBe(0);
    }
  });
});

describe('stepFrog : départ d’un saut (#450)', () => {
  /** Écarts essayés autour du cap voulu, dans l'ordre, en radians. */
  const OFFSETS = [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8];

  /** Saut attendu : rang de l'essai retenu (portée tirée, puis portée minimale), cap et portée. */
  function expectedHop(fish: Fish, time: number, bounds: SwimBounds, ground: WalkerGround) {
    const draw = hopDrawAt(SEED, 0, hopSlotAt(PARAMS, SEED, 0, time));
    const toWater = wantsWater(PARAMS, SEED, 0, time);
    const side = draw.direction * 2 - 1;
    const base = toWater ? waterYaw(ground) + side * 0.5 : fish.yaw + side * Math.PI;
    const drawn = PARAMS.hopMinRange + (PARAMS.hopMaxRange - PARAMS.hopMinRange) * draw.range;
    const tries = [drawn, PARAMS.hopMinRange].flatMap((range) =>
      OFFSETS.map((offset) => ({ range, yaw: wrapAngle(base + offset) })),
    );
    const landing = toWater ? 'libre' : 'terre';
    const refused = !toWater && draw.chance >= PARAMS.hopChance;
    const rank = refused
      ? -1
      : tries.findIndex(({ yaw, range }) =>
          canHop(fish.x, fish.z, yaw, range, landing, PARAMS, bounds, ground),
        );
    return { rank, toWater, refused, hop: tries[rank] };
  }

  it('cap et portée : premier essai possible, dans l’ordre des écarts puis à portée minimale', () => {
    const seen = new Set<string>();
    const starts = slotStarts(120);
    for (const ground of [GROUND, MIRROR]) {
      const away = ground === GROUND ? -1 : 1;
      const edge = shoreLineX(0, ground.terrain!);
      for (const inland of [0.02, 0.06, 0.15]) {
        const x = edge + away * inland;
        expect(isOnLand(x, 0, ground)).toBe(true);
        for (const half of [1, 0.05, 0.035]) {
          const room = { minX: x - half, maxX: x + half, minZ: -half * 0.9, maxZ: half * 0.7 };
          const bounds = half === 1 ? BOUNDS : hardBounds(room);
          for (const time of starts) {
            const fish = frogAt(x, 0, ground, { yaw: 0.4, turn: 0.2 });
            const { rank, toWater, refused, hop } = expectedHop(fish, time, bounds, ground);
            seen.add(refused ? 'refus' : `${toWater ? 'eau' : 'terre'} ${rank}`);
            stepFrog(fish, DT, SEED, time, bounds, ground);
            expect(fish.ascent).toBeCloseTo(hop ? PARAMS.hopDuration - DT : 0, 12);
            expect(wrapAngle(fish.yaw - (hop?.yaw ?? 0.4))).toBeCloseTo(0, 12);
            expect(fish.speed).toBeCloseTo(
              hop ? hop.range / PARAMS.hopDuration : GRENOUILLE.minSpeed,
              12,
            );
          }
        }
      }
    }
    // Chaque essai est retenu au moins une fois, et il arrive qu'aucun ne convienne.
    const ranks = [-1, ...OFFSETS.keys(), ...OFFSETS.map((_, k) => k + OFFSETS.length)];
    for (const needed of ['refus', 'eau -1', 'eau 0', ...ranks.map((rank) => `terre ${rank}`)]) {
      expect(seen.has(needed), needed).toBe(true);
    }
  });

  it('seulement au pas où le créneau commence, pas à celui d’avant', () => {
    const x = shoreLineX(0, PALUDARIUM.terrain!) - 0.03;
    const start = slotStarts(200).find((t) => wantsWater(PARAMS, SEED, 0, t - DT))!;
    const early = frogAt(x, 0, GROUND);
    stepFrog(early, DT, SEED, start - DT, BOUNDS, GROUND);
    expect(early.ascent).toBe(0);
    const onTime = frogAt(x, 0, GROUND);
    stepFrog(onTime, DT, SEED, start, BOUNDS, GROUND);
    expect(onTime.ascent).toBeGreaterThan(0);
  });

  it('un créneau qui commence en plein saut ne le relance pas', () => {
    const x = shoreLineX(0, PALUDARIUM.terrain!) - 0.03;
    const start = slotStarts(200).find((t) => wantsWater(PARAMS, SEED, 0, t))!;
    const fish = frogAt(x, 0, GROUND, { ascent: 0.25, speed: 0.1 });
    stepFrog(fish, DT, SEED, start, BOUNDS, GROUND);
    expect(fish.ascent).toBeCloseTo(0.25 - DT, 12);
    expect(fish.yaw).toBe(0);
  });

  it('tirage exactement égal à hopChance : pas de saut (triton, 1/2)', () => {
    // Graine calculée en inversant le hachage de `deriveSeed` pour le créneau 2.
    const seed = 3016325243;
    const params = TRITON.amphibian!;
    expect(hopDrawAt(seed, 0, 2).chance).toBe(params.hopChance);
    let time = 0;
    while (hopSlotAt(params, seed, 0, time) < 2) {
      time += DT;
    }
    expect(wantsWater(params, seed, 0, time)).toBe(false);
    const bounds = boundsFor('triton', 'paludarium');
    const x = shoreLineX(0, PALUDARIUM.terrain!) - 0.15;
    const newt = createFrog(seed, 0, 'triton', bounds, GROUND) as Mutable<Fish>;
    Object.assign(newt, { x, z: 0, y: restHeight(x, 0, params, GROUND) });
    // Le terrain permet un saut dans toutes les directions : seul le tirage le refuse.
    for (let yaw = 0; yaw < 6; yaw += 0.5) {
      expect(canHop(x, 0, yaw, params.hopMinRange, 'terre', params, bounds, GROUND)).toBe(true);
    }
    stepFrog(newt, DT, seed, time, bounds, GROUND);
    expect(newt.ascent).toBe(0);
  });
});

describe('stepFrog : un pas de saut (#450)', () => {
  const X0 = shoreLineX(0, PALUDARIUM.terrain!) - 0.2;
  const RANGE = 0.08;
  const SPEED = RANGE / PARAMS.hopDuration;

  /** Grenouille à l'avancement `before` d'un saut de (x0, z0) vers `yaw`. */
  function hopping(x0: number, z0: number, yaw: number, before: number, range = RANGE) {
    const x = x0 + Math.cos(yaw) * range * before;
    const z = z0 + Math.sin(yaw) * range * before;
    const ascent = PARAMS.hopDuration * (1 - before);
    return frogAt(x, z, GROUND, { yaw, ascent, speed: range / PARAMS.hopDuration, phase: 6.2 });
  }

  it.each([0.2, 0.7])('parabole, inclinaison et battement depuis l’avancement %d', (before) => {
    const fish = hopping(X0, 0, 0, before);
    stepFrog(fish, DT, SEED, TO_LAND, BOUNDS, GROUND);
    const s = before + DT / PARAMS.hopDuration;
    const y0 = restHeight(X0, 0, PARAMS, GROUND);
    const y1 = restHeight(X0 + RANGE, 0, PARAMS, GROUND);
    expect(fish.x).toBeCloseTo(X0 + RANGE * s, 12);
    expect(fish.y).toBeCloseTo(hopArc(y0, y1, PARAMS.hopHeight, s), 12);
    const slope = y1 - y0 + 4 * PARAMS.hopHeight * (1 - 2 * s);
    expect(fish.pitchTarget).toBeCloseTo(Math.atan2(slope, RANGE) * PARAMS.hopPitch, 12);
    expect(fish.pitch).toBeCloseTo(Math.sign(slope) * PITCH_RATE * DT, 12);
    expect(fish.speed).toBeCloseTo(SPEED, 12);
    const beat = 6.2 + tailBeatRate(GRENOUILLE, GRENOUILLE.cruiseSpeed) * DT;
    expect(beat).toBeGreaterThan(TWO_PI);
    expect(fish.phase).toBeCloseTo(beat - TWO_PI, 12);
  });

  it('relief plus haut que la parabole : reste à clearance au-dessus du sol', () => {
    // Saut refusé par `canHop` (voir `frog.spec.ts`) : le sol y dépasse l'arc moins la garde.
    const [x0, z0, yaw, range] = [-0.4, -0.11, (3 * Math.PI) / 2, PARAMS.hopMaxRange];
    const x1 = x0 + Math.cos(yaw) * range;
    const z1 = z0 + Math.sin(yaw) * range;
    const y0 = restHeight(x0, z0, PARAMS, GROUND);
    const y1 = restHeight(x1, z1, PARAMS, GROUND);
    let below = 0;
    for (let k = 1; k < 30; k++) {
      const fish = hopping(x0, z0, yaw, (k - 1) / 30, range);
      stepFrog(fish, DT, SEED, TO_LAND, BOUNDS, GROUND);
      const floor = groundHeight(fish.x, fish.z, GROUND) + PARAMS.clearance;
      const arc = hopArc(y0, y1, PARAMS.hopHeight, k / 30);
      below += arc < floor - 1e-6 ? 1 : 0;
      expect(fish.y).toBeCloseTo(Math.max(arc, floor), 12);
    }
    expect(below).toBeGreaterThan(0);
  });

  it('dernier pas : posée au sol sous elle, même retenue au bord, vitesse et cible à plat', () => {
    // Le bord du bac coupe le saut avant le point visé ; il faut au moins un cas où le sol y est
    // plus haut que sous l'animal, sinon la garde au sol cacherait une hauteur prise au point visé.
    const heights = new Set<number>();
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const fish = hopping(X0, 0, yaw, 1 - DT / 2 / PARAMS.hopDuration);
      const half = RANGE * 0.6;
      const bounds = hardBounds({ minX: X0 - half, maxX: X0 + half, minZ: -half, maxZ: half });
      const aimed = restHeight(X0 + Math.cos(yaw) * RANGE, Math.sin(yaw) * RANGE, PARAMS, GROUND);
      stepFrog(fish, DT, SEED, TO_LAND, bounds, GROUND);
      const rest = restHeight(fish.x, fish.z, PARAMS, GROUND);
      expect(Math.max(Math.abs(fish.x - X0), Math.abs(fish.z))).toBeCloseTo(half, 12);
      expect(fish.y).toBeCloseTo(rest, 12);
      expect(fish.ascent).toBe(0);
      expect(fish.speed).toBe(GRENOUILLE.minSpeed);
      expect(fish.pitchTarget).toBe(0);
      heights.add(Math.sign(Math.round((aimed - rest) * 1e6)));
    }
    expect(heights).toContain(1);
  });
});

it('stepFrog : pas de temps refusé, valeur dans le message (#450)', () => {
  const fish = frogAt(0, 0, FLAT);
  expect(() => stepFrog(fish, 0, SEED, 1, BOUNDS, FLAT)).toThrow(
    'dt doit être un réel strictement positif (reçu : 0)',
  );
});
