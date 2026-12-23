import { gulpsAir } from './air-gulp';
import { behaviorTarget, hasLandedFood, speciesBehavior, type BehaviorContext } from './behaviors';
import type { Vec3 } from './flocking';
import type { Obstacle } from './obstacles';
import { SPECIES } from './species';
import type { SwimBounds } from './swimmer';
import type { Entity, World } from './world-types';

/**
 * Points visés des comportements d'espèce (issue #427, `sim/behaviors.ts`) au pas du monde,
 * sortis de `sim/world.ts` (issue #906) : calculés une fois par pas sur les positions du
 * début du pas, lus ensuite par la nage de chaque poisson.
 *
 * Tampons de module partagés par tous les mondes (évite une allocation par pas), comme
 * `hungerKept` : correct parce que le pas n'est pas réentrant.
 */

/** Points visés des comportements, réutilisés d'un pas à l'autre. */
let behaviorPoints = new Float64Array(0);
/** 1 : le poisson de même rang a un point visé de comportement à ce pas. */
let behaviorFlags = new Uint8Array(0);
const BEHAVIOR_SCRATCH: Vec3 = { x: 0, y: 0, z: 0 };
const NO_FISHES: readonly Entity[] = Object.freeze([]);
const NO_OBSTACLES: readonly Obstacle[] = Object.freeze([]);
/**
 * Contexte des comportements, réécrit à chaque pas (#433) plutôt que recréé ; vidé de ses
 * tableaux après usage pour ne pas retenir le dernier monde.
 */
const BEHAVIOR_CTX: { -readonly [K in keyof BehaviorContext]: BehaviorContext[K] } = {
  seed: 0,
  time: 0,
  landedFood: false,
  foodInTank: false,
  fishes: NO_FISHES,
  obstacles: NO_OBSTACLES,
};

/**
 * Calcule les points visés de comportement des poissons nageurs de `fishes` dont l'espèce a
 * un comportement, sur leurs positions actuelles, `boundsOf` donnant leurs bornes de nage ;
 * renvoie `false` sans rien calculer si aucun poisson n'est concerné.
 */
export function computeBehaviorTargets(
  world: World,
  fishes: readonly Entity[],
  boundsOf: (fish: Entity) => SwimBounds,
): boolean {
  if (!fishes.some(hasBehavior)) {
    return false;
  }
  if (behaviorFlags.length < fishes.length) {
    behaviorFlags = new Uint8Array(2 * fishes.length);
    behaviorPoints = new Float64Array(6 * fishes.length);
  }
  const ctx = BEHAVIOR_CTX;
  ctx.seed = world.seed;
  ctx.time = world.time;
  ctx.landedFood = hasLandedFood(world.food);
  ctx.foodInTank = world.food.length > 0;
  ctx.fishes = fishes;
  ctx.obstacles = world.obstacles;
  for (let i = 0; i < fishes.length; i++) {
    behaviorFlags[i] = 0;
    const fish = fishes[i];
    const def = SPECIES[fish.species];
    if (
      !hasBehavior(fish) ||
      def.walker !== undefined ||
      def.amphibian !== undefined ||
      airBreakFromTerritory(fish)
    ) {
      continue;
    }
    const point = behaviorTarget(
      fish,
      def.bodyLength,
      def.wallMargin,
      boundsOf(fish),
      ctx,
      BEHAVIOR_SCRATCH,
    );
    if (point !== null) {
      behaviorFlags[i] = 1;
      behaviorPoints[3 * i] = point.x;
      behaviorPoints[3 * i + 1] = point.y;
      behaviorPoints[3 * i + 2] = point.z;
    }
  }
  ctx.fishes = NO_FISHES;
  ctx.obstacles = NO_OBSTACLES;
  return true;
}

/**
 * Point visé de comportement du poisson d'indice `i` au dernier `computeBehaviorTargets`,
 * écrit dans `out`, ou `null` s'il n'en a pas.
 */
export function behaviorTargetInto(i: number, out: Vec3): Vec3 | null {
  if (behaviorFlags[i] !== 1) {
    return null;
  }
  out.x = behaviorPoints[3 * i];
  out.y = behaviorPoints[3 * i + 1];
  out.z = behaviorPoints[3 * i + 2];
  return out;
}

/**
 * Vrai si `fish` défend un territoire mais monte avaler de l'air (gourami, issue #1325) : le
 * territoire attend la fin de l'excursion, sinon son point visé la coupait (`nextGulpAscent`)
 * avant la surface. La fouille du corydora, elle, ne change pas.
 */
function airBreakFromTerritory(fish: Entity): boolean {
  return (
    fish.ascent > 0 &&
    gulpsAir(SPECIES[fish.species]) &&
    speciesBehavior(fish.species)?.kind === 'territoire'
  );
}

/** Vrai si l'espèce de `fish` a un comportement (`speciesBehavior`). */
function hasBehavior(fish: Entity): boolean {
  return speciesBehavior(fish.species) !== null;
}
