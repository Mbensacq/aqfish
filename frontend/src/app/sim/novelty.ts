import { clamp, wrapAngle } from './motion';
import type { Sphere } from './obstacles';
import { SPECIES, type SpeciesId } from './species';
import { AVOID_ZONE } from './swim-steering';

/**
 * Curiosité pour un décor nouvellement posé (issue #908, ADR 0198) : quand le joueur pose
 * un élément dans l'éditeur, les nageurs curieux (gouramis, koïs, poissons rouges) viennent
 * l'inspecter et en font le tour, de moins en moins, pendant `NOVELTY_SECONDS` ; les
 * craintifs (néons, rasboras) s'en tiennent écartés un peu plus longtemps
 * (`WARINESS_SECONDS`). Puis chacun reprend ses habitudes.
 *
 * L'état (`NoveltyState`) est éphémère : posé par l'éditeur du décor, effacé à tout
 * remplacement du décor (`setDecorInPlace`) et quand il n'agit plus, jamais sauvegardé. Un
 * chargement ne déclenche donc aucune curiosité, et sans pose la simulation est celle
 * d'avant, au bit près. Le pilotage ne touche que le cap, après le pas de nage : l'évitement
 * des obstacles du pas suivant garde la priorité, et le poisson qui arrive à sa distance
 * d'évitement tourne autour de l'élément au lieu d'y foncer. Aucun tirage, aucune
 * allocation par pas.
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Durée de l'intérêt d'un curieux, en secondes simulées : de 1 à la pose à 0. */
export const NOVELTY_SECONDS = 60;
/** Durée de la méfiance d'un craintif, en secondes simulées : plus longue que l'intérêt. */
export const WARINESS_SECONDS = 90;
/** Distance à la surface de l'élément au-delà de laquelle il passe inaperçu, en mètres. */
export const NOVELTY_RADIUS = 0.8;
/** Écart supplémentaire que garde un craintif au-delà de sa distance d'évitement (m). */
export const WARY_GAP = 0.12;
/** Vitesse de virage vers l'élément, en rad/s à intérêt 1 : sous celle de l'évitement. */
const NOVELTY_TURN_RATE = 1.2;
/** Espèces curieuses (intérêt) et craintives (méfiance). */
const CURIOUS: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['gourami', 'miel', 'koi', 'rouge']);
const WARY: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['neon', 'rasbora']);

/** Élément nouvellement posé : sphères de collision et temps simulé de la pose. */
export interface NoveltyState {
  readonly spheres: readonly Sphere[];
  readonly at: number;
}

/** Nageur modifiable par la curiosité : position et cap. */
interface Curious {
  readonly species: SpeciesId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  yaw: number;
}

/**
 * Intérêt d'un animal de l'espèce `species` pour un élément posé depuis `age` secondes,
 * dans [0, 1] : `1 − age / NOVELTY_SECONDS` pour une espèce curieuse, 0 pour les autres, à
 * partir de `NOVELTY_SECONDS` et pour un âge négatif ou non fini.
 */
export function noveltyInterest(species: SpeciesId, age: number): number {
  return CURIOUS.has(species) ? fading(age, NOVELTY_SECONDS) : 0;
}

/**
 * Méfiance d'un animal de l'espèce `species` pour un élément posé depuis `age` secondes,
 * dans [0, 1] : `1 − age / WARINESS_SECONDS` pour une espèce craintive, 0 sinon (mêmes
 * bornes que `noveltyInterest`).
 */
export function noveltyWariness(species: SpeciesId, age: number): number {
  return WARY.has(species) ? fading(age, WARINESS_SECONDS) : 0;
}

/**
 * État d'un élément de sphères `spheres` posé au temps `time` ; `undefined` sans sphère, ou
 * pour un temps ou une sphère non finis (aucune curiosité).
 */
export function noticeNovelty(spheres: readonly Sphere[], time: number): NoveltyState | undefined {
  const finite = spheres.every((s) => [s.x, s.y, s.z, s.radius].every(Number.isFinite));
  if (spheres.length === 0 || !finite || !Number.isFinite(time)) {
    return undefined;
  }
  return { spheres: spheres.map((s) => ({ ...s })), at: time };
}

