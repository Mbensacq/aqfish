import type { Fish } from '../sim/swimmer';
import type { SpeciesId } from '../sim/species';
import type { TankDimensions, Vec3 } from './camera-presets';

/**
 * Suivi d'un animal par la caméra (#893) : fonctions pures qui choisissent l'animal, lisent
 * sa position affichée et rapprochent la cible de la caméra de lui, avec lissage. La caméra
 * (`CameraController.stepFollow`) applique le résultat ; rien n'est sauvegardé.
 */

/**
 * Constante de temps du lissage (s réelles) : la cible parcourt 63 % de l'écart en ce temps,
 * 95 % en trois fois ce temps. Assez court pour ne pas perdre un poisson rapide.
 */
export const FOLLOW_SMOOTHING_SECONDS = 0.35;

/**
 * Rapprochement au début du suivi : la caméra vient à 70 % de sa distance d'alors, sans passer
 * sous la borne de zoom minimale. Elle reste hors du bac (vue cadrée sur l'animal, le bac
 * autour), au lieu de plonger dans l'eau contre la vitre.
 */
export const FOLLOW_ZOOM = 0.7;

/** Distance caméra-animal visée par le suivi, depuis la distance `current` du début du suivi. */
export function followGoalDistance(current: number, minDistance: number): number {
  return Number.isFinite(current) && current > 0
    ? Math.max(minDistance, current * FOLLOW_ZOOM)
    : minDistance;
}

/** Cible et distance de la caméra suiveuse, réécrites à chaque image (sans allocation). */
export interface FollowFrame {
  readonly target: [number, number, number];
  distance: number;
}

/** Ce que reçoit un pas de suivi : la pose courante, l'animal et la distance visée. */
export interface FollowStep {
  /** Cible courante de la caméra. */
  readonly target: Vec3;
  /** Distance courante caméra-cible. */
  readonly distance: number;
  /** Position affichée de l'animal suivi. */
  readonly animal: Vec3;
  /** Bac : la cible reste dans ses parois, même si l'animal en sort (saut, bord). */
  readonly dimensions: TankDimensions;
  /** Distance caméra-animal visée. */
  readonly goalDistance: number;
  /** Temps réel écoulé depuis l'image précédente, en secondes. */
  readonly dtSeconds: number;
  /** Faux avec « Réduire les mouvements » (#406) : la cible rejoint l'animal d'un coup. */
  readonly smooth: boolean;
}

/**
 * Part de l'écart parcourue en `dtSeconds` : 1 sans lissage, `1 − e^(−dt/τ)` sinon ; 0 pour
 * un pas nul, négatif ou non fini (aucun saut après une pause).
 */
export function followBlend(dtSeconds: number, smooth: boolean): number {
  if (!smooth) {
    return 1;
  }
  if (!(dtSeconds > 0) || !Number.isFinite(dtSeconds)) {
    return 0;
  }
  return 1 - Math.exp(-dtSeconds / FOLLOW_SMOOTHING_SECONDS);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Pas de suivi écrit dans `out` : cible rapprochée de l'animal (ramené dans les parois du bac)
 * et distance rapprochée de la distance visée, de la part `followBlend`. Renvoie `out`.
 */
export function followStepInto(step: FollowStep, out: FollowFrame): FollowFrame {
  const t = followBlend(step.dtSeconds, step.smooth);
  const { width, height, depth } = step.dimensions;
  const goalX = clamp(step.animal[0], -width / 2, width / 2);
  const goalY = clamp(step.animal[1], 0, height);
  const goalZ = clamp(step.animal[2], -depth / 2, depth / 2);
  out.target[0] = step.target[0] + (goalX - step.target[0]) * t;
  out.target[1] = step.target[1] + (goalY - step.target[1]) * t;
  out.target[2] = step.target[2] + (goalZ - step.target[2]) * t;
  out.distance = step.distance + (step.goalDistance - step.distance) * t;
  return out;
}

/**
 * Animal à suivre pour l'espèce demandée : le premier vivant de cette espèce dans l'ordre du
 * monde (stable d'une image à l'autre), `null` s'il n'y en a aucun.
 */
export function firstOfSpecies(entities: readonly Fish[], species: SpeciesId): Fish | null {
  return entities.find((fish) => fish.species === species) ?? null;
}

/**
 * Animal suivi, retrouvé par son identifiant parmi les vivants ; `null` s'il est mort ou
 * retiré du bac (le suivi s'arrête alors).
 */
export function followedFish(entities: readonly Fish[], id: number): Fish | null {
  for (const fish of entities) {
    if (fish.id === id) {
      return fish;
    }
  }
  return null;
}

/**
 * Position affichée de `fish`, interpolée entre le pas précédent et le courant comme le rendu
 * des poissons (`alpha` dans [0, 1]), écrite dans `out`. Renvoie `out`.
 */
export function shownPositionInto(
  fish: Fish,
  alpha: number,
  out: [number, number, number],
): [number, number, number] {
  const a = clamp(Number.isFinite(alpha) ? alpha : 1, 0, 1);
  out[0] = fish.px + (fish.x - fish.px) * a;
  out[1] = fish.py + (fish.y - fish.py) * a;
  out[2] = fish.pz + (fish.z - fish.pz) * a;
  return out;
}
