import { clampIntensity } from './daylight';
import type { Vec3 } from './flocking';
import type { FoodPellet } from './food';
import { advancePhase, clamp, wrapAngle } from './motion';
import type { SpeciesDefinition } from './species';
import type { Box3 } from './tank';
import { tailBeatRate } from './undulation';

/**
 * Guet à l'entrée du terrier (issue #1380) : le gobie à crevette (`gobie`) passe une partie de
 * la journée à l'entrée de son terrier, dans le sable, le corps caché et la tête dehors ; il
 * suit des yeux l'animal le plus proche, jaillit pour attraper un granulé tout proche, puis
 * rentre.
 *
 * Le calendrier des épisodes est celui des comportements d'espèce (`sim/behaviors.ts`, sans
 * état) ; ce module en porte les règles pures : granulé visé par la sortie, voisin suivi,
 * immobilité au terrier (`holdInBurrowInPlace`), et la posture du rendu (corps enfoncé dans le
 * sable, `burrowEmergence`). La simulation garde le poisson **dans ses bornes de nage** (au ras
 * du sable, inclinaison permise) : sauvegardes inchangées. Seul le rendu l'enfonce.
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Intensité du jour en deçà de laquelle il n'y a ni guet ni sortie (la nuit, il dort). */
export const WATCH_MIN_LIGHT = 0.5;
/** Un granulé à moins de cette distance de l'entrée du terrier déclenche la sortie (m). */
export const WATCH_DART_RADIUS = 0.15;
/** Distance horizontale au terrier en deçà de laquelle le poisson s'y tient (m). */
export const BURROW_REACH = 0.03;
/** Rayon dans lequel le guetteur suit des yeux un autre animal (m). */
export const WATCH_LOOK_RADIUS = 0.35;
/** Rappel vers l'entrée du terrier pendant le guet (1/s). */
export const WATCH_SETTLE_RATE = 3;
/** Vitesse de virage de la tête vers l'animal suivi (rad/s). */
export const WATCH_TURN_RATE = 1.5;
/** Inclinaison du corps dans le terrier, museau vers le haut (rad), au rendu. */
export const WATCH_PITCH = 1.25;
/** Part de la longueur du corps qui dépasse du sable au guet, au rendu. */
export const WATCH_HEAD_OUT = 0.3;

/** Le guetteur se tient au terrier : entrée (x, z, ras du sable `y`) et animal suivi. */
export interface BurrowHold {
  x: number;
  y: number;
  z: number;
  /** Vrai si un animal est suivi des yeux, à (`lookX`, `lookZ`). */
  look: boolean;
  lookX: number;
  lookZ: number;
}

/** Vrai s'il fait assez jour pour guetter (`WATCH_MIN_LIGHT`) ; absent : plein jour. */
export function watchLight(intensity: number | undefined): boolean {
  return intensity === undefined || clampIntensity(intensity) >= WATCH_MIN_LIGHT;
}

/**
 * Granulé le plus proche de l'entrée `home`, strictement à moins de `radius` (le premier du
 * tableau à égalité), ou `null` : déterministe, ne dépend que des positions.
 */
export function dartPellet(
  home: Vec3,
  food: readonly FoodPellet[],
  radius: number,
): FoodPellet | null {
  let best: FoodPellet | null = null;
  let bestD2 = radius * radius;
  for (const pellet of food) {
    const dx = pellet.x - home.x;
    const dy = pellet.y - home.y;
    const dz = pellet.z - home.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = pellet;
    }
  }
  return best;
}

/** Position d'un animal (voisin suivi des yeux). */
interface Placed {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Animal le plus proche de `self` (autre que lui), strictement à moins de `WATCH_LOOK_RADIUS`,
 * écrit dans `out.look`, `out.lookX`, `out.lookZ`.
 */
export function lookAtNearestInPlace(
  self: Placed,
  others: readonly Placed[],
  out: BurrowHold,
): void {
  out.look = false;
  let bestD2 = WATCH_LOOK_RADIUS * WATCH_LOOK_RADIUS;
  for (const other of others) {
    if (other.id === self.id) {
      continue;
    }
    const dx = other.x - self.x;
    const dy = other.y - self.y;
    const dz = other.z - self.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      out.look = true;
      out.lookX = other.x;
      out.lookZ = other.z;
    }
  }
}

/** Champs du poisson réécrits par le guet (pas de nage remplacé). */
interface Holder {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  speed: number;
  turn: number;
  phase: number;
}

/**
 * Pas de guet, à la place de la nage (`stepFish`, après la pose précédente et la faim) : le
 * poisson glisse vers l'entrée `hold` (rappel `WATCH_SETTLE_RATE`), reste à plat, à sa
 * vitesse minimale, et tourne la tête vers l'animal suivi (au plus `WATCH_TURN_RATE`). Aucun
 * tirage : rien n'est pris au générateur du poisson. Reste dans `hard`.
 */
export function holdInBurrowInPlace(
  fish: Holder,
  def: SpeciesDefinition,
  dt: number,
  hard: Box3,
  hold: BurrowHold,
): void {
  const k = Math.min(1, WATCH_SETTLE_RATE * dt);
  fish.x = clamp(fish.x + (hold.x - fish.x) * k, hard.minX, hard.maxX);
  fish.y = clamp(fish.y + (hold.y - fish.y) * k, hard.minY, hard.maxY);
  fish.z = clamp(fish.z + (hold.z - fish.z) * k, hard.minZ, hard.maxZ);
  fish.pitch -= fish.pitch * k;
  if (hold.look) {
    const goal = Math.atan2(hold.lookZ - fish.z, hold.lookX - fish.x);
    const step = WATCH_TURN_RATE * dt;
    fish.yaw = wrapAngle(fish.yaw + clamp(wrapAngle(goal - fish.yaw), -step, step));
  }
  fish.speed = def.minSpeed;
  fish.turn = 0;
  fish.phase = advancePhase(fish.phase, tailBeatRate(def, fish.speed), dt);
}

/**
 * Part du corps rentrée dans le terrier au rendu, dans [0, 1] : 1 à l'entrée, 0 à
 * `BURROW_REACH` ou plus (distance horizontale `distance`, m).
 */
export function burrowEmergence(distance: number): number {
  if (!(distance >= 0)) {
    return 0;
  }
  return distance >= BURROW_REACH ? 0 : 1 - distance / BURROW_REACH;
}
