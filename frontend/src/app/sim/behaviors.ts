import { deriveSeed } from '../core/random/prng';
import {
  BURROW_REACH,
  dartPellet,
  lookAtNearestInPlace,
  WATCH_DART_RADIUS,
  watchLight,
  type BurrowHold,
} from './burrow-watch';
import { isLanded, type FoodPellet } from './food';
import type { Vec3 } from './flocking';
import { isParadingMale, paradePartner, paradeSpot } from './guppy-parade';
import type { DecorItem } from './decor';
import { obstacleDistance, type Obstacle } from './obstacles';
import type { SpeciesId } from './species';
import { digShare } from './floor-dig';
import type { Fish, SwimBounds } from './swimmer';

/**
 * Comportements propres à l'espèce (issue #427, ADR 0106) : broutage des vitres, fouille du
 * sable, défense d'un territoire ; parade du guppy mâle (issue #1327, `sim/guppy-parade.ts`) ;
 * guet du gobie à l'entrée de son terrier (issue #1380, `sim/burrow-watch.ts`) ; picorage des
 * roches par le chirurgien bleu (issue #1394, `sim/rock-graze.ts`).
 *
 * Chaque comportement suit un **calendrier sans état** : le temps simulé est découpé en
 * fenêtres de `period` secondes ; dans chaque fenêtre, un épisode de durée et de début tirés
 * du hachage (graine du monde, identifiant du poisson, rang de la fenêtre). Rien n'est ajouté
 * à l'état du monde (sauvegardes inchangées) et aucun tirage n'est pris au générateur du
 * poisson : même graine et même état donnent le même épisode, et une espèce sans comportement
 * nage exactement comme avant, au bit près.
 *
 * Pendant un épisode, le comportement donne au poisson un **point visé** (`behaviorTarget`),
 * suivi par `stepFish` comme un granulé ; la nourriture en vue l'emporte toujours. Le rendu
 * ajoute un geste (`behaviorGesture`) atténué par « Réduire les mouvements » (ADR 0098) : la
 * simulation, elle, ne voit jamais l'option.
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Comportements de la simulation. */
export type BehaviorKind =
  'broutage' | 'fouille' | 'bascule' | 'territoire' | 'parade' | 'guet' | 'picorage';

/** Calendrier d'un comportement. */
export interface BehaviorParams {
  readonly kind: BehaviorKind;
  /** Longueur d'une fenêtre, en secondes (au plus un épisode par fenêtre). */
  readonly period: number;
  /** Durée d'un épisode, tirée dans [minDuration, maxDuration], en secondes (≤ `period`). */
  readonly minDuration: number;
  readonly maxDuration: number;
}

const FOUILLE: BehaviorParams = Object.freeze({
  kind: 'fouille',
  period: 12,
  minDuration: 5,
  maxDuration: 9,
});
/**
 * Fouille tête en bas (#1396) : épisodes plus longs que ceux du corydora, le temps de descendre
 * de la pleine eau (approximation de jeu).
 */
const BASCULE: BehaviorParams = Object.freeze({
  kind: 'bascule',
  period: 24,
  minDuration: 14,
  maxDuration: 20,
});
const BROUTAGE: BehaviorParams = Object.freeze({
  kind: 'broutage',
  period: 40,
  minDuration: 12,
  maxDuration: 24,
});
const TERRITOIRE: BehaviorParams = Object.freeze({
  kind: 'territoire',
  period: 15,
  minDuration: 4,
  maxDuration: 8,
});
/** Parade du guppy mâle : un épisode de 5 à 9 s toutes les 25 s au plus (approximation de jeu). */
const PARADE: BehaviorParams = Object.freeze({
  kind: 'parade',
  period: 25,
  minDuration: 5,
  maxDuration: 9,
});

/** Guet du gobie au terrier : un épisode de 15 à 30 s toutes les 45 s au plus (jeu). */
const GUET: BehaviorParams = Object.freeze({
  kind: 'guet',
  period: 45,
  minDuration: 15,
  maxDuration: 30,
});

/** Picorage des roches : un épisode de 14 à 24 s toutes les 40 s au plus (approximation de jeu). */
const PICORAGE: BehaviorParams = Object.freeze({
  kind: 'picorage',
  period: 40,
  minDuration: 14,
  maxDuration: 24,
});

