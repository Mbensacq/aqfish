import { gulpsAir } from './air-gulp';
import {
  behaviorTarget,
  createWatchStep,
  hasLandedFood,
  speciesBehavior,
  watchInto,
  type BehaviorContext,
} from './behaviors';
import { noteBurrowHold } from './burrow-holds';
import type { BurrowHold } from './burrow-watch';
import type { Vec3 } from './flocking';
import type { FoodPellet } from './food';
import type { Obstacle } from './obstacles';
import { reachesRockSpot, type RockSpot } from './rock-graze';
import { noteRockHold } from './rock-graze-holds';
import { rockGrazeSpot } from './rock-graze-target';
import { SPECIES } from './species';
import type { SwimMode } from './swim-steering';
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
/** 1 : le poisson de même rang guette à son terrier à ce pas (#1380), dans `holds`. */
let holdFlags = new Uint8Array(0);
/** Guets au terrier : entrée (x, y, z), animal suivi (1/0, x, z), 6 composantes par poisson. */
let holds = new Float64Array(0);
/** Points d'arrêt à la roche (#1394), par rang de poisson ; `null` : aucun. */
const rocks: (RockSpot | null)[] = [];
const WATCH_SCRATCH = createWatchStep();
const HOLD_OUT: BurrowHold = { x: 0, y: 0, z: 0, look: false, lookX: 0, lookZ: 0 };
const BEHAVIOR_SCRATCH: Vec3 = { x: 0, y: 0, z: 0 };
const NO_FISHES: readonly Entity[] = Object.freeze([]);
const NO_OBSTACLES: readonly Obstacle[] = Object.freeze([]);
const NO_FOOD: readonly FoodPellet[] = Object.freeze([]);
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
  food: NO_FOOD,
  intensity: 1,
  decor: [],
  algae: false,
};

/**
 * Calcule les points visés de comportement des poissons nageurs de `fishes` dont l'espèce a
 * un comportement, sur leurs positions actuelles, `boundsOf` donnant leurs bornes de nage, à
 * l'intensité du jour `intensity` (guet, #1380), et les guets au terrier (`burrowInto`) ;
 * renvoie `false` sans rien calculer si aucun poisson n'est concerné.
 */
export function computeBehaviorTargets(
  world: World,
  fishes: readonly Entity[],
  boundsOf: (fish: Entity) => SwimBounds,
  intensity = 1,
): boolean {
  if (!fishes.some(hasBehavior)) {
    return false;
  }
  if (behaviorFlags.length < fishes.length) {
    behaviorFlags = new Uint8Array(2 * fishes.length);
    behaviorPoints = new Float64Array(6 * fishes.length);
    holdFlags = new Uint8Array(2 * fishes.length);
    holds = new Float64Array(12 * fishes.length);
  }
  const ctx = BEHAVIOR_CTX;
  ctx.seed = world.seed;
  ctx.time = world.time;
  ctx.landedFood = hasLandedFood(world.food);
  ctx.foodInTank = world.food.length > 0;
  ctx.fishes = fishes;
  ctx.obstacles = world.obstacles;
  ctx.food = world.food;
  ctx.intensity = intensity;
  ctx.decor = world.decor;
  ctx.algae = world.water.algae !== undefined;
  for (let i = 0; i < fishes.length; i++) {
    behaviorFlags[i] = 0;
    holdFlags[i] = 0;
    rocks[i] = null;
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
    const bounds = boundsOf(fish);
    const kind = speciesBehavior(fish.species)?.kind;
    let point: Readonly<Vec3> | null;
    if (kind === 'guet') {
      point = watchPoint(i, fish, bounds, ctx);
    } else if (kind === 'picorage') {
      point = rocks[i] = rockGrazeSpot(fish, def.bodyLength, bounds, ctx);
    } else {
      point = behaviorTarget(fish, def.bodyLength, def.wallMargin, bounds, ctx, BEHAVIOR_SCRATCH);
    }
    if (point !== null) {
      behaviorFlags[i] = 1;
      behaviorPoints[3 * i] = point.x;
      behaviorPoints[3 * i + 1] = point.y;
      behaviorPoints[3 * i + 2] = point.z;
    }
  }
  ctx.fishes = NO_FISHES;
  ctx.obstacles = NO_OBSTACLES;
  ctx.food = NO_FOOD;
  return true;
}

/**
 * Point visé du guetteur `fish`, d'indice `i`, ou `null` hors guet ; range sa tenue au terrier
 * pour la nage (`burrowInto`) et pour le rendu (`burrowEntryOf`, #1389).
 */
function watchPoint(
  i: number,
  fish: Entity,
  bounds: SwimBounds,
  ctx: BehaviorContext,
): Readonly<Vec3> | null {
  const step = WATCH_SCRATCH;
  const watching = watchInto(fish, SPECIES[fish.species].wallMargin, bounds, ctx, step);
  const hold = step.holding ? step.hold : null;
  noteHold(i, hold);
  noteBurrowHold(fish, hold);
  return watching ? step.target : null;
}

/** Range le guet au terrier `hold` du poisson d'indice `i` (`null` : aucun). */
function noteHold(i: number, hold: BurrowHold | null): void {
  if (hold === null) {
    return;
  }
  holdFlags[i] = 1;
  holds[6 * i] = hold.x;
  holds[6 * i + 1] = hold.y;
  holds[6 * i + 2] = hold.z;
  holds[6 * i + 3] = hold.look ? 1 : 0;
  holds[6 * i + 4] = hold.lookX;
  holds[6 * i + 5] = hold.lookZ;
}

/**
 * Guet au terrier du poisson d'indice `i` au dernier `computeBehaviorTargets` (#1380), dans
 * un objet de module réécrit à chaque appel, ou `null`.
 */
export function burrowInto(i: number): BurrowHold | null {
  if (holdFlags[i] !== 1) {
    return null;
  }
  const out = HOLD_OUT;
  out.x = holds[6 * i];
  out.y = holds[6 * i + 1];
  out.z = holds[6 * i + 2];
  out.look = holds[6 * i + 3] === 1;
  out.lookX = holds[6 * i + 4];
  out.lookZ = holds[6 * i + 5];
  return out;
}

/**
 * Tenue du poisson `fish`, d'indice `i` (−1 : aucun comportement à ce pas), écrite dans `mode` :
 * guet au terrier (`burrowInto`), en évitement rapproché s'il le vise (`followed`, #1400 : à la
 * marge entière, un corail proche de l'entrée ou du chemin l'en repoussait sans fin), ou
 * picorage (#1394) s'il vise bien son comportement (`followed`) : évitement rapproché en route vers la roche, puis arrêt au point, noté pour la
 * bouchée et le rendu (`rockSpotOf`) ; ou fouille tête en bas (`digging`, #1396).
 */
export function holdInto(
  mode: { -readonly [K in keyof SwimMode]: SwimMode[K] },
  fish: Entity,
  i: number,
  followed: boolean,
): void {
  mode.burrow = i < 0 ? null : burrowInto(i);
  mode.rock = null;
  const kind = speciesBehavior(fish.species)?.kind;
  mode.digging = followed && kind === 'bascule';
  if (kind === 'guet' && followed) {
    mode.closeAvoid = true;
  }
  if (kind !== 'picorage') {
    return;
  }
  const spot = i < 0 || !followed ? null : rocks[i];
  if (spot !== null) {
    mode.closeAvoid = true;
    mode.rock = reachesRockSpot(fish, spot) ? spot : null;
  }
  noteRockHold(fish, mode.rock);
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
