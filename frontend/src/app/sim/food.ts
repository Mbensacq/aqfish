import { deriveSeed, prngNextState, prngOutput } from '../core/random/prng';
import {
  decorElevation,
  decorSpheres,
  rockBaseY,
  rockModel,
  woodBaseY,
  type DecorItem,
  type RockCell,
  type RockModel,
} from './decor';
import { FOOD_KIND_INFO, type FoodKind, type FoodKindInfo } from './food-kind-catalog';
import { slideOffDecor, type RestSurface } from './pellet-slide';
import type { Sphere } from './obstacles';
import { insideShape, type ShapeOutline } from './pond-shape';
import { woodModel } from './wood';
import { SAND_THICKNESS, waterVolume, type Box3 } from './tank';
import { terrainHeightAt, type TerrainSettings } from './terrain';

/**
 * Nourriture déposée au clic (issue #67, ADR 0022) : des granulés qui flottent un instant à
 * la surface, coulent à vitesse lente et constante, se posent sur le sable ou sur le dessus
 * d'un rocher, puis disparaissent après un délai.
 *
 * Les granulés font partie de l'**état sérialisable** du monde (`World.food`) : contrairement
 * aux bulles, ils dépendent des actions de l'utilisateur et non du seul temps. Leur hasard
 * (dispersion autour du point visé, durée de flottaison) est tiré **une fois, au dépôt**, d'un
 * flux séparé dérivé de la graine du monde et de l'identifiant du granulé (`FOOD_STREAM`) :
 * le nourrissage ne consomme jamais le générateur d'un poisson, ni rien à chaque pas. Même
 * graine et mêmes dépôts au même temps simulé donnent donc le même état.
 *
 * Valeurs de jeu (approximations, pas des mesures) : les granulés réels coulent de quelques
 * centimètres par seconde selon leur taille et leur densité.
 */

/** Granulés déposés par un clic (ou une touche). */
export const FOOD_PER_DROP = 5;
/** Nombre maximal de granulés dans le bac ; au-delà, les nouveaux dépôts sont tronqués. */
export const MAX_FOOD = 60;
/** Rayon du disque de dispersion autour du point visé, en mètres. */
export const FOOD_DROP_RADIUS = 0.02;
/** Demi-taille d'un granulé, en mètres : il flotte et se pose à cette hauteur de son centre. */
export const FOOD_RADIUS = 0.002;
/** Durée de flottaison à la surface, tirée dans [min, max) pour chaque granulé, en secondes. */
export const FOOD_MIN_FLOAT_SECONDS = 1.5;
export const FOOD_MAX_FLOAT_SECONDS = 3;
/** Vitesse de chute, constante, en m/s (approximation de jeu). */
export const FOOD_SINK_SPEED = 0.025;
/** Délai avant disparition, une fois posé, en secondes. */
export const FOOD_GROUND_SECONDS = 30;
/** Identifiant du flux de hasard de la nourriture, dérivé de la graine du monde. */
export const FOOD_STREAM = 0xf00d;

/**
 * Granulé : données pures, sérialisables en JSON. Position du centre en mètres (repère du
 * bac), vitesse verticale en m/s (0 en flottaison et une fois posé), âge en secondes depuis
 * le dépôt.
 */
export interface FoodPellet {
  /** Identifiant unique dans le monde (ordre des dépôts). */
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Vitesse verticale : `-sinkSpeed` de son type pendant la chute, 0 sinon. */
  readonly vy: number;
  readonly age: number;
  /** Altitude de flottaison (surface de l'eau moins `FOOD_RADIUS`). */
  readonly floatY: number;
  /** Durée de flottaison, en secondes. */
  readonly floatTime: number;
  /** Altitude où le granulé se pose : sable ou dessus d'un rocher, plus `FOOD_RADIUS`. */
  readonly restY: number;
  /** Type de nourriture (issue #892, `sim/food-kind.ts`) ; absent : paillettes. */
  readonly kind?: FoodKind;
}

type MutablePellet = { -readonly [K in keyof FoodPellet]: FoodPellet[K] };

/** Fiche du type du granulé (`sim/food-kind-catalog.ts`) ; sans type : paillettes. */
function infoOf(pellet: Pick<FoodPellet, 'kind'>): FoodKindInfo {
  return FOOD_KIND_INFO[pellet.kind ?? 'paillettes'];
}