/**
 * Espèces concernées : corydora (fouille), ancistrus et otocinclus (broutage), gourami et
 * gramma (territoire), guppy (parade des mâles seulement), gobie (guet au terrier), chirurgien
 * (picorage des roches), koï et poisson rouge (fouille tête en bas). Les autres n'ont aucun comportement : leur nage ne change pas.
 */
export const SPECIES_BEHAVIORS: Readonly<Partial<Record<SpeciesId, BehaviorParams>>> =
  Object.freeze({
    corydora: FOUILLE,
    ancistrus: BROUTAGE,
    otocinclus: BROUTAGE,
    gourami: TERRITOIRE,
    gramma: TERRITOIRE,
    guppy: PARADE,
    gobie: GUET,
    chirurgien: PICORAGE,
    koi: BASCULE,
    rouge: BASCULE,
  });

/** Comportement de l'espèce, ou `null`. */
export function speciesBehavior(species: SpeciesId): BehaviorParams | null {
  return SPECIES_BEHAVIORS[species] ?? null;
}

const UINT32_RANGE = 4294967296;
/** Sels des tirages d'une fenêtre (début, durée) et du territoire. */
const START_SALT = 0x5ea1;
const DURATION_SALT = 0xd0a7;
const HOME_SALT = 0x7e77;

function unit(h: number): number {
  return h / UINT32_RANGE;
}

/**
 * Temps restant de l'épisode en cours au temps `time`, en secondes ; 0 hors épisode (ou pour
 * un temps négatif ou non fini). Pur : ne dépend que de la graine, de l'identifiant et du temps.
 */
export function boutRemaining(
  params: BehaviorParams,
  seed: number,
  fishId: number,
  time: number,
): number {
  if (!Number.isFinite(time) || time < 0) {
    return 0;
  }
  const window = Math.floor(time / params.period);
  const base = deriveSeed(deriveSeed(seed, fishId), window % UINT32_RANGE);
  const duration =
    params.minDuration +
    unit(deriveSeed(base, DURATION_SALT)) * (params.maxDuration - params.minDuration);
  const start = unit(deriveSeed(base, START_SALT)) * (params.period - duration);
  const local = time - window * params.period;
  return local >= start && local < start + duration ? start + duration - local : 0;
}

/** Vrai si au moins un granulé est posé (sable ou rocher) : condition de la fouille. */
export function hasLandedFood(food: readonly FoodPellet[]): boolean {
  for (const pellet of food) {
    if (isLanded(pellet)) {
      return true;
    }
  }
  return false;
}

/**
 * Comportement en cours d'un poisson (épisode actif, et granulé posé pour la fouille), ou
 * `null`. Lu par le rendu pour le geste ; la simulation y ajoute les conditions de cible.
 * La parade, elle, exige un guppy mâle adulte et une femelle adulte proche parmi `fishes`
 * (`paradePartner`) : sans femelle, ni point visé ni frémissement.
 *
 * La fouille tête en bas (#1396) se lit de la posture du poisson (`digShare`), pas du calendrier.
 *
 * Choix assumé (#433) : le geste suit l'**épisode**, pas la cible effective. Il peut donc
 * s'afficher sans point visé (nourriture prioritaire, broutage dans un bassin non
 * rectangulaire, territoire sans intrus) : il se lit alors comme une courte agitation sur
 * place. Aligner le geste sur la cible obligerait le rendu à recalculer `behaviorTarget`
 * (obstacles, bornes, autres poissons) à chaque image, ou la simulation à publier un état de
 * plus dans le monde (sauvegardes) ; les deux coûtent plus que l'écart visuel, qui est faible.
 */
export function activeBehavior(
  fish: Fish,
  seed: number,
  time: number,
  landedFood: boolean,
  fishes: readonly Fish[] = NO_FISHES,
): BehaviorKind | null {
  const params = SPECIES_BEHAVIORS[fish.species];
  if (params === undefined || (params.kind === 'fouille' && !landedFood)) {
    return null;
  }
  if (params.kind === 'bascule') {
    return digShare(fish) > 0 ? 'bascule' : null;
  }
  if (boutRemaining(params, seed, fish.id, time) <= 0) {
    return null;
  }
  if (params.kind === 'parade' && !paradesNow(fish, seed, fishes)) {
    return null;
  }
  return params.kind;
}

const NO_FISHES: readonly Fish[] = Object.freeze([]);

