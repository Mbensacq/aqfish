import type { SpeciesId } from './species';

/**
 * Fouille du fond tête en bas, queue relevée (issue #1396, ADR 0222) : le koï et le poisson rouge
 * descendent au ras du fond, basculent, et avancent le museau dans le substrat.
 *
 * Le calendrier et les conditions sont ceux de la fouille du corydora (`sim/behaviors.ts` : un
 * granulé posé, un épisode par fenêtre). La posture, elle, est l'inclinaison même du poisson
 * (`Fish.pitch`), que la nage laisse alors descendre sous `-maxPitch` : elle vient et repart en
 * douceur, même si le dernier granulé disparaît pendant la fouille, et le rendu (hochement,
 * nuage de substrat) se lit d'elle (`digShare`), sans état de plus.
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Espèces qui basculent tête en bas pour fouiller. */
const FLOOR_DIGGERS: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['koi', 'rouge']);

/** Inclinaison de la fouille, museau vers le bas, en radians (43 degrés). */
export const DIG_PITCH = 0.75;

/**
 * Inclinaison de la descente vers le fond, en radians (23 degrés) : plus forte que celle de la nage
 * (`maxPitch`), sinon le poisson rouge n'atteignait pas le fond du bac d'eau froide, plus profond,
 * avant la fin de l'épisode.
 */
export const DIG_DIVE_PITCH = 0.4;

/** Hauteur au-dessus du plancher de nage, en mètres, où la bascule commence. */
export const DIG_REACH = 0.03;

/** Vrai si l'espèce fouille le fond tête en bas. */
export function digsHeadDown(species: SpeciesId): boolean {
  return FLOOR_DIGGERS.has(species);
}

/**
 * Plus forte inclinaison vers le bas d'une espèce, en radians (positive) : `DIG_PITCH` si elle
 * fouille tête en bas, sinon son `maxPitch`.
 */
export function steepestDive(def: { readonly id: SpeciesId; readonly maxPitch: number }): number {
  return digsHeadDown(def.id) ? Math.max(DIG_PITCH, def.maxPitch) : def.maxPitch;
}

/**
 * Inclinaison visée par un poisson en fouille à `height` mètres au-dessus de son plancher de
 * nage : `-DIG_DIVE_PITCH` à `DIG_REACH` et plus, `-DIG_PITCH` au plancher, proportionnelle entre
 * les deux.
 */
export function digPitchGoal(height: number): number {
  const near = Math.min(1, Math.max(0, 1 - height / DIG_REACH));
  return -DIG_DIVE_PITCH - (DIG_PITCH - DIG_DIVE_PITCH) * near;
}

/** Poisson vu par `digShare`. */
export interface Digger {
  readonly species: SpeciesId;
  readonly pitch: number;
}

/**
 * Part de la bascule de `fish`, dans [0, 1] : 0 à l'inclinaison de la descente ou moins et
 * pour les autres espèces, 1 à `DIG_PITCH`.
 */
export function digShare(fish: Digger): number {
  if (!digsHeadDown(fish.species) || !(-fish.pitch > DIG_DIVE_PITCH)) {
    return 0;
  }
  return Math.min(1, (-fish.pitch - DIG_DIVE_PITCH) / (DIG_PITCH - DIG_DIVE_PITCH));
}
