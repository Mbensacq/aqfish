import { assertSeed, deriveSeed } from '../core/random/prng';
import type { SpeciesId } from './species';

/**
 * Bouffée d'air de l'axolotl (issue #1378) : l'axolotl a des poumons ; de temps en temps, il
 * quitte le fond, monte tête en haut jusqu'à la surface, y avale une bulle d'air, puis se laisse
 * redescendre, une petite bulle s'échappant des branchies au début de la descente.
 *
 * Comme le reste de sa marche (`sim/axolotl.ts`), le calendrier est une **fonction pure** de la
 * graine du monde, de l'identifiant et du temps simulé : aucun champ d'état, la sauvegarde ne
 * change pas. Le temps est découpé en périodes de `GULP_PERIOD` secondes (décalées d'une
 * fraction propre à chaque individu) ; une part `GULP_SHARE` des périodes contient une bouffée,
 * qui commence à un instant tiré dans les `GULP_PERIOD − GULP_MIN_GAP` premières secondes.
 * Deux débuts de bouffée sont donc toujours séparés d'au moins `GULP_MIN_GAP` secondes.
 *
 * La bouffée n'a pas lieu pendant un repas (nourriture dans le bac) ni pendant le repos
 * (`restWeight` non nul, `sim/day-rhythm.ts` : l'axolotl n'en a pas aujourd'hui, le geste le
 * respecterait s'il en avait un) : interrompue, l'axolotl reprend aussitôt sa marche.
 *
 * Valeurs de jeu (approximations, pas des mesures) : quelques bouffées par jour simulé
 * (`DEFAULT_DAY_LENGTH_SECONDS`, 1 200 s).
 */

/**
 * Espèces à poumons qui montent avaler de l'air en surface : l'axolotl, depuis le fond, et le
 * triton (#1393, `sim/newt-breath.ts`), depuis sa nage près de la surface.
 */
export const AIR_GULP_WALKERS: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['axolotl', 'triton']);

/** Durée d'une période du calendrier, en secondes simulées. */
export const GULP_PERIOD = 300;
/** Part des périodes qui contiennent une bouffée. */
export const GULP_SHARE = 0.7;
/** Écart minimal entre deux débuts de bouffée d'un même individu, en secondes. */
export const GULP_MIN_GAP = 120;
/** Durées de la montée, de la gobée (bouche ouverte au contact de la surface) et de la descente. */
export const GULP_RISE_SECONDS = 9;
export const GULP_MOUTH_SECONDS = 1.2;
export const GULP_DIVE_SECONDS = 14;
/** Durée de la bulle qui s'échappe des branchies au début de la descente, en secondes. */
export const GILL_BUBBLE_SECONDS = 2.5;
/** Vitesse de montée de la bulle, en m/s. */
export const GILL_BUBBLE_SPEED = 0.05;
/** Distance du museau à la surface en deçà de laquelle la bouche touche l'air, en mètres. */
export const GULP_TOUCH = 0.006;

/** Durée totale d'une bouffée, en secondes. */
export const GULP_DURATION = GULP_RISE_SECONDS + GULP_MOUTH_SECONDS + GULP_DIVE_SECONDS;

/** Durées des étapes d'une bouffée, en secondes. */
export interface GulpTiming {
  readonly rise: number;
  readonly mouth: number;
  readonly dive: number;
}

/** Bouffée de l'axolotl : longue montée depuis le fond. */
const AXOLOTL_TIMING: GulpTiming = {
  rise: GULP_RISE_SECONDS,
  mouth: GULP_MOUTH_SECONDS,
  dive: GULP_DIVE_SECONDS,
};

/**
 * Bouffée du triton (#1393) : il nage déjà près de la surface, le geste est court. Le museau
 * est hors de l'eau pendant la gobée et les bouts voisins de la montée et de la descente, soit
 * 1 à 2 s (approximation de jeu).
 */
export const NEWT_GULP_TIMING: GulpTiming = { rise: 2.4, mouth: 0.8, dive: 2.4 };

/** Durées de la bouffée de `species` (celles de l'axolotl par défaut). */
function timingOf(species: SpeciesId): GulpTiming {
  return species === 'triton' ? NEWT_GULP_TIMING : AXOLOTL_TIMING;
}

/** Étape de la bouffée : aucune, montée, gobée à la surface, descente. */
export type GulpStage = 'aucune' | 'montee' | 'gobee' | 'descente';

/** Étape de la bouffée à un instant, et temps écoulé dans cette étape (secondes). */
export interface GulpMoment {
  stage: GulpStage;
  elapsed: number;
}

/** Ce qui empêche la bouffée : nourriture dans le bac, poids de repos de l'animal. */
export interface GulpGate {
  readonly foodInTank: boolean;
  readonly rest: number;
}

const UINT32_RANGE = 4294967296;
/** Sels des tirages (flux séparés de ceux de la marche). */
const PERIOD_SALT = 0x510e527f;
const START_SALT = 0x9b05688c;

/**
 * Étape prévue par le calendrier de l'individu `id` au temps `time` (sans tenir compte de ce
 * qui l'empêche), écrite dans `out` (aucune allocation) et renvoyée. `timing` : durées des
 * étapes (axolotl par défaut).
 * @throws RangeError si la graine ou l'identifiant n'est pas un entier 32 bits non signé, ou si
 * `time` n'est pas un réel positif ou nul.
 */