/** Vrai tant que l'état agit encore au temps `time` ; faux : il peut être retiré du monde. */
export function noveltyActive(state: NoveltyState, time: number): boolean {
  return time - state.at < Math.max(NOVELTY_SECONDS, WARINESS_SECONDS);
}

/**
 * Distance d'évitement des obstacles d'un nageur de l'espèce `species`, depuis leur surface,
 * en mètres : marge plus zone d'évitement (`sim/swim-steering.ts`). Un curieux s'arrête là.
 */
export function noveltyRing(species: SpeciesId): number {
  return SPECIES[species].wallMargin + AVOID_ZONE;
}

/**
 * Distance de `(x, y, z)` à la surface de l'élément (plus proche de ses sphères), en mètres ;
 * négative à l'intérieur.
 */
export function noveltyDistance(state: NoveltyState, x: number, y: number, z: number): number {
  let best = Infinity;
  for (const s of state.spheres) {
    best = Math.min(best, Math.hypot(x - s.x, y - s.y, z - s.z) - s.radius);
  }
  return best;
}

/**
 * Curiosité d'un nageur, **en place**, après son pas de nage : à moins de `NOVELTY_RADIUS`
 * de l'élément, un curieux vire vers lui tant qu'il est au-delà de sa distance d'évitement
 * (`noveltyRing`), puis le long de celle-ci, du côté de son cap (il en fait le tour) ; un
 * craintif plus proche que cette distance plus `WARY_GAP` vire à l'opposé. Le virage est d'au
 * plus `NOVELTY_TURN_RATE · intensité · dt`. Sans effet hors de ces cas. Renvoie vrai si le
 * cap a été piloté.
 */
export function steerNoveltyInPlace(
  fish: Curious,
  state: NoveltyState | undefined,
  time: number,
  dt: number,
): boolean {
  if (state === undefined) {
    return false;
  }
  const age = time - state.at;
  const interest = noveltyInterest(fish.species, age);
  const wariness = noveltyWariness(fish.species, age);
  if (interest === 0 && wariness === 0) {
    return false;
  }
  const d = noveltyDistance(state, fish.x, fish.y, fish.z);
  const ring = noveltyRing(fish.species);
  const heading =
    interest > 0 ? curiousHeading(fish, state, d, ring) : waryHeading(fish, state, d, ring);
  if (heading === null) {
    return false;
  }
  const maxTurn = NOVELTY_TURN_RATE * Math.max(interest, wariness) * dt;
  fish.yaw = wrapAngle(fish.yaw + clamp(wrapAngle(heading - fish.yaw), -maxTurn, maxTurn));
  return true;
}

/** Cap d'un curieux : vers l'élément, ou le long de l'anneau d'évitement ; `null` : aucun. */
function curiousHeading(
  fish: Curious,
  state: NoveltyState,
  d: number,
  ring: number,
): number | null {
  if (!(d < NOVELTY_RADIUS)) {
    return null;
  }
  const toward = towardAngle(fish, state);
  if (toward === null || d > ring) {
    return toward;
  }
  // Sur l'anneau : tangente du côté du cap actuel (le tour continue dans le même sens).
  const side = wrapAngle(fish.yaw - toward) >= 0 ? 1 : -1;
  return wrapAngle(toward + (side * Math.PI) / 2);
}

/** Cap d'un craintif trop proche : à l'opposé de l'élément ; `null` : aucun. */
function waryHeading(fish: Curious, state: NoveltyState, d: number, ring: number): number | null {
  const toward = d < ring + WARY_GAP ? towardAngle(fish, state) : null;
  return toward === null ? null : wrapAngle(toward + Math.PI);
}

/** Cap horizontal du nageur vers le centre des sphères ; `null` s'il est à la verticale. */
function towardAngle(fish: Curious, state: NoveltyState): number | null {
  let cx = 0;
  let cz = 0;
  for (const s of state.spheres) {
    cx += s.x;
    cz += s.z;
  }
  const dx = cx / state.spheres.length - fish.x;
  const dz = cz / state.spheres.length - fish.z;
  return Math.hypot(dx, dz) > 1e-9 ? Math.atan2(dz, dx) : null;
}

/** `1 − age / span` dans [0, 1] ; 0 pour un âge négatif, non fini ou au-delà de `span`. */
function fading(age: number, span: number): number {
  if (!Number.isFinite(age) || age < 0 || age >= span) {
    return 0;
  }
  return 1 - age / span;
}