/** Vrai si `fish` est un guppy mâle adulte avec une femelle adulte à portée (hors calendrier). */
function paradesNow(fish: Fish, seed: number, fishes: readonly Fish[]): boolean {
  return isParadingMale(fish, seed) && paradePartner(fish, fishes, seed) !== null;
}

/** Distance du point visé devant le museau pendant la fouille, en mètres. */
export const FORAGE_AHEAD = 0.04;
/** Avance du point visé le long de la vitre pendant le broutage, en mètres. */
export const GRAZE_AHEAD = 0.05;
/**
 * Hauteur du broutage sur la vitre : part de la hauteur de `hard`, tirée dans cette plage, puis
 * bornée par la hauteur préférée de l'espèce.
 */
export const GRAZE_MIN_HEIGHT = 0;
export const GRAZE_MAX_HEIGHT = 0.6;
/** Rayon du territoire autour de son centre, en mètres. */
export const TERRITORY_RADIUS = 0.15;
/** Le défenseur cesse de charger à cette distance de l'intrus (en longueurs de corps). */
export const CHARGE_STOP_LENGTHS = 1.5;
/** Essais pour placer le centre du territoire hors des obstacles. */
const HOME_TRIES = 8;
/** Écart minimal entre le centre du territoire et un obstacle, en plus de `wallMargin`. */
const HOME_CLEARANCE = 0.02;

const SCRATCH_NORMAL = { x: 0, y: 0, z: 0 };

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Centre du territoire d'un poisson : point de sa zone de naissance (`bounds.spawn`) tiré de
 * la graine et de l'identifiant, à `wallMargin + 2 cm` au moins de tout obstacle ; `null` si
 * aucun des essais n'y parvient (bac encombré), ou si la zone est vide.
 */
export function territoryHome(
  seed: number,
  fishId: number,
  bounds: SwimBounds,
  obstacles: readonly Obstacle[],
  margin: number,
  out: Vec3,
): Vec3 | null {
  const box = bounds.spawn;
  if (!(box.maxX >= box.minX && box.maxY >= box.minY && box.maxZ >= box.minZ)) {
    return null;
  }
  let h = deriveSeed(deriveSeed(seed, fishId), HOME_SALT);
  for (let attempt = 0; attempt < HOME_TRIES; attempt++) {
    const hx = deriveSeed(h, 1);
    const hy = deriveSeed(h, 2);
    const hz = deriveSeed(h, 3);
    h = deriveSeed(h, 4);
    const x = box.minX + unit(hx) * (box.maxX - box.minX);
    const y = box.minY + unit(hy) * (box.maxY - box.minY);
    const z = box.minZ + unit(hz) * (box.maxZ - box.minZ);
    let clear = true;
    for (const o of obstacles) {
      if (obstacleDistance(o, x, y, z, SCRATCH_NORMAL) < margin + HOME_CLEARANCE) {
        clear = false;
        break;
      }
    }
    if (clear) {
      out.x = x;
      out.y = y;
      out.z = z;
      return out;
    }
  }
  return null;
}

/** Centre de territoire mémorisé d'un poisson (`cachedTerritoryHome`). */
interface HomeEntry {
  bounds: SwimBounds;
  margin: number;
  found: boolean;
  x: number;
  y: number;
  z: number;
}

/**
 * Cache des centres de territoire (#433) : `territoryHome` ne dépend que de la graine, de
 * l'identifiant, des bornes, des obstacles et de la marge. Les obstacles d'un monde ne sont
 * jamais modifiés en place (un changement de décor donne un nouveau tableau) : un autre tableau
 * ou une autre graine vide le cache ; d'autres bornes ou une autre marge recalculent l'entrée.
 */
const HOME_CACHE = {
  seed: Number.NaN,
  obstacles: null as readonly Obstacle[] | null,
  entries: new Map<number, HomeEntry>(),
};
/** Au-delà, le cache est vidé (poissons nés puis disparus au fil d'une longue session). */
const HOME_CACHE_LIMIT = 512;
let homeComputations = 0;

/** Nombre de calculs de `territoryHome` faits par `cachedTerritoryHome` (tests : cache). */
export function territoryHomeComputations(): number {
  return homeComputations;
}

/**
 * `territoryHome` mis en cache : même résultat, recalculé seulement quand la graine, les
 * obstacles (tableau), les bornes (objet) ou la marge changent. Aucune allocation une fois
 * l'entrée du poisson créée : appelée à chaque pas pour chaque poisson territorial.
 */
