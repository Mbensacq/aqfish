import { isFloatingPlant, type DecorItem } from './decor';
import { clampDecorPosition, floatAtSurface } from './decor-edit';
import { decorStacks } from './decor-release';
import type { Egg } from './eggs';
import { environmentWater, isTankResizable, placeDimensions } from './environment';
import type { FoodPellet } from './food';
import type { Fish } from './swimmer';
import { sameDimensions, type Box3, type TankDimensions } from './tank';
import { clampTankDimensionsIn } from './tank-limits';
import { boundsFor, createWorld, seededObstacleCount } from './world';
import type { MutableWorld, World } from './world-types';

/**
 * Dimensions réglables du bac (issue #171, ADR 0047) : changer la longueur, la hauteur ou la
 * profondeur du bac d'un monde, en gardant ce qu'il contient.
 *
 * - Les dimensions demandées sont bornées à celles de l'environnement, au pas
 *   (`clampTankDimensionsIn`, #885).
 * - Le décor se répartit en suivant les proportions du bac (#185, `spreadDecor`) : chaque
 *   élément garde sa position relative, un empilement se déplace d'un bloc, puis chacun est
 *   ramené dans le bac compte tenu de son emprise (`clampDecorPosition`) ; sa graine, son genre, sa forme, sa rotation et son échelle ne
 *   changent pas. Une élévation (élément posé sur un autre) est bornée à la hauteur du bac ;
 *   une plante flottante suit la surface de l'eau (`floatAtSurface`, issue #824).
 * - Les obstacles sont recalculés comme à la création (`createWorld`).
 * - Chaque poisson (position courante et précédente) est ramené dans sa zone de nage dure ;
 *   chaque granulé, dans l'eau. Le pas suivant ne voit donc rien hors du bac.
 * - Les œufs collés sur une plante ou un rocher suivent leur support (`followDecor`, #185).
 * - Population, identifiants, temps et générateurs sont inchangés.
 */

/**
 * Règle les dimensions du bac de `world` (modifié en place) et renvoie les dimensions
 * appliquées (bornées), ou `null` (monde inchangé) si l'environnement n'a pas de dimensions
 * réglables (`isTankResizable`) ou si le monde a des obstacles explicites, qui seraient perdus.
 */
export function setTankDimensionsInPlace(
  world: MutableWorld,
  dims: TankDimensions,
): TankDimensions | null {
  if (
    !isTankResizable(world.environment) ||
    world.obstacles.length !== world.decor.length + seededObstacleCount(world)
  ) {
    return null;
  }
  const dimensions = clampTankDimensionsIn(world.environment, dims);
  if (world.dimensions !== undefined && sameDimensions(world.dimensions, dimensions)) {
    return world.dimensions;
  }
  const place = { environment: world.environment, dimensions };
  const before = world.decor;
  const decor = spreadDecor(before, placeDimensions(world), place);
  const rebuilt = createWorld(world.seed, [], [], decor, place);
  world.dimensions = dimensions;
  world.decor = rebuilt.decor;
  world.obstacles = rebuilt.obstacles;
  world.entities = world.entities.map((fish) => fitFish(fish, boundsFor(fish.species, place).hard));
  const water = environmentWater(place);
  world.food = world.food.map((pellet) => fitPellet(pellet, water));
  if (world.eggs !== undefined) {
    world.eggs = world.eggs.map((egg) => followDecor(egg, before, world.decor));
  }
  return dimensions;
}

/** Copie de `world` aux dimensions `dims` (`setTankDimensionsInPlace`) ; `world` n'est pas modifié. */
export function withTankDimensions(world: World, dims: TankDimensions): World | null {
  const copy = structuredClone(world) as MutableWorld;
  return setTankDimensionsInPlace(copy, dims) === null ? null : copy;
}

/** Bac d'arrivée d'un redimensionnement. */
interface ResizedPlace {
  readonly environment: World['environment'];
  readonly dimensions: TankDimensions;
}

