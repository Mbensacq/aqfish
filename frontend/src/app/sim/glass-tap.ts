import { HEALTH_FLOOR } from './health-scale';
import { clamp, wrapAngle } from './motion';
import { SPECIES, type SpeciesId } from './species';

/**
 * Tapotement sur la vitre (issue #905, ADR 0194) : un clic ou un toucher rapide sur une vitre
 * du bac envoie une onde courte. Les nageurs proches sursautent et s'écartent de la source
 * pendant 1 à 2 s, puis reprennent leur nage ; les espèces craintives (néons, rasboras)
 * davantage que les curieuses (gouramis). Plus de `TAP_STRESS_COUNT` tapotements en
 * `TAP_STRESS_WINDOW` secondes simulées font baisser légèrement leur santé.
 *
 * L'état (`GlassTapState`) est transitoire : absent du monde tant qu'aucun tapotement n'agit,
 * retiré dès que l'onde et la fenêtre de stress sont passées, jamais sauvegardé. Sans
 * tapotement, la simulation est donc exactement celle d'avant, au bit près. Aucun tirage
 * aléatoire, aucune allocation par pas.
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Rayon de l'onde, en mètres : au-delà, aucun sursaut. */
export const TAP_RADIUS = 0.25;
/** Durée minimale et maximale de la fuite, en secondes simulées (intensité 0 → 1). */
export const FLEE_MIN_SECONDS = 1;
export const FLEE_MAX_SECONDS = 2;
/** Nombre de tapotements toléré dans la fenêtre : au-delà, stress. */
export const TAP_STRESS_COUNT = 5;
/** Fenêtre de comptage des tapotements, en secondes simulées. */
export const TAP_STRESS_WINDOW = 10;
/**
 * Perte de santé par seconde sous stress de tapotement : du maximum au plancher en
 * 4 minutes simulées, soit environ 4 % de l'échelle pour 10 s de tapotements répétés.
 */
export const TAP_HEALTH_LOSS_RATE = (1 - HEALTH_FLOOR) / 240;
/** Vitesse de virage de la fuite, en rad/s à intensité 1. */
const FLEE_TURN_RATE = 6;
/** Sensibilité par défaut d'une espèce sans réglage propre. */
const DEFAULT_TIMIDITY = 0.7;
/** Sensibilité des espèces réglées : craintives à 1, curieuses plus bas. */
const TIMIDITY: Partial<Record<SpeciesId, number>> = {
  neon: 1,
  rasbora: 1,
  gourami: 0.4,
};