export function cachedTerritoryHome(
  seed: number,
  fishId: number,
  bounds: SwimBounds,
  obstacles: readonly Obstacle[],
  margin: number,
  out: Vec3,
): Vec3 | null {
  if (HOME_CACHE.seed !== seed || HOME_CACHE.obstacles !== obstacles) {
    HOME_CACHE.seed = seed;
    HOME_CACHE.obstacles = obstacles;
    HOME_CACHE.entries.clear();
  }
  let entry = HOME_CACHE.entries.get(fishId);
  if (entry === undefined || entry.bounds !== bounds || entry.margin !== margin) {
    homeComputations += 1;
    const home = territoryHome(seed, fishId, bounds, obstacles, margin, out);
    if (entry === undefined) {
      if (HOME_CACHE.entries.size >= HOME_CACHE_LIMIT) {
        HOME_CACHE.entries.clear();
      }
      entry = { bounds, margin, found: false, x: 0, y: 0, z: 0 };
      HOME_CACHE.entries.set(fishId, entry);
    }
    entry.bounds = bounds;
    entry.margin = margin;
    entry.found = home !== null;
    if (home !== null) {
      entry.x = home.x;
      entry.y = home.y;
      entry.z = home.z;
    }
    return home;
  }
  if (!entry.found) {
    return null;
  }
  out.x = entry.x;
  out.y = entry.y;
  out.z = entry.z;
  return out;
}

/** Contexte d'un pas, commun à tous les poissons. */
export interface BehaviorContext {
  readonly seed: number;
  readonly time: number;
  /** Au moins un granulé posé (`hasLandedFood`). */
  readonly landedFood: boolean;
  /**
   * De la nourriture dans le bac, en chute ou posée (#1327) : aucune parade ne commence alors,
   * le mâle reste disponible pour le repas. Absent : aucune.
   */
  readonly foodInTank?: boolean;
  /** Tous les poissons du bac (intrus possibles), positions du début du pas. */
  readonly fishes: readonly Fish[];
  readonly obstacles: readonly Obstacle[];
  /** Granulés du bac (sortie du guetteur, #1380) ; absent : aucun. */
  readonly food?: readonly FoodPellet[];
  /** Intensité du jour (guet seulement de jour, #1380) ; absente : plein jour. */
  readonly intensity?: number;
  /** Décor du bac (roches à picorer, #1394) ; absent : aucun. */
  readonly decor?: readonly DecorItem[];
  /** Des algues dans le bac (#1394) ; absent : aucune, donc aucun picorage. */
  readonly algae?: boolean;
}

/**
 * Point visé par le comportement de `fish` au pas courant, écrit dans `out`, ou `null` (pas de
 * comportement, hors épisode, ou aucune cible) :
 *
 * - **fouille** : granulé posé dans le bac ; point du sable devant le museau (le corydora
 *   descend et avance le nez au sol) ;
 * - **bascule** : comme la fouille, pour un adulte ; la nage bascule au fond (`sim/floor-dig.ts`) ;
 * - **broutage** : point de la vitre la plus proche, à une hauteur tirée pour l'épisode,
 *   avancé de `GRAZE_AHEAD` le long de la vitre (sens tiré lui aussi) ; aucune cible dans un
 *   bassin non rectangulaire (`bounds.outline`) ;
 * - **parade** : guppy mâle adulte ; flanc de la femelle adulte la plus proche (`paradeSpot`) ;
 * - **territoire** : retour vers le centre hors du rayon, à tout moment ; pendant un épisode,
 *   charge vers l'intrus (autre espèce) le plus proche du centre dans le rayon, arrêtée à
 *   `CHARGE_STOP_LENGTHS` longueurs de lui. Jamais de contact voulu ni de dégât : la santé
 *   n'est pas touchée ;
 * - **guet** : de jour, pendant un épisode ; granulé à moins de `WATCH_DART_RADIUS` de
 *   l'entrée du terrier (`burrowHome`), sinon retour à l'entrée ;
 * - **picorage** : aucun ici, voir `rockGrazeSpot` (`sim/rock-graze-target.ts`).
 */