/**
 * Durée de flottaison effective (issue #943) : celle tirée au dépôt pour un type qui flotte
 * d'abord (paillettes), 0 pour un type qui coule aussitôt (granulés coulants, proies).
 */
export function floatSeconds(pellet: FoodPellet): number {
  return infoOf(pellet).floatsFirst ? pellet.floatTime : 0;
}

/** Vitesse de chute du granulé, en m/s, selon son type ; 0 s'il reste à la surface. */
export function sinkSpeed(pellet: Pick<FoodPellet, 'kind'>): number {
  return infoOf(pellet).sinkSpeed;
}

/**
 * Âge auquel le granulé se pose : flottaison puis chute de `floatY` à `restY`. `Infinity`
 * pour un type qui ne coule pas (granulés flottants, #943) : il ne se pose jamais.
 */
export function landingAge(pellet: FoodPellet): number {
  const speed = sinkSpeed(pellet);
  if (speed <= 0) {
    return Number.POSITIVE_INFINITY;
  }
  return floatSeconds(pellet) + Math.max(0, pellet.floatY - pellet.restY) / speed;
}

/**
 * Âge auquel le granulé disparaît (pourri) : `groundSeconds` de son type après s'être posé,
 * ou après sa flottaison s'il ne coule pas.
 */
export function expiryAge(pellet: FoodPellet): number {
  const info = infoOf(pellet);
  const settled = info.sinkSpeed > 0 ? landingAge(pellet) : floatSeconds(pellet);
  return settled + info.groundSeconds;
}

/** Vrai si le granulé est posé (sable ou rocher). */
export function isLanded(pellet: FoodPellet): boolean {
  return pellet.age >= landingAge(pellet);
}

/**
 * Altitude du dessus d'un rocher à la verticale de (x, z), en mètres (repère du bac), ou
 * `null` si aucun voxel du rocher n'est sous ce point. Calculée sur les voxels affichés
 * (`rockModel`), pas sur la forme de collision, plus large.
 */
export function rockTopAt(
  item: DecorItem,
  x: number,
  z: number,
  model: RockModel = rockModel(item.seed, item.scale),
): number | null {
  return voxelTopAt(item, x, z, model, rockBaseY(model.voxelSize) + decorElevation(item));
}

/**
 * Altitude du dessus d'un bois flotté à la verticale de (x, z) (repère du bac), ou `null` si
 * aucun de ses voxels n'est sous ce point : le haut de la branche la plus haute à cet endroit.
 */
export function woodTopAt(item: DecorItem, x: number, z: number): number | null {
  const model = woodModel(item.seed, item.scale);
  return voxelTopAt(item, x, z, model, woodBaseY(model.voxelSize) + decorElevation(item));
}

/** Voxels d'un modèle de rocher ou de bois flotté, dans son repère local. */
interface VoxelModel {
  readonly cells: readonly RockCell[];
  readonly voxelSize: number;
}

/**
 * Dessus des voxels de `model` d'un élément, posé à l'altitude `baseY`, à la verticale de
 * (x, z), ou `null`.
 */
function voxelTopAt(
  item: DecorItem,
  x: number,
  z: number,
  model: VoxelModel,
  baseY: number,
): number | null {
  const { cells, voxelSize: v } = model;
  // Inverse de `decorToTank` : translation puis rotation de -rotation autour de Y.
  const c = Math.cos(item.rotation);
  const s = Math.sin(item.rotation);
  const dx = x - item.x;
  const dz = z - item.z;
  const i = Math.floor((c * dx - s * dz) / v);
  const k = Math.floor((s * dx + c * dz) / v);
  let top = -1;
  for (const cell of cells) {
    if (cell.i === i && cell.k === k && cell.j > top) {
      top = cell.j;
    }
  }
  return top < 0 ? null : baseY + (top + 1) * v;
}

/**
 * Altitude où se pose un granulé tombé à la verticale de (x, z) : le plus haut du sol (sable,
 * ou berge `terrain` de l'eau `water` au paludarium, #140) et des rochers et des bois flottés
 * du décor, plus `FOOD_RADIUS`. Les plantes sont traversées.
 */