export function scheduledGulpAt(
  seed: number,
  id: number,
  time: number,
  out: GulpMoment = { stage: 'aucune', elapsed: 0 },
  timing: GulpTiming = AXOLOTL_TIMING,
): GulpMoment {
  if (!(time >= 0) || !Number.isFinite(time)) {
    throw new RangeError(`time doit être un réel positif ou nul (reçu : ${time})`);
  }
  const individual = deriveSeed((assertSeed(seed) ^ PERIOD_SALT) >>> 0, id);
  const position = time / GULP_PERIOD + individual / UINT32_RANGE;
  const period = Math.floor(position);
  const into = (position - period) * GULP_PERIOD;
  out.stage = 'aucune';
  out.elapsed = 0;
  if (deriveSeed(individual, period >>> 0) / UINT32_RANGE >= GULP_SHARE) {
    return out;
  }
  const draw = deriveSeed((individual ^ START_SALT) >>> 0, period >>> 0) / UINT32_RANGE;
  const since = into - draw * (GULP_PERIOD - GULP_MIN_GAP);
  if (since < 0 || since >= timing.rise + timing.mouth + timing.dive) {
    return out;
  }
  return stageAt(since, timing, out);
}

function stageAt(since: number, timing: GulpTiming, out: GulpMoment): GulpMoment {
  if (since < timing.rise) {
    out.stage = 'montee';
    out.elapsed = since;
  } else if (since < timing.rise + timing.mouth) {
    out.stage = 'gobee';
    out.elapsed = since - timing.rise;
  } else {
    out.stage = 'descente';
    out.elapsed = since - timing.rise - timing.mouth;
  }
  return out;
}

/**
 * Étape de la bouffée de `fish` au temps `time` : celle du calendrier (`scheduledGulpAt`) pour
 * une espèce de `AIR_GULP_WALKERS`, sauf pendant un repas ou le repos (`gate`) : `aucune`.
 */
export function gulpAt(
  fish: { readonly id: number; readonly species: SpeciesId },
  seed: number,
  time: number,
  gate: GulpGate,
  out: GulpMoment = { stage: 'aucune', elapsed: 0 },
): GulpMoment {
  if (!AIR_GULP_WALKERS.has(fish.species) || gate.foodInTank || gate.rest > 0) {
    out.stage = 'aucune';
    out.elapsed = 0;
    return out;
  }
  return scheduledGulpAt(seed, fish.id, time, out, timingOf(fish.species));
}

/** Pose lue par le rendu : position, inclinaison et longueur du corps (m, rad). */
export interface GulpPose {
  readonly id: number;
  readonly species: SpeciesId;
  readonly y: number;
  readonly pitch: number;
}

const MOMENT: GulpMoment = { stage: 'aucune', elapsed: 0 };

/**
 * Ouverture de la bouche d'un animal qui gobe l'air, dans [0, 1] (arche sur la durée de la
 * gobée) : non nulle seulement à l'étape `gobee` du calendrier, museau (à une
 * demi-longueur `halfLength` du centre, selon l'inclinaison) à moins de `GULP_TOUCH` de la
 * surface `surfaceY`. Une bouffée empêchée (repas) laisse l'animal loin de la surface : bouche
 * fermée, sans avoir à relire ce qui l'empêche. Lecture seule, pour le rendu.
 */
export function gulpMouth(
  fish: GulpPose,
  seed: number,
  time: number,
  surfaceY: number,
  halfLength: number,
): number {
  if (!AIR_GULP_WALKERS.has(fish.species) || !(time >= 0) || !Number.isFinite(time)) {
    return 0;
  }
  const timing = timingOf(fish.species);
  const moment = scheduledGulpAt(seed, fish.id, time, MOMENT, timing);
  const snout = fish.y + halfLength * Math.sin(fish.pitch);
  if (moment.stage !== 'gobee' || snout < surfaceY - GULP_TOUCH) {
    return 0;
  }
  return Math.sin((Math.PI * moment.elapsed) / timing.mouth);
}

/**
 * Hauteur parcourue par la bulle des branchies au temps `time`, en mètres, ou −1 sans bulle :
 * pendant les `GILL_BUBBLE_SECONDS` premières secondes de la descente, si l'animal est encore
 * à moins d'une longueur `2 · halfLength` de la surface (il vient d'y être). Axolotl seulement :
 * le triton adulte n'a pas de branchies. Lecture seule.
 */
export function gillBubbleRise(
  fish: GulpPose,
  seed: number,
  time: number,
  surfaceY: number,
  halfLength: number,
): number {
  if (fish.species !== 'axolotl' || !(time >= 0) || !Number.isFinite(time)) {
    return -1;
  }
  const moment = scheduledGulpAt(seed, fish.id, time, MOMENT);
  if (
    moment.stage !== 'descente' ||
    moment.elapsed >= GILL_BUBBLE_SECONDS ||
    fish.y < surfaceY - 2 * halfLength
  ) {
    return -1;
  }
  return GILL_BUBBLE_SPEED * moment.elapsed;
}