export function behaviorTarget(
  fish: Fish,
  bodyLength: number,
  wallMargin: number,
  bounds: SwimBounds,
  ctx: BehaviorContext,
  out: Vec3,
): Vec3 | null {
  const params = SPECIES_BEHAVIORS[fish.species];
  if (params === undefined) {
    return null;
  }
  switch (params.kind) {
    case 'fouille':
      return forageTarget(fish, params, bounds, ctx, out);
    case 'bascule':
      // Un alevin reste dans ses plantes (`fryTarget`).
      return fish.growth === undefined ? forageTarget(fish, params, bounds, ctx, out) : null;
    case 'broutage':
      return grazeTarget(fish, params, bounds, ctx, out);
    case 'territoire':
      return territoryTarget(fish, params, { bodyLength, wallMargin, bounds }, ctx, out);
    case 'parade':
      return paradeTarget(fish, params, { bodyLength, wallMargin, bounds }, ctx, out);
    case 'guet':
      return watchTarget(fish, wallMargin, bounds, ctx, out);
    case 'picorage':
      return null; // point d'arrêt choisi à part (`sim/rock-graze-target.ts`)
  }
}

/**
 * Terriers candidats d'un guetteur : il gagne le plus proche de lui (`burrowHome`). Au récif,
 * beaucoup de candidats tombent sur un corail : avec 6, certains gobies n'en avaient aucun, ou
 * un seul à l'autre bout du bac (#1400).
 */
export const BURROW_CANDIDATES = 12;
/** Décalage de l'identifiant d'un candidat au suivant (clés distinctes du cache). */
const BURROW_KEY_STEP = 0x100000;
const SCRATCH_CANDIDATE: Vec3 = { x: 0, y: 0, z: 0 };

/**
 * Entrée du terrier d'un guetteur `fish` : parmi `BURROW_CANDIDATES` points tirés comme un
 * centre de territoire (`cachedTerritoryHome`, identifiant décalé de `BURROW_KEY_STEP` d'un
 * candidat au suivant), ramenés au ras du sable (`bounds.hard.minY`) et à `margin` au moins
 * de tout obstacle à cette hauteur, le plus proche de lui à l'horizontale (le premier à
 * égalité). Plusieurs terriers plutôt qu'un : au récif, encombré, un terrier unique est souvent
 * derrière un corail que le poisson ne sait pas contourner. Le guetteur s'y rend en évitement
 * rapproché (`holdInto`, `sim/world-behavior-targets.ts`, #1400). `null` si aucun candidat.
 */
export function burrowHome(
  fish: Pick<Fish, 'id' | 'x' | 'z'>,
  seed: number,
  bounds: SwimBounds,
  obstacles: readonly Obstacle[],
  margin: number,
  out: Vec3,
): Vec3 | null {
  const floorY = bounds.hard.minY;
  let best = Number.POSITIVE_INFINITY;
  for (let k = 0; k < BURROW_CANDIDATES; k++) {
    const key = fish.id + k * BURROW_KEY_STEP;
    const c = cachedTerritoryHome(seed, key, bounds, obstacles, margin, SCRATCH_CANDIDATE);
    if (c === null) {
      continue;
    }
    const d2 = (c.x - fish.x) * (c.x - fish.x) + (c.z - fish.z) * (c.z - fish.z);
    if (d2 < best && clearAt(c.x, floorY, c.z, obstacles, margin)) {
      best = d2;
      out.x = c.x;
      out.y = floorY;
      out.z = c.z;
    }
  }
  return best === Number.POSITIVE_INFINITY ? null : out;
}

/** Vrai si (x, y, z) est à `margin` au moins de tout obstacle. */
function clearAt(
  x: number,
  y: number,
  z: number,
  obstacles: readonly Obstacle[],
  margin: number,
): boolean {
  for (const o of obstacles) {
    if (obstacleDistance(o, x, y, z, SCRATCH_NORMAL) < margin) {
      return false;
    }
  }
  return true;
}

/** Vrai si `fish` guette (ou picore) maintenant : épisode en cours et jour (`watchLight`). */
export function watchesNow(fish: Fish, params: BehaviorParams, ctx: BehaviorContext): boolean {
  return watchLight(ctx.intensity) && boutRemaining(params, ctx.seed, fish.id, ctx.time) > 0;
}

const NO_FOOD: readonly FoodPellet[] = Object.freeze([]);

/** Guet d'un poisson au pas courant (`watchInto`). */
export interface WatchStep {
  /** Point visé : granulé tout proche de l'entrée (sortie), sinon l'entrée du terrier. */
  readonly target: Vec3;
  /** Vrai si le poisson se tient à son terrier : `hold` est alors renseigné. */
  holding: boolean;
  readonly hold: BurrowHold;
}

