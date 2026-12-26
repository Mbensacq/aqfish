import { AIR_GULP_WALKERS, gulpAt, NEWT_GULP_TIMING, type GulpMoment } from './axolotl-gulp';
import { SPECIES } from './species';
import type { Fish } from './swimmer';

/**
 * Le triton monte respirer (issue #1393) : adulte, il a des poumons. De temps en temps, pendant
 * qu'il nage (`sim/frog.ts`), il se cabre jusqu'à sortir le bout du museau de l'eau, puis revient
 * à plat à sa profondeur de nage. Seules la hauteur et l'inclinaison changent : ni la vitesse ni
 * le cap, la trajectoire vue de dessus reste celle d'un triton qui ne respire pas (ses repas et
 * ses pontes, sensibles à sa position, ne bougent donc pas).
 *
 * Même calendrier que la bouffée d'air de l'axolotl (`sim/axolotl-gulp.ts`, #1378), avec ses
 * propres durées (`NEWT_GULP_TIMING`) : fonction pure de la graine, de l'identifiant et du
 * temps, aucun champ d'état, aucun tirage. L'avancement se lit sur l'entité (hauteur au-dessus
 * de la profondeur de nage) : une montée manquée (triton à terre, repas) ne se rattrape pas en
 * cours de route, une montée interrompue redescend à `BREATH_SETTLE_SPEED`.
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Hauteur du bout du museau au-dessus de la surface au plus haut de la montée, en mètres. */
export const SNOUT_OUT = 0.003;
/** Vitesse verticale maximale du geste et du retour après une interruption, en m/s. */
export const BREATH_SETTLE_SPEED = 0.01;
/** Vitesse maximale de l'inclinaison pendant le geste, en rad/s. */
const BREATH_PITCH_RATE = 1;
/** Temps après le début de la montée au-delà duquel elle ne commence plus, en secondes. */
const START_WINDOW = 0.1;
/** Hauteur au-dessus de la profondeur de nage en deçà de laquelle le triton ne monte pas (m). */
const LIFT_EPSILON = 1e-9;

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** Hauteurs au point où est l'animal, en mètres. */
export interface BreathPlace {
  /** Hauteur du centre hors respiration (`restHeight`). */
  readonly rest: number;
  readonly floor: number;
  readonly surface: number;
  /** Hauteur maximale du centre (`bounds.hard.maxY`). */
  readonly ceiling: number;
}

const MOMENT: GulpMoment = { stage: 'aucune', elapsed: 0 };
const QUIET = { foodInTank: false, rest: 0 };

/** Hauteur du centre quand le museau, tête en haut, dépasse la surface de `SNOUT_OUT`. */
function peakHeight(fish: Fish, place: BreathPlace): number {
  const def = SPECIES[fish.species];
  return place.surface + SNOUT_OUT - (def.bodyLength / 2) * Math.sin(def.maxPitch);
}

/**
 * Vrai si l'animal a la place de se cabrer : surface libre au-dessus de lui (la hauteur visée
 * est sous le plafond) et assez de fond pour sa queue, à une longueur derrière le centre.
 */
function hasRoom(fish: Fish, place: BreathPlace): boolean {
  const def = SPECIES[fish.species];
  return (
    peakHeight(fish, place) <= place.ceiling &&
    place.rest - place.floor >= def.bodyLength * Math.sin(def.maxPitch)
  );
}

/**
 * Hauteur de `fish` au-dessus de sa profondeur de nage `rest`, en mètres : reste d'une montée en
 * cours ou interrompue. 0 pour une espèce qui ne monte pas respirer.
 */
export function breathLift(fish: Fish, rest: number): number {
  return AIR_GULP_WALKERS.has(fish.species) ? Math.max(0, fish.y - rest) : 0;
}

/**
 * Avancement de la montée de `fish` au temps `time`, dans [0, 1] : 0 hors du geste, 1 museau
 * hors de l'eau. `lift` : hauteur actuelle au-dessus de la profondeur de nage (m). Toujours 0
 * pour une espèce qui ne monte pas respirer (la grenouille flotte tête hors de l'eau).
 */
export function breathWeight(
  fish: Fish,
  seed: number,
  time: number,
  lift: number,
  place: BreathPlace,
): number {
  const { stage, elapsed } = gulpAt(fish, seed, time, QUIET, MOMENT);
  if (stage === 'aucune' || !hasRoom(fish, place)) {
    return 0;
  }
  const starting = stage === 'montee' && elapsed <= START_WINDOW;
  if (lift <= LIFT_EPSILON && !starting) {
    return 0;
  }
  if (stage === 'gobee') {
    return 1;
  }
  return stage === 'montee'
    ? smoothstep(elapsed / NEWT_GULP_TIMING.rise)
    : 1 - smoothstep(elapsed / NEWT_GULP_TIMING.dive);
}

/**
 * Hauteur et inclinaison de `fish` après un pas de nage de `dt` secondes, **en place** : vers
 * l'avancement `weight` de la montée, ou retour progressif d'une montée interrompue, depuis la
 * hauteur `lift` d'avant le pas. Sans montée ni retour, rien ne change (au bit près).
 */
export function settleBreathInPlace(
  fish: Mutable<Fish>,
  dt: number,
  weight: number,
  lift: number,
  place: BreathPlace,
): void {
  if (weight === 0 && lift <= LIFT_EPSILON) {
    return;
  }
  const goal = weight * Math.max(0, peakHeight(fish, place) - place.rest);
  const step = BREATH_SETTLE_SPEED * dt;
  const next = lift + Math.min(step, Math.max(-step, goal - lift));
  fish.y = Math.min(place.rest + next, place.ceiling);
  if (weight > 0) {
    fish.pitchTarget = weight * SPECIES[fish.species].maxPitch;
    const turn = BREATH_PITCH_RATE * dt;
    fish.pitch = fish.ppitch + Math.min(turn, Math.max(-turn, fish.pitchTarget - fish.ppitch));
  }
}

function smoothstep(value: number): number {
  const s = Math.min(1, Math.max(0, value));
  return s * s * (3 - 2 * s);
}
