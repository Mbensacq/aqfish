import {
  NEST_RADIUS,
  isNestBuilder,
  nestConditions,
  nextBubbleNest,
  type BubbleNest,
} from './bubble-nest';
import { environmentById, environmentWater } from './environment';
import { clamp, wrapAngle } from './motion';
import type { CurrentLevel } from './water-current';
import type { Entity, Mutable, MutableWorld, World } from './world-types';

/**
 * Nid de bulles du gourami (issue #907, `sim/bubble-nest.ts`), côté monde : pas du nid et
 * garde par son bâtisseur. Sans gourami mâle adulte ni nid, rien n'est calculé ni écrit : les
 * bacs sans gourami avancent exactement comme avant (empreintes inchangées).
 */

/** Distance horizontale au nid au-delà de laquelle le bâtisseur revient vers lui, en mètres. */
export const NEST_GUARD_RADIUS = 0.1;
/** Vitesse de virage du bâtisseur vers son nid, en rad/s (sous celle de l'évitement). */
export const NEST_GUARD_TURN_RATE = 0.8;

/**
 * Pas du nid de `world` (`nextBubbleNest`) en fin de pas `dt`, **en modifiant** `world` : le
 * nid naît sous le premier mâle adulte aux conditions favorables, avance, s'achève, est
 * abandonné ou se défait ; `world.bubbleNest` est retiré quand le nid redevient absent.
 */
export function stepBubbleNestInPlace(world: MutableWorld, dt: number): void {
  const nest = world.bubbleNest;
  if (nest === undefined && !hasBuilder(world.entities)) {
    return;
  }
  const current = worldCurrent(world);
  const builder = nest === undefined ? firstFavorable(world, current) : builderOf(world, nest);
  const conditions = nestConditions(builder, world.water, current);
  const next = nextBubbleNest(nest, {
    seed: world.seed,
    time: world.time,
    dt,
    conditions,
    ...(nest === undefined && builder !== undefined ? { candidate: nestSite(world, builder) } : {}),
  });
  if (next === undefined) {
    delete world.bubbleNest;
  } else if (next !== nest) {
    world.bubbleNest = next;
  }
}

/**
 * Garde du nid (issue #907) : le bâtisseur d'un nid en construction ou achevé qui s'en éloigne
 * de plus de `NEST_GUARD_RADIUS` vire vers lui, d'au plus `NEST_GUARD_TURN_RATE` rad/s ; il ne
 * change que son cap (l'évitement du pas suivant garde la priorité). Renvoie vrai s'il a viré.
 */
export function guardNestInPlace(
  fish: Mutable<Entity>,
  nest: BubbleNest | undefined,
  dt: number,
): boolean {
  if (nest === undefined || nest.builder !== fish.id || nest.phase === 'abandonne') {
    return false;
  }
  const dx = nest.x - fish.x;
  const dz = nest.z - fish.z;
  if (!(Math.hypot(dx, dz) > NEST_GUARD_RADIUS)) {
    return false;
  }
  const heading = Math.atan2(dz, dx);
  const maxTurn = NEST_GUARD_TURN_RATE * dt;
  fish.yaw = wrapAngle(fish.yaw + clamp(wrapAngle(heading - fish.yaw), -maxTurn, maxTurn));
  return true;
}

/** Température de l'eau d'exemple d'un nid (`nid=1`), en °C : chaude pour le gourami. */
export const NEST_SAMPLE_CELSIUS = 26;

/**
 * Bac prêt pour un nid (paramètre de capture `nid=1`, tests), **en modifiant** `world` : eau
 * chauffée à `NEST_SAMPLE_CELSIUS` (consigne et température) et animaux rassasiés à t = 0. Le
 * nid naît ensuite de la simulation, sans raccourci.
 */
export function readyNestWorldInPlace(world: MutableWorld): void {
  world.water = { ...world.water, heater: NEST_SAMPLE_CELSIUS, temperature: NEST_SAMPLE_CELSIUS };
  for (const fish of world.entities as Mutable<Entity>[]) {
    fish.hunger = 0;
  }
}

function hasBuilder(entities: readonly Entity[]): boolean {
  for (const fish of entities) {
    if (isNestBuilder(fish)) {
      return true;
    }
  }
  return false;
}

function worldCurrent(world: World): CurrentLevel {
  return world.current ?? environmentById(world.environment).current.level;
}

/** Premier mâle adulte (ordre des entités) aux conditions favorables, s'il y en a un. */
function firstFavorable(world: World, current: CurrentLevel): Entity | undefined {
  for (const fish of world.entities) {
    if (nestConditions(fish, world.water, current) === 'favorable') {
      return fish;
    }
  }
  return undefined;
}

function builderOf(world: World, nest: BubbleNest): Entity | undefined {
  for (const fish of world.entities) {
    if (fish.id === nest.builder) {
      return fish;
    }
  }
  return undefined;
}

/** Centre du nid sous `fish`, à `NEST_RADIUS` au moins des parois du bac. */
function nestSite(world: World, fish: Entity): { id: number; x: number; z: number } {
  const water = environmentWater(world);
  return {
    id: fish.id,
    x: clamp(fish.x, water.minX + NEST_RADIUS, water.maxX - NEST_RADIUS),
    z: clamp(fish.z, water.minZ + NEST_RADIUS, water.maxZ - NEST_RADIUS),
  };
}