/** Guet vide, à passer à `watchInto`. */
export function createWatchStep(): WatchStep {
  return {
    target: { x: 0, y: 0, z: 0 },
    holding: false,
    hold: { x: 0, y: 0, z: 0, look: false, lookX: 0, lookZ: 0 },
  };
}

/**
 * Guet de `fish` au pas courant, écrit dans `out` ; `false` (sans point visé ni tenue) hors
 * d'un épisode de guet de jour, ou sans terrier. Il se tient au terrier (`out.holding`) si
 * aucun granulé n'est à moins de `WATCH_DART_RADIUS` de l'entrée (sinon il sort) et s'il est à
 * moins de `BURROW_REACH` d'elle (à l'horizontale) ; l'animal suivi des yeux est le plus proche
 * de `ctx.fishes`. Le terrier n'est cherché qu'une fois (#1389).
 */
export function watchInto(
  fish: Fish,
  margin: number,
  bounds: SwimBounds,
  ctx: BehaviorContext,
  out: WatchStep,
): boolean {
  out.holding = false;
  const params = SPECIES_BEHAVIORS[fish.species];
  if (params?.kind !== 'guet' || !watchesNow(fish, params, ctx)) {
    return false;
  }
  const { target, hold } = out;
  if (burrowHome(fish, ctx.seed, bounds, ctx.obstacles, margin, target) === null) {
    return false;
  }
  const pellet = dartPellet(target, ctx.food ?? NO_FOOD, WATCH_DART_RADIUS);
  if (pellet !== null) {
    target.x = pellet.x;
    target.y = pellet.y;
    target.z = pellet.z;
    return true;
  }
  const dx = fish.x - target.x;
  const dz = fish.z - target.z;
  if (dx * dx + dz * dz < BURROW_REACH * BURROW_REACH) {
    out.holding = true;
    hold.x = target.x;
    hold.y = target.y;
    hold.z = target.z;
    lookAtNearestInPlace(fish, ctx.fishes, hold);
  }
  return true;
}

const SCRATCH_WATCH = createWatchStep();

/** Guet : point visé de `watchInto`, copié dans `out` ; `null` hors guet. */
function watchTarget(
  fish: Fish,
  margin: number,
  bounds: SwimBounds,
  ctx: BehaviorContext,
  out: Vec3,
): Vec3 | null {
  if (!watchInto(fish, margin, bounds, ctx, SCRATCH_WATCH)) {
    return null;
  }
  const { target } = SCRATCH_WATCH;
  out.x = target.x;
  out.y = target.y;
  out.z = target.z;
  return out;
}

/**
 * Parade : guppy mâle adulte pendant un épisode, femelle adulte à portée, aucune nourriture
 * dans le bac ; point de son flanc (`paradeSpot`). Aucune cible sinon.
 */
function paradeTarget(
  fish: Fish,
  params: BehaviorParams,
  suitor: Defender,
  ctx: BehaviorContext,
  out: Vec3,
): Vec3 | null {
  if (
    ctx.foodInTank === true ||
    boutRemaining(params, ctx.seed, fish.id, ctx.time) <= 0 ||
    !isParadingMale(fish, ctx.seed)
  ) {
    return null;
  }
  const partner = paradePartner(fish, ctx.fishes, ctx.seed);
  if (partner === null) {
    return null;
  }
  return paradeSpot(fish, partner, suitor.bodyLength, suitor.bounds, out);
}

/**
 * Fouille : granulé posé dans le bac et épisode en cours ; point du sable devant le museau,
 * borné au volume dur.
 */
function forageTarget(
  fish: Fish,
  params: BehaviorParams,
  bounds: SwimBounds,
  ctx: BehaviorContext,
  out: Vec3,
): Vec3 | null {
  if (!ctx.landedFood || boutRemaining(params, ctx.seed, fish.id, ctx.time) <= 0) {
    return null;
  }
  const { hard } = bounds;
  out.x = clamp(fish.x + Math.cos(fish.yaw) * FORAGE_AHEAD, hard.minX, hard.maxX);
  out.y = hard.minY;
  out.z = clamp(fish.z + Math.sin(fish.yaw) * FORAGE_AHEAD, hard.minZ, hard.maxZ);
  return out;
}