/**
 * Décor `decor` d'un bac de dimensions `from`, réparti dans le bac `place` (#185) : `x` et `z`,
 * comptés depuis le centre, suivent le rapport des dimensions. Un empilement (`decorStacks`)
 * se déplace d'un bloc, comme son premier élément posé sur le sable : ce qui est posé dessus ne
 * glisse pas de son support. Réduire borne ce qui dépasserait : revenir ensuite aux dimensions
 * de départ ne rend pas sa position exacte à un élément borné.
 */
function spreadDecor(
  decor: readonly DecorItem[],
  from: TankDimensions,
  place: ResizedPlace,
): DecorItem[] {
  const scaleX = place.dimensions.width / from.width;
  const scaleZ = place.dimensions.depth / from.depth;
  const spread = decor.map((item) => fitDecorItem(item, item.x * scaleX, item.z * scaleZ, place));
  return decorStacks(decor).map((anchor, n) => {
    if (anchor === n) {
      return spread[n];
    }
    const [item, base, moved] = [decor[n], decor[anchor], spread[anchor]];
    return fitDecorItem(item, moved.x + item.x - base.x, moved.z + item.z - base.z, place);
  });
}

/**
 * Élément `item` posé en (`x`, `z`) et ramené dans le bac `place` ; l'objet d'origine si rien
 * ne change.
 */
function fitDecorItem(item: DecorItem, x: number, z: number, place: ResizedPlace): DecorItem {
  const p = clampDecorPosition(item, x, z, place);
  const elevation = isFloatingPlant(item)
    ? floatAtSurface(item, place).elevation
    : item.elevation === undefined
      ? undefined
      : Math.min(item.elevation, place.dimensions.height);
  if (p === null || (p.x === item.x && p.z === item.z && elevation === item.elevation)) {
    return item;
  }
  return elevation === undefined
    ? { ...item, x: p.x, z: p.z }
    : { ...item, x: p.x, z: p.z, elevation };
}

/**
 * Œuf `egg` déplacé avec l'élément du décor qui le porte : le plus proche à l'horizontale, du
 * genre de sa surface, dans le décor `before` ; `after` est le même décor réparti. Un œuf collé
 * ailleurs (vitre, sol) ne bouge pas.
 */
function followDecor(egg: Egg, before: readonly DecorItem[], after: readonly DecorItem[]): Egg {
  if (egg.surface !== 'plante' && egg.surface !== 'rocher') {
    return egg;
  }
  let nearest = -1;
  let nearestDistance = Infinity;
  before.forEach((item, n) => {
    const distance = Math.hypot(item.x - egg.x, item.z - egg.z);
    if ((item.kind === 'plant') === (egg.surface === 'plante') && distance < nearestDistance) {
      nearest = n;
      nearestDistance = distance;
    }
  });
  if (nearest < 0) {
    return egg;
  }
  const [from, to] = [before[nearest], after[nearest]];
  return { ...egg, x: egg.x + to.x - from.x, z: egg.z + to.z - from.z };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Poisson `fish` (position courante et précédente) ramené dans la boîte `hard` (copie). */
function fitFish(fish: Fish, hard: Box3): Fish {
  return {
    ...fish,
    x: clamp(fish.x, hard.minX, hard.maxX),
    y: clamp(fish.y, hard.minY, hard.maxY),
    z: clamp(fish.z, hard.minZ, hard.maxZ),
    px: clamp(fish.px, hard.minX, hard.maxX),
    py: clamp(fish.py, hard.minY, hard.maxY),
    pz: clamp(fish.pz, hard.minZ, hard.maxZ),
  };
}

/** Granulé `pellet` ramené dans l'eau `water` (copie) : `restY` ≤ `y` ≤ `floatY`. */
function fitPellet(pellet: FoodPellet, water: Box3): FoodPellet {
  const floatY = clamp(pellet.floatY, water.minY, water.maxY);
  const restY = clamp(pellet.restY, water.minY, floatY);
  return {
    ...pellet,
    x: clamp(pellet.x, water.minX, water.maxX),
    z: clamp(pellet.z, water.minZ, water.maxZ),
    floatY,
    restY,
    y: clamp(pellet.y, restY, floatY),
  };
}