/** Point d'impact d'un tapotement, en mètres, repère du bac. */
export interface GlassTapPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Animal vu par le tapotement : position et espèce. */
export interface GlassTapSubject {
  readonly id: number;
  readonly species: SpeciesId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Sursaut d'un animal : intensité dans ]0, 1] et durée de la fuite, en secondes. */
export interface Startle {
  readonly id: number;
  readonly intensity: number;
  readonly seconds: number;
}

/** Dernier tapotement et temps des tapotements récents (fenêtre de stress). */
export interface GlassTapState {
  /** Dernier point d'impact et son temps simulé, en secondes. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly at: number;
  /** Animaux qui fuient le dernier tapotement. */
  readonly startled: readonly Startle[];
  /** Temps des tapotements des `TAP_STRESS_WINDOW` dernières secondes, croissants. */
  readonly recent: readonly number[];
}

/** Nageur modifiable par la fuite : position, cap, vitesse. */
interface Fleeing extends GlassTapSubject {
  yaw: number;
  speed: number;
}

/**
 * Intensité du sursaut de `animal` au tapotement `tap`, dans [0, 1] : `1 − d / TAP_RADIUS`
 * (1 au point d'impact) multiplié par la sensibilité de l'espèce, nulle au-delà du rayon.
 * Seuls les nageurs sursautent (ni marcheurs ni amphibiens). Une coordonnée non finie
 * donne 0.
 */
export function glassTapResponse(animal: GlassTapSubject, tap: GlassTapPoint): number {
  const def = SPECIES[animal.species];
  if (def.walker !== undefined || def.amphibian !== undefined) {
    return 0;
  }
  const d = Math.hypot(animal.x - tap.x, animal.y - tap.y, animal.z - tap.z);
  if (!Number.isFinite(d) || d >= TAP_RADIUS) {
    return 0;
  }
  return (1 - d / TAP_RADIUS) * (TIMIDITY[animal.species] ?? DEFAULT_TIMIDITY);
}

/**
 * État après un tapotement au point `tap` au temps `time` : sursaut des animaux touchés
 * (`glassTapResponse`), durée de fuite de `FLEE_MIN_SECONDS` à `FLEE_MAX_SECONDS` selon
 * l'intensité, et temps ajouté aux tapotements récents (les plus vieux que la fenêtre sont
 * oubliés). Un point ou un temps non fini laisse l'état tel quel (`previous`).
 */
export function tapGlass(
  previous: GlassTapState | undefined,
  animals: readonly GlassTapSubject[],
  tap: GlassTapPoint,
  time: number,
): GlassTapState | undefined {
  if (![tap.x, tap.y, tap.z, time].every(Number.isFinite)) {
    return previous;
  }
  const startled: Startle[] = [];
  for (const animal of animals) {
    const intensity = glassTapResponse(animal, tap);
    if (intensity > 0) {
      const seconds = FLEE_MIN_SECONDS + (FLEE_MAX_SECONDS - FLEE_MIN_SECONDS) * intensity;
      startled.push({ id: animal.id, intensity, seconds });
    }
  }
  const recent = (previous?.recent ?? []).filter((at) => at > time - TAP_STRESS_WINDOW);
  return { x: tap.x, y: tap.y, z: tap.z, at: time, startled, recent: [...recent, time] };
}

/** Nombre de tapotements dans les `TAP_STRESS_WINDOW` secondes précédant `time` (inclus). */
export function recentTaps(state: GlassTapState | undefined, time: number): number {
  if (state === undefined) {
    return 0;
  }
  let count = 0;
  for (const at of state.recent) {
    if (at > time - TAP_STRESS_WINDOW && at <= time) {
      count += 1;
    }
  }
  return count;
}

/** Vrai si les tapotements récents stressent les animaux : plus de `TAP_STRESS_COUNT`. */
export function tapStressed(state: GlassTapState | undefined, time: number): boolean {
  return recentTaps(state, time) > TAP_STRESS_COUNT;
}

/**
 * Vrai tant que l'état agit encore au temps `time` : une fuite en cours ou un tapotement dans
 * la fenêtre de stress. Faux : l'état peut être retiré du monde.
 */
export function glassTapActive(state: GlassTapState, time: number): boolean {
  return time - state.at < Math.max(FLEE_MAX_SECONDS, TAP_STRESS_WINDOW);
}

/**
 * Fuite d'un nageur, **en place**, après son pas de nage : s'il a sursauté au dernier
 * tapotement et que sa fuite dure encore, il vire vers la direction opposée au point d'impact
 * (au plus `FLEE_TURN_RATE · intensité · dt`) et nage plus vite, jusqu'à `maxSpeed` à
 * intensité 1. Le pas suivant le déplace ainsi, évitement des parois compris ; la fuite finie,
 * l'errance reprend d'elle-même. Sans effet hors fuite. Renvoie vrai si le nageur fuit.
 */
export function fleeGlassTapInPlace(
  fish: Fleeing,
  state: GlassTapState | undefined,
  time: number,
  dt: number,
): boolean {
  if (state === undefined) {
    return false;
  }
  const startle = startleOf(state, fish.id);
  const elapsed = time - state.at;
  if (startle === undefined || elapsed < 0 || elapsed >= startle.seconds) {
    return false;
  }
  const def = SPECIES[fish.species];
  const awayX = fish.x - state.x;
  const awayZ = fish.z - state.z;
  if (Math.hypot(awayX, awayZ) > 1e-9) {
    const maxTurn = FLEE_TURN_RATE * startle.intensity * dt;
    const turn = clamp(wrapAngle(Math.atan2(awayZ, awayX) - fish.yaw), -maxTurn, maxTurn);
    fish.yaw = wrapAngle(fish.yaw + turn);
  }
  const rush = def.cruiseSpeed + (def.maxSpeed - def.cruiseSpeed) * startle.intensity;
  fish.speed = clamp(Math.max(fish.speed, rush), def.minSpeed, def.maxSpeed);
  return true;
}

/**
 * Stress des tapotements répétés, **en place** : tant que `tapStressed`, la santé de chaque
 * nageur baisse de `TAP_HEALTH_LOSS_RATE · dt`, sans passer sous `HEALTH_FLOOR`.
 */
export function stressGlassTapInPlace(
  animals: readonly { readonly species: SpeciesId; health: number }[],
  state: GlassTapState | undefined,
  time: number,
  dt: number,
): void {
  if (!tapStressed(state, time)) {
    return;
  }
  for (const animal of animals) {
    const def = SPECIES[animal.species];
    if (def.walker === undefined && def.amphibian === undefined) {
      animal.health = Math.max(HEALTH_FLOOR, animal.health - TAP_HEALTH_LOSS_RATE * dt);
    }
  }
}

/** Sursaut de l'animal `id` au dernier tapotement, `undefined` s'il n'a pas sursauté. */
function startleOf(state: GlassTapState, id: number): Startle | undefined {
  for (const startle of state.startled) {
    if (startle.id === id) {
      return startle;
    }
  }
  return undefined;
}
