import { tapStressed, type GlassTapState } from './glass-tap';
import {
  HUNGRY_AVERAGE,
  readHealth,
  readHunger,
  showsDisease,
  SICK_HEALTH,
  type HealthSubject,
} from './health-summary';
import type { Mutable, World } from './world-types';

/**
 * Humeur de l'animal suivi (issue #909) : un mot qui résume sa faim, sa santé, son stress et le
 * dernier événement du bac. Fonctions pures, sans hasard ni horloge ; rien ici n'écrit dans le
 * monde ni ne change la simulation (lecture seule pour l'interface).
 *
 * Priorité, de la plus forte à la plus faible : malade > affamé > craintif > curieux > paisible.
 * - **malade** : santé au plus `SICK_HEALTH` ou maladie visible (comme la synthèse de santé) ;
 * - **affamé** : faim d'au moins `HUNGRY_AVERAGE` (seuil de la jauge de faim) ;
 * - **craintif** : il fuit un tapotement sur la vitre, les tapotements récents stressent le bac
 *   (`tapStressed`), ou un corps repose dans le bac (dernière mort) ;
 * - **curieux** : de la nourriture est dans l'eau (dernier nourrissage) ;
 * - **paisible** : sinon.
 */

/** Humeurs, de la plus prioritaire à la moins prioritaire. */
export const MOODS = ['malade', 'affame', 'craintif', 'curieux', 'paisible'] as const;

export type Mood = (typeof MOODS)[number];

/** Libellés d'une humeur, accordés au genre de l'espèce (`SPECIES_LABELS`). */
export interface MoodLabel {
  readonly masculine: string;
  readonly feminine: string;
}

/** Libellés en français de chaque humeur. */
export const MOOD_LABELS: Readonly<Record<Mood, MoodLabel>> = {
  malade: { masculine: 'malade', feminine: 'malade' },
  affame: { masculine: 'affamé', feminine: 'affamée' },
  craintif: { masculine: 'craintif', feminine: 'craintive' },
  curieux: { masculine: 'curieux', feminine: 'curieuse' },
  paisible: { masculine: 'paisible', feminine: 'paisible' },
};

/** Animal vu par l'humeur : identifiant (fuite d'un tapotement), faim, santé et maladies. */
export interface MoodSubject extends HealthSubject {
  readonly id: number;
}

/** Ce que l'humeur lit du bac : temps, stress et derniers événements. */
export interface MoodBilan {
  /** Temps simulé, en secondes. */
  readonly time: number;
  /** Dernier tapotement sur la vitre (`World.glassTap`) ; `undefined` : aucun n'agit. */
  readonly glassTap: GlassTapState | undefined;
  /** Vrai si de la nourriture est dans l'eau (dernier nourrissage). */
  readonly foodInWater: boolean;
  /** Vrai si un corps repose dans le bac (dernière mort). */
  readonly deadInTank: boolean;
}

/** Humeur de `animal` dans le bac décrit par `bilan`. */
export function moodOf(animal: MoodSubject, bilan: MoodBilan): Mood {
  if (readHealth(animal.health) <= SICK_HEALTH || showsDisease(animal)) {
    return 'malade';
  }
  if (readHunger(animal.hunger) >= HUNGRY_AVERAGE) {
    return 'affame';
  }
  if (isFearful(animal.id, bilan)) {
    return 'craintif';
  }
  return bilan.foodInWater ? 'curieux' : 'paisible';
}

/** Libellé de `mood` accordé au genre de l'espèce. */
export function moodLabel(mood: Mood, feminine: boolean): string {
  const label = MOOD_LABELS[mood];
  return feminine ? label.feminine : label.masculine;
}

/** Réécrit `out` avec le bilan d'humeur de `world` (sans allocation) ; renvoie `out`. */
export function moodBilanInto(world: World, out: Mutable<MoodBilan>): MoodBilan {
  out.time = world.time;
  out.glassTap = world.glassTap;
  out.foodInWater = world.food.length > 0;
  out.deadInTank = (world.dead?.length ?? 0) > 0;
  return out;
}

/** Vrai si l'animal `id` fuit encore un tapotement, si le bac est stressé ou endeuillé. */
function isFearful(id: number, bilan: MoodBilan): boolean {
  if (bilan.deadInTank || tapStressed(bilan.glassTap, bilan.time)) {
    return true;
  }
  const tap = bilan.glassTap;
  if (tap === undefined) {
    return false;
  }
  const elapsed = bilan.time - tap.at;
  return tap.startled.some(
    (startle) => startle.id === id && elapsed >= 0 && elapsed < startle.seconds,
  );
}