/**
 * Broutage : point de la vitre la plus proche, à la hauteur et dans le sens tirés pour la
 * fenêtre ; aucune cible hors épisode ni dans un bassin non rectangulaire.
 */
function grazeTarget(
  fish: Fish,
  params: BehaviorParams,
  bounds: SwimBounds,
  ctx: BehaviorContext,
  out: Vec3,
): Vec3 | null {
  if (bounds.outline !== undefined || boutRemaining(params, ctx.seed, fish.id, ctx.time) <= 0) {
    return null;
  }
  const { hard } = bounds;
  const window = Math.floor(ctx.time / params.period);
  const h = deriveSeed(deriveSeed(deriveSeed(ctx.seed, fish.id), window % UINT32_RANGE), 0x9a2e);
  const ratio = GRAZE_MIN_HEIGHT + unit(h) * (GRAZE_MAX_HEIGHT - GRAZE_MIN_HEIGHT);
  const sign = (h & 1) === 0 ? 1 : -1;
  // Jamais au-dessus de la hauteur préférée d'une espèce de fond (`preferredMaxY`) : l'ancistrus
  // broute le bas de la vitre, l'otocinclus monte jusqu'au tiers de la colonne.
  out.y = Math.min(
    hard.minY + ratio * (hard.maxY - hard.minY),
    Math.max(hard.minY, bounds.preferredMaxY),
  );
  placeOnNearestPane(fish, hard, sign * GRAZE_AHEAD, out);
  return out;
}

/**
 * Pose `out` (x, z) sur la vitre la plus proche de `fish`, avancé de `ahead` le long d'elle ;
 * à égalité, les vitres en Z (avant, arrière) l'emportent.
 */
function placeOnNearestPane(fish: Fish, hard: SwimBounds['hard'], ahead: number, out: Vec3): void {
  const toMinX = fish.x - hard.minX;
  const toMaxX = hard.maxX - fish.x;
  const toMinZ = fish.z - hard.minZ;
  const toMaxZ = hard.maxZ - fish.z;
  const nearest = Math.min(toMinX, toMaxX, toMinZ, toMaxZ);
  if (nearest === toMinZ || nearest === toMaxZ) {
    out.z = nearest === toMinZ ? hard.minZ : hard.maxZ;
    out.x = clamp(fish.x + ahead, hard.minX, hard.maxX);
  } else {
    out.x = nearest === toMinX ? hard.minX : hard.maxX;
    out.z = clamp(fish.z + ahead, hard.minZ, hard.maxZ);
  }
}

/** Gabarit d'un poisson qui en vise un autre (défenseur, prétendant) : taille, marge, bornes. */
interface Defender {
  readonly bodyLength: number;
  readonly wallMargin: number;
  readonly bounds: SwimBounds;
}

/**
 * Territoire : retour au centre hors du rayon, à tout moment ; pendant un épisode, charge vers
 * l'intrus le plus proche du centre, arrêtée à `CHARGE_STOP_LENGTHS` longueurs de lui.
 */
function territoryTarget(
  fish: Fish,
  params: BehaviorParams,
  defender: Defender,
  ctx: BehaviorContext,
  out: Vec3,
): Vec3 | null {
  const { bounds } = defender;
  const home = cachedTerritoryHome(
    ctx.seed,
    fish.id,
    bounds,
    ctx.obstacles,
    defender.wallMargin,
    out,
  );
  if (home === null) {
    return null;
  }
  if (
    distance2(fish.x, fish.y, fish.z, home.x, home.y, home.z) >
    TERRITORY_RADIUS * TERRITORY_RADIUS
  ) {
    return home; // retour au territoire
  }
  if (boutRemaining(params, ctx.seed, fish.id, ctx.time) <= 0) {
    return null;
  }
  const intruder = nearestIntruder(fish.species, home, ctx.fishes);
  if (intruder === null) {
    return null;
  }
  const stop = CHARGE_STOP_LENGTHS * defender.bodyLength;
  if (distance2(fish.x, fish.y, fish.z, intruder.x, intruder.y, intruder.z) < stop * stop) {
    return null;
  }
  const { hard } = bounds;
  out.x = clamp(intruder.x, hard.minX, hard.maxX);
  out.y = clamp(intruder.y, hard.minY, hard.maxY);
  out.z = clamp(intruder.z, hard.minZ, hard.maxZ);
  return out;
}