export function restHeightAt(
  decor: readonly DecorItem[],
  x: number,
  z: number,
  terrain: TerrainSettings | null = null,
  water: Box3 = DEFAULT_WATER,
): number {
  return restSurface(decor, { water, terrain }).restAt(x, z);
}

/**
 * Surface de pose de `decor` sur le sol de `ground` (#1344) : les voxels et les sphères de
 * collision des rochers et des bois sont construits une fois (`rockModel` n'a pas de cache) pour tous les points testés d'un
 * dépôt. Un granulé est accepté dans l'eau, à `FOOD_RADIUS` des vitres, et dans la forme
 * `ground.outline` d'un bassin non rectangulaire.
 */
function restSurface(decor: readonly DecorItem[], ground: DropGround): RestSurface {
  const { water, terrain, outline } = ground;
  const solids = decor.filter((item) => item.kind !== 'plant');
  const tops = solids.map(solidTopAt);
  let spheres: readonly Sphere[] | null = null;
  const groundAt = (x: number, z: number): number =>
    terrain === null ? SAND_THICKNESS : terrainHeightAt(x, z, terrain, water);
  return {
    restAt: (x, z) => {
      let height = groundAt(x, z);
      for (const top of tops) {
        const y = top(x, z);
        if (y !== null && y > height) {
          height = y;
        }
      }
      return height + FOOD_RADIUS;
    },
    bareAt: (x, z) => groundAt(x, z) + FOOD_RADIUS,
    clearAt: (x, y, z) => {
      spheres ??= solids.flatMap((item) => decorSpheres(item));
      let clear = Infinity;
      for (const sphere of spheres) {
        clear = Math.min(
          clear,
          Math.hypot(x - sphere.x, y - sphere.y, z - sphere.z) - sphere.radius,
        );
      }
      return clear;
    },
    accepts: (x, z) =>
      x >= water.minX + FOOD_RADIUS &&
      x <= water.maxX - FOOD_RADIUS &&
      z >= water.minZ + FOOD_RADIUS &&
      z <= water.maxZ - FOOD_RADIUS &&
      (outline === undefined || insideShape(outline, x, z)),
  };
}

/** Dessus d'un rocher ou d'un bois flotté à la verticale de (x, z), voxels construits une fois. */
function solidTopAt(item: DecorItem): (x: number, z: number) => number | null {
  if (item.kind === 'wood') {
    const model = woodModel(item.seed, item.scale);
    const baseY = woodBaseY(model.voxelSize) + decorElevation(item);
    return (x, z) => voxelTopAt(item, x, z, model, baseY);
  }
  const model = rockModel(item.seed, item.scale);
  return (x, z) => rockTopAt(item, x, z, model);
}

/** Vrai si (x, z) est à l'intérieur du bac (vitres comprises), dans le volume d'eau `water`. */
export function isInsideTank(x: number, z: number, water: Box3 = DEFAULT_WATER): boolean {
  return x >= water.minX && x <= water.maxX && z >= water.minZ && z <= water.maxZ;
}

/** État du monde utile au dépôt : de quoi tirer le hasard, poser les granulés et les ranger. */
export interface FoodState {
  readonly seed: number;
  readonly decor: readonly DecorItem[];
  food: FoodPellet[];
  nextFoodId: number;
}

/**
 * Dépose jusqu'à `FOOD_PER_DROP` granulés autour de (x, z), à la surface, **en modifiant**
 * `state` (`food` et `nextFoodId`), et renvoie le nombre de granulés ajoutés. Un point hors
 * du bac est ignoré (0) ; bac plein : seuls les granulés qui tiennent sous `MAX_FOOD` sont
 * ajoutés. Les granulés restent dans l'eau (dispersion ramenée à l'intérieur des vitres) et se
 * posent sur le sol `terrain` s'il y en a un (`restHeightAt`).
 * @throws RangeError si `x` ou `z` n'est pas un réel fini.
 */
export function dropFoodInPlace(
  state: FoodState,
  x: number,
  z: number,
  water: Box3 = DEFAULT_WATER,
  terrain: TerrainSettings | null = null,
): number {
  return dropPelletsInPlace(state, x, z, { water, terrain }, FOOD_PER_DROP);
}

