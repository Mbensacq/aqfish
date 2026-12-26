import { decorBaseY, decorVoxels, type DecorItem } from './decor';
import type { Vec3 } from './flocking';
import { grazeOneInPlace, type GrazedWater, type Grazer, type GrazingAnimal } from './grazing';
import { advancePhase, clamp, wrapAngle } from './motion';
import { obstacleDistance, type Obstacle } from './obstacles';
import { approx } from './sheet-field';
import type { SpeciesDefinition } from './species';
import type { Box3 } from './tank';
import { tailBeatRate } from './undulation';

/**
 * Picorage de la roche (issue #1394) : le chirurgien bleu qui a faim et passe près d'une roche
 * s'y arrête, museau contre la pierre, le corps incliné, et picore les algues.
 *
 * Le calendrier des épisodes est celui des comportements d'espèce (`sim/behaviors.ts`, sans
 * état) ; ce module en porte les règles pures : points d'arrêt autour des roches du décor
 * (`rockSpots`), choix du point (`nearestRockSpot`), arrêt (`holdAtRockInPlace`) et coups de
 * bec (`pecksDuring`). Les algues du jeu sont des plaques sur les vitres (`sim/algae.ts`) ; la
 * roche n'en porte pas : chaque coup de bec est pris sur la couverture du bac.
 *
 * La simulation garde le poisson dans ses bornes (inclinaison au plus `maxPitch`, que les
 * sauvegardes vérifient) ; le rendu penche davantage le corps (`ROCK_GRAZE_TILT`,
 * `render/rock-graze-pose.ts`). Valeurs de jeu (approximations, pas des mesures).
 */

/** Inclinaison du corps au rendu, museau vers le bas (rad, environ 34°). */
export const ROCK_GRAZE_TILT = 0.6;
/** Distance du poisson à un point d'arrêt en deçà de laquelle il y va (m). */
export const ROCK_NEAR = 0.35;
/** Distance au point d'arrêt en deçà de laquelle il cesse de nager et s'y pose (m). */
export const ROCK_HOLD_REACH = 0.05;
/** Distance au point d'arrêt en deçà de laquelle le museau touche la roche (m). */
export const ROCK_CONTACT = 0.012;
/** Écart de cap au-delà duquel le museau n'est pas face à la roche (rad). */
export const ROCK_CONTACT_YAW = 0.3;
/** Durée d'un coup de bec, contact puis recul (s). */
export const PECK_PERIOD = 0.9;
/** Couverture d'algues mangée au plus par coup de bec, toutes plaques confondues. */
export const PECK_COVER = 0.01;

/** Rappel vers le point d'arrêt (1/s) et vitesse de virage sur place (rad/s). */
const SETTLE_RATE = 3;
const SETTLE_TURN = 2.5;
/** Points d'arrêt essayés autour d'une roche, répartis régulièrement à partir de l'axe +X. */
const SPOT_ANGLES = 8;
/** Hauteur visée sur la roche, en part de sa hauteur. */
const AIM_HEIGHT = 0.6;
/** Recherche de la surface de la roche : départ et pas, en mètres. */
const MARCH_START = 0.4;
const MARCH_STEP = 0.002;
/** Écart minimal entre le centre du poisson arrêté et tout obstacle (m). */
const SPOT_CLEARANCE = 0.01;
/** Un point d'arrêt est pris si un congénère en est plus proche, à moins de cette distance (m). */
const CLAIM_RADIUS = 0.12;

/** Point d'arrêt : centre du poisson (x, y, z), cap, et point de la roche touché du museau. */
export interface RockSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly mouth: Readonly<Vec3>;
}

/**
 * Ce qu'un coup de bec prend, avec les règles du broutage (`sim/grazing.ts`) : une bouchée par
 * seconde de « pas », donc `PECK_COVER`. Hors de `GRAZERS` : lui ne mange que posé à la roche.
 */
const PECKER: Grazer = Object.freeze({
  rate: approx(PECK_COVER),
  hardAlgae: approx(true),
  starves: approx(false),
});

/**
 * Part moyenne du temps passée à picorer, pour l'avance à gros pas, qui n'a pas de nage
 * (`grazeRocksCoarseInPlace`) : épisodes d'environ la moitié du temps, le jour seulement.
 */
export const PECK_DUTY = 0.25;