/**
 * Poisson d'une autre espèce que `species` le plus proche de `home`, strictement dans le rayon
 * du territoire ; le premier rencontré à égalité ; `null` sinon.
 */
function nearestIntruder(species: SpeciesId, home: Vec3, fishes: readonly Fish[]): Fish | null {
  let intruder: Fish | null = null;
  let best = TERRITORY_RADIUS * TERRITORY_RADIUS;
  for (const other of fishes) {
    if (other.species === species) {
      continue;
    }
    const d2 = distance2(other.x, other.y, other.z, home.x, home.y, home.z);
    if (d2 < best) {
      best = d2;
      intruder = other;
    }
  }
  return intruder;
}

function distance2(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  const dz = az - bz;
  return dx * dx + dy * dy + dz * dz;
}

/** Geste du rendu pendant un comportement, en radians (ajouté à la pose interpolée). */
export interface BehaviorGesture {
  /** Inclinaison ajoutée (négative : museau vers le bas). */
  pitch: number;
  /** Cap ajouté (frétillement). */
  yaw: number;
}

/** Inclinaison du museau vers le sable pendant la fouille (posture, non atténuée). */
export const FORAGE_TILT = 0.35;
/** Hochement de la fouille : amplitude (rad) et fréquence (Hz). */
export const FORAGE_BOB = 0.15;
export const FORAGE_BOB_HZ = 2.5;
/** Hochement de la fouille tête en bas (#1396) : amplitude (rad) et fréquence (Hz). */
export const DIG_BOB = 0.12;
export const DIG_BOB_HZ = 1.5;
/** Râpe du broutage : frétillement latéral, amplitude (rad) et fréquence (Hz). */
export const GRAZE_RASP = 0.12;
export const GRAZE_RASP_HZ = 3;
/** Parade de défense : frémissement latéral, amplitude (rad) et fréquence (Hz). */
export const DISPLAY_QUIVER = 0.2;
export const DISPLAY_QUIVER_HZ = 5;
/** Parade du guppy mâle : frémissement du corps, amplitude (rad) et fréquence (Hz). */
export const PARADE_QUIVER = 0.25;
export const PARADE_QUIVER_HZ = 7;

/**
 * Geste du comportement `kind` au temps `time` (secondes simulées), écrit dans `out`. La part
 * qui **bouge** (hochement, râpe, frémissement) est multipliée par `motion` (1 : mouvements
 * normaux ; 0 : coupée par « Réduire les mouvements ») ; la posture fixe (museau baissé de la
 * fouille) reste. Sans comportement (`null`), geste nul. La phase est décalée par
 * l'identifiant pour que deux voisins ne bougent pas à l'unisson.
 */
export function behaviorGesture(
  kind: BehaviorKind | null,
  time: number,
  fishId: number,
  motion: number,
  out: BehaviorGesture,
): BehaviorGesture {
  out.pitch = 0;
  out.yaw = 0;
  if (kind === null) {
    return out;
  }
  const phase = (fishId % 7) * 0.9;
  const m = Number.isFinite(motion) ? clamp(motion, 0, 1) : 0;
  switch (kind) {
    case 'fouille':
      out.pitch =
        -FORAGE_TILT + FORAGE_BOB * m * Math.sin(2 * Math.PI * FORAGE_BOB_HZ * time + phase);
      break;
    case 'bascule':
      out.pitch = DIG_BOB * m * Math.sin(2 * Math.PI * DIG_BOB_HZ * time + phase);
      break;
    case 'broutage':
      out.yaw = GRAZE_RASP * m * Math.sin(2 * Math.PI * GRAZE_RASP_HZ * time + phase);
      break;
    case 'territoire':
      out.yaw = DISPLAY_QUIVER * m * Math.sin(2 * Math.PI * DISPLAY_QUIVER_HZ * time + phase);
      break;
    case 'parade':
      out.yaw = PARADE_QUIVER * m * Math.sin(2 * Math.PI * PARADE_QUIVER_HZ * time + phase);
      break;
    case 'guet':
    case 'picorage':
      break; // postures posées à part (`render/burrow-pose.ts`, `render/rock-graze-pose.ts`)
  }
  // Zéro positif quand le geste est coupé (`motion` nul) : rien de « -0 » dans les poses.
  out.pitch += 0;
  out.yaw += 0;
  return out;
}