/** Eau et sol d'un dépôt (`dropPelletsInPlace`). */
export interface DropGround {
  readonly water: Box3;
  readonly terrain: TerrainSettings | null;
  /** Forme d'un bassin non rectangulaire : un granulé qui glisse du décor y reste (#1344). */
  readonly outline?: ShapeOutline;
}

/**
 * Comme `dropFoodInPlace`, mais `pellets` granulés au plus (ramené à [0, `FOOD_PER_DROP`],
 * partie entière) : un lâcher partiel du distributeur, dont la ration se compte au granulé
 * (#1333). Mêmes positions, au granulé près, que les premiers granulés d'un dépôt entier.
 * Un granulé qui tomberait sur un rocher ou un bois glisse au sable libre le plus proche
 * (`slideOffDecor`, #1344).
 * @throws RangeError si `x` ou `z` n'est pas un réel fini.
 */
export function dropPelletsInPlace(
  state: FoodState,
  x: number,
  z: number,
  ground: DropGround,
  pellets: number,
): number {
  const { water } = ground;
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    throw new RangeError(`point de dépôt invalide (reçu : ${x}, ${z})`);
  }
  if (!isInsideTank(x, z, water)) {
    return 0;
  }
  const wanted = Number.isFinite(pellets) ? Math.floor(pellets) : 0;
  const count = Math.max(0, Math.min(wanted, FOOD_PER_DROP, MAX_FOOD - state.food.length));
  const floatY = water.maxY - FOOD_RADIUS;
  const stream = deriveSeed(state.seed, FOOD_STREAM);
  if (count === 0) {
    return 0;
  }
  const surface = restSurface(state.decor, ground);
  for (let n = 0; n < count; n++) {
    const id = state.nextFoodId;
    state.nextFoodId = id + 1;
    // Identifiant ramené sur 32 bits pour la dérivation (au-delà de 2³² dépôts, le hasard
    // reboucle sans conséquence).
    rngState = deriveSeed(stream, id >>> 0);
    const radius = FOOD_DROP_RADIUS * Math.sqrt(nextRandom());
    const angle = 2 * Math.PI * nextRandom();
    const px = clamp(
      x + radius * Math.cos(angle),
      water.minX + FOOD_RADIUS,
      water.maxX - FOOD_RADIUS,
    );
    const pz = clamp(
      z + radius * Math.sin(angle),
      water.minZ + FOOD_RADIUS,
      water.maxZ - FOOD_RADIUS,
    );
    const floatTime =
      FOOD_MIN_FLOAT_SECONDS + (FOOD_MAX_FLOAT_SECONDS - FOOD_MIN_FLOAT_SECONDS) * nextRandom();
    const rest = slideOffDecor(surface, px, pz) ?? { x: px, z: pz };
    state.food.push({
      id,
      x: rest.x,
      y: floatY,
      z: rest.z,
      vy: 0,
      age: 0,
      floatY,
      floatTime,
      restY: Math.min(floatY, surface.restAt(rest.x, rest.z)),
    });
  }
  return count;
}

/**
 * Fait vieillir les granulés de `dt` secondes, **en place** et sans allocation : flottaison,
 * chute à vitesse constante, arrêt à `restY`, puis retrait après `groundSeconds`, à la
 * vitesse et aux durées de leur type (`sim/food-kind-catalog.ts`, #943).
 * L'altitude est une fonction fermée de l'âge (aucun cumul d'erreur sur la position).
 * L'ordre des granulés restants est conservé. Courant (issue #460) : avec `water`, un granulé
 * qui flotte ou coule dérive à la vitesse de l'eau (`currentX`, `currentZ`, m/s), dans `water`.
 *
 * Renvoie la masse des granulés retirés pendant le pas (somme des `pelletMass`, chacune
 * multipliée par la charge `rotLoad` de son type, #943 ; 0 si aucun) : nourriture non mangée
 * qui se décompose dans l'eau (issue #638, `sim/food-decay.ts`).
 */