/** Roche `item` telle que dessinée : base, hauteur, et voxel plein ou non en un point du bac. */
function rockProbe(item: DecorItem): {
  readonly height: number;
  readonly baseY: number;
  readonly solidAt: (x: number, y: number, z: number) => boolean;
} {
  const { voxelSize: v, cells } = decorVoxels(item);
  const full = new Set(cells.map((c) => `${c.i},${c.j},${c.k}`));
  const baseY = decorBaseY(item);
  const cos = Math.cos(item.rotation);
  const sin = Math.sin(item.rotation);
  return {
    baseY,
    height: v * cells.reduce((top, c) => Math.max(top, c.j + 1), 0),
    // Inverse de `decorToTank`.
    solidAt: (x, y, z) => {
      const dx = x - item.x;
      const dz = z - item.z;
      const i = Math.floor((cos * dx - sin * dz) / v);
      const j = Math.floor((y - baseY) / v);
      const k = Math.floor((sin * dx + cos * dz) / v);
      return full.has(`${i},${j},${k}`);
    },
  };
}

/**
 * Points d'arrêt autour des roches (`kind: 'rock'`) de `decor`, pour un poisson de longueur
 * `bodyLength` : huit directions par roche, corps incliné de `ROCK_GRAZE_TILT`, museau sur le
 * premier voxel rencontré. Un point hors de `hard` ou dans un obstacle est écarté. Pur.
 */
export function rockSpots(
  decor: readonly DecorItem[],
  obstacles: readonly Obstacle[],
  hard: Box3,
  bodyLength: number,
): RockSpot[] {
  const spots: RockSpot[] = [];
  const down = Math.sin(ROCK_GRAZE_TILT);
  const flat = Math.cos(ROCK_GRAZE_TILT);
  for (const item of decor) {
    if (item.kind !== 'rock') {
      continue;
    }
    const rock = rockProbe(item);
    const aimY = rock.baseY + AIM_HEIGHT * rock.height;
    for (let n = 0; n < SPOT_ANGLES; n++) {
      const yaw = wrapAngle((2 * Math.PI * n) / SPOT_ANGLES);
      const dx = Math.cos(yaw) * flat;
      const dz = Math.sin(yaw) * flat;
      for (let s = MARCH_START; s >= 0; s -= MARCH_STEP) {
        const mouth = { x: item.x - dx * s, y: aimY + down * s, z: item.z - dz * s };
        if (!rock.solidAt(mouth.x, mouth.y, mouth.z)) {
          continue;
        }
        const half = bodyLength / 2;
        const spot = {
          x: mouth.x - dx * half,
          y: mouth.y + down * half,
          z: mouth.z - dz * half,
          yaw,
          mouth,
        };
        if (isInside(spot, hard) && isClear(spot, obstacles)) {
          spots.push(spot);
        }
        break;
      }
    }
  }
  return spots;
}

function isInside(p: Vec3, box: Box3): boolean {
  return (
    p.x >= box.minX &&
    p.x <= box.maxX &&
    p.y >= box.minY &&
    p.y <= box.maxY &&
    p.z >= box.minZ &&
    p.z <= box.maxZ
  );
}

const SCRATCH_NORMAL: Vec3 = { x: 0, y: 0, z: 0 };

function isClear(p: Vec3, obstacles: readonly Obstacle[]): boolean {
  return obstacles.every(
    (o) => obstacleDistance(o, p.x, p.y, p.z, SCRATCH_NORMAL) >= SPOT_CLEARANCE,
  );
}

/**
 * Points d'arrêt déjà calculés, par tableau d'obstacles : ni lui ni le décor ne sont modifiés en
 * place, un changement de décor donne un nouveau tableau (comme `cachedTerritoryHome`).
 */
const SPOTS = new WeakMap<
  readonly Obstacle[],
  { readonly hard: Box3; readonly bodyLength: number; readonly spots: readonly RockSpot[] }
>();

/** `rockSpots` mis en cache : recalculé si les obstacles, les bornes ou la taille changent. */
export function cachedRockSpots(
  decor: readonly DecorItem[],
  obstacles: readonly Obstacle[],
  hard: Box3,
  bodyLength: number,
): readonly RockSpot[] {
  const known = SPOTS.get(obstacles);
  if (known !== undefined && known.hard === hard && known.bodyLength === bodyLength) {
    return known.spots;
  }
  const spots = rockSpots(decor, obstacles, hard, bodyLength);
  SPOTS.set(obstacles, { hard, bodyLength, spots });
  return spots;
}

/** Animal vu par le choix d'un point d'arrêt. */
interface Placed extends Vec3 {
  readonly id: number;
  readonly species: string;
}

/**
 * Point d'arrêt le plus proche de `fish`, à moins de `ROCK_NEAR` (le premier à égalité), hors de
 * ceux qu'un congénère de `fishes` occupe déjà (`CLAIM_RADIUS`) ; `null` si aucun.
 */