export function stepFoodInPlace(
  food: FoodPellet[],
  dt: number,
  currentX = 0,
  currentZ = 0,
  water: Box3 | null = null,
): number {
  let kept = 0;
  let decayed = 0;
  // Compactage en place : `kept` ne dépasse jamais l'indice lu.
  for (const item of food) {
    const pellet = item as MutablePellet;
    pellet.age += dt;
    if (pellet.age >= expiryAge(pellet)) {
      decayed += pelletMass(pellet) * infoOf(pellet).rotLoad;
      continue;
    }
    const speed = sinkSpeed(pellet);
    const floating = floatSeconds(pellet);
    const fall = speed * Math.max(0, pellet.age - floating);
    const sinking = speed > 0 && pellet.age > floating && pellet.floatY - fall > pellet.restY;
    pellet.y = Math.max(pellet.restY, pellet.floatY - fall);
    pellet.vy = sinking ? -speed : 0;
    if (water !== null && pellet.y > pellet.restY) {
      // Courant (issue #460) : le granulé qui flotte ou coule suit l'eau ; posé, il reste.
      pellet.x = clamp(pellet.x + currentX * dt, water.minX, water.maxX);
      pellet.z = clamp(pellet.z + currentZ * dt, water.minZ, water.maxZ);
    }
    food[kept++] = pellet;
  }
  food.length = kept;
  return decayed;
}

const DEFAULT_WATER = waterVolume();

/** État du tirage en cours (`dropFoodInPlace`) : module, pour ne créer aucune fermeture. */
let rngState = 0;

function nextRandom(): number {
  rngState = prngNextState(rngState);
  return prngOutput(rngState) / 4294967296;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Formes des granulés (issue #226) : **grain** (petit cube), **flocon** (plaquette fine et
 * large), **paillette** (éclat fin et petit). Données de simulation pures : le rendu en tire
 * le maillage (`render/food-layer.ts`).
 */
export const FOOD_SHAPES = ['grain', 'flocon', 'paillette'] as const;

export type FoodShape = (typeof FOOD_SHAPES)[number];

/** Nombre de nuances de granulé (`FoodLook.shade`, de 0 à `FOOD_SHADE_COUNT - 1`). */
export const FOOD_SHADE_COUNT = 3;

/** Facteurs de taille d'un granulé, proches les uns des autres. */
export const FOOD_SIZE_FACTORS = [0.85, 1, 1.15] as const;

/** Nombre d'orientations d'un granulé autour de la verticale (quarts de tour divisés). */
export const FOOD_TURN_STEPS = 4;

/**
 * Aspect d'un granulé : forme, nuance (indice de teinte), facteur de taille et rotation
 * autour de la verticale (radians, dans [0, π/2)).
 */
export interface FoodLook {
  readonly shape: FoodShape;
  readonly shade: number;
  readonly size: number;
  readonly turn: number;
}

/** Clé du hachage de l'aspect des granulés (indépendante de la graine du monde). */
export const FOOD_LOOK_STREAM = 0x6a1e;

/**
 * Aspect du granulé d'identifiant `id` (issue #226), tiré d'un hachage de l'identifiant
 * seul : déterministe, sans état, et sans toucher au flux aléatoire de la simulation (ni au
 * dépôt, ni aux poissons). Le même granulé garde donc le même aspect d'une image à l'autre,
 * après un rechargement de sauvegarde et quel que soit l'ordre des granulés.
 *
 * Répartition : moitié de grains, 30 % de flocons, 20 % de paillettes ; nuances et tailles
 * équiprobables. Un identifiant non entier ou négatif est ramené sur 32 bits (`id >>> 0`).
 */
export function foodLook(id: number): FoodLook {
  const h = deriveSeed(FOOD_LOOK_STREAM, id >>> 0);
  const shapeRoll = (h & 0xff) / 256;
  const shape: FoodShape = shapeRoll < 0.5 ? 'grain' : shapeRoll < 0.8 ? 'flocon' : 'paillette';
  const shade = ((h >>> 8) & 0xff) % FOOD_SHADE_COUNT;
  const size = FOOD_SIZE_FACTORS[((h >>> 16) & 0xff) % FOOD_SIZE_FACTORS.length];
  const turn = (((h >>> 24) & 0xff) % FOOD_TURN_STEPS) * (Math.PI / 2 / FOOD_TURN_STEPS);
  return { shape, shade, size, turn };
}

/**
 * Masse relative du granulé `pellet` (issue #638) : cube de son facteur de taille
 * (`foodLook`), 1 pour un granulé de taille moyenne. Toujours strictement positive et finie.
 */
export function pelletMass(pellet: Pick<FoodPellet, 'id'>): number {
  const size = foodLook(pellet.id).size;
  return size * size * size;
}