export function nearestRockSpot(
  fish: Placed,
  spots: readonly RockSpot[],
  fishes: readonly Placed[],
): RockSpot | null {
  let best: RockSpot | null = null;
  let bestD2 = ROCK_NEAR * ROCK_NEAR;
  for (const spot of spots) {
    const d2 = distance2(fish, spot);
    if (d2 < bestD2 && !isClaimed(spot, fish, d2, fishes)) {
      best = spot;
      bestD2 = d2;
    }
  }
  return best;
}

function isClaimed(spot: RockSpot, fish: Placed, d2: number, fishes: readonly Placed[]): boolean {
  const limit = Math.min(d2, CLAIM_RADIUS * CLAIM_RADIUS);
  for (const other of fishes) {
    if (other.id !== fish.id && other.species === fish.species && distance2(other, spot) < limit) {
      return true;
    }
  }
  return false;
}

function distance2(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return dx * dx + dy * dy + dz * dz;
}

/** Vrai si `fish` est assez près de `spot` pour cesser de nager (`ROCK_HOLD_REACH`). */
export function reachesRockSpot(fish: Vec3, spot: RockSpot): boolean {
  return distance2(fish, spot) < ROCK_HOLD_REACH * ROCK_HOLD_REACH;
}

/** Champs du poisson réécrits par l'arrêt (pas de nage remplacé). */
interface Holder extends Vec3 {
  yaw: number;
  pitch: number;
  speed: number;
  turn: number;
  phase: number;
}

/**
 * Pas d'arrêt à la roche, à la place de la nage (`stepFish`) : le poisson glisse vers `spot`,
 * se tourne vers la roche et s'incline jusqu'à `maxPitch`, museau vers le bas. Aucun tirage.
 * Reste dans `hard`.
 */
export function holdAtRockInPlace(
  fish: Holder,
  def: SpeciesDefinition,
  dt: number,
  hard: Box3,
  spot: RockSpot,
): void {
  const k = Math.min(1, SETTLE_RATE * dt);
  fish.x = clamp(fish.x + (spot.x - fish.x) * k, hard.minX, hard.maxX);
  fish.y = clamp(fish.y + (spot.y - fish.y) * k, hard.minY, hard.maxY);
  fish.z = clamp(fish.z + (spot.z - fish.z) * k, hard.minZ, hard.maxZ);
  fish.pitch = Math.max(-def.maxPitch, fish.pitch - SETTLE_RATE * def.maxPitch * dt);
  const step = SETTLE_TURN * dt;
  fish.yaw = wrapAngle(fish.yaw + clamp(wrapAngle(spot.yaw - fish.yaw), -step, step));
  fish.speed = def.minSpeed;
  fish.turn = 0;
  fish.phase = advancePhase(fish.phase, tailBeatRate(def, fish.speed), dt);
}

/** Vrai si le museau de `fish`, arrêté à `spot`, touche la roche : posé et tourné vers elle. */
export function touchesRock(fish: Vec3 & { readonly yaw: number }, spot: RockSpot): boolean {
  return (
    distance2(fish, spot) < ROCK_CONTACT * ROCK_CONTACT &&
    Math.abs(wrapAngle(spot.yaw - fish.yaw)) < ROCK_CONTACT_YAW
  );
}

/** Avancement du coup de bec au temps `time`, dans [0, 1[ (0 : museau sur la roche). */
export function peckPhase(time: number, fishId: number): number {
  const turns = time / PECK_PERIOD + (fishId % 7) / 7;
  return turns - Math.floor(turns);
}

/**
 * Vrai si un coup de bec de `fishId` tombe au pas `dt` qui finit au temps `time`. Le pas est
 * centré sur `time` : un coup de bec pile sur un pas n'est compté qu'une fois malgré l'arrondi.
 */
export function pecksDuring(time: number, dt: number, fishId: number): boolean {
  return peckPhase(time + dt / 2, fishId) * PECK_PERIOD < dt;
}

/**
 * Un coup de bec, **en modifiant** `water` et la faim de `animal` : `PECK_COVER` de couverture au
 * plus, règles de `sim/grazing.ts`. Renvoie la couverture mangée.
 */
export function peckInPlace(water: GrazedWater, animal: GrazingAnimal): number {
  return grazeOneInPlace(water, animal, PECKER, 1);
}

/** Broutage moyen d'un animal sur un gros pas `dt` (`PECK_DUTY`), sans nage ni coup de bec. */
export function peckCoarseInPlace(water: GrazedWater, animal: GrazingAnimal, dt: number): number {
  return grazeOneInPlace(water, animal, PECKER, (dt * PECK_DUTY) / PECK_PERIOD);
}
