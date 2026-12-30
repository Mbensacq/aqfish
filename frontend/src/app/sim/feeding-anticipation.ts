import { DIURNAL } from './day-rhythm';
import { HOURS_PER_DAY, hourAt, type DayClock } from './daylight';
import { feederMealPoint } from './feeder-meal-point';
import type { Vec3 } from './flocking';
import { clamp } from './motion';
import { SPECIES, type SpeciesId } from './species';
import type { Fish, SwimBounds } from './swimmer';
import { groundFor } from './world-place-tables';
import type { World } from './world-types';

/**
 * Anticipation du repas au distributeur automatique (issue #906) : conditionnés par des
 * repas à heure fixe, les poissons de surface se rassemblent peu à peu sous le distributeur
 * dans les `ANTICIPATION_SECONDS` secondes simulées qui précèdent une distribution, puis se
 * dispersent une fois la nourriture mangée. Fonctions pures, sans tirage aléatoire : qui
 * rejoint le groupe, et à quelle place, se déduit de l'identifiant du poisson.
 *
 * Sans distributeur, sans horloge ou en mode décor (soins en pause), le facteur est nul et la
 * nage est exactement celle d'avant, au bit près. Une horloge figée (touche `H`, `heure=` du
 * contrat de capture) garde l'heure : un bac figé juste avant une distribution reste dans
 * l'attente, sans que la ration tombe (`rationsDue` n'en lâche aucune).
 *
 * Valeurs : **approximations de jeu** (`docs/SOINS.md` § 12).
 */

/** Durée du conditionnement : fenêtre d'attente avant une distribution, en secondes simulées. */
export const ANTICIPATION_SECONDS = 120;
/**
 * Espèce de surface : sa tranche de repas (`feeding.maxHeightRatio`) monte au moins à cette
 * fraction de la hauteur d'eau, là où flottent les granulés lâchés.
 */
export const SURFACE_FEEDER_MIN_RATIO = 0.9;
/** Rayon du groupe sous le distributeur : écart maximal des places visées, en mètres. */
export const ANTICIPATION_SPREAD = 0.09;
/**
 * Arrivé à moins de cette distance horizontale de sa place, en mètres, le poisson nage
 * librement dans le groupe au lieu de tourner autour d'un point (et le banc l'espace).
 */
export const ANTICIPATION_HOVER_RADIUS = 0.04;
/**
 * Écart minimal des places aux bornes de nage, en mètres : le distributeur est posé près d'un
 * coin, et un point visé contre une vitre y laisse l'évitement l'emporter (le poisson longe
 * la vitre au lieu de revenir, `docs/PIEGES.md`) ; le groupe se tient donc un peu en retrait.
 */
export const ANTICIPATION_WALL_CLEARANCE = 0.1;
/** Profondeur visée sous le haut de la nage, en mètres : sous la surface, bien visible. */
export const ANTICIPATION_DEPTH = 0.05;
/** Épaisseur du groupe sous cette profondeur, en mètres : les places s'étagent. */
export const ANTICIPATION_LAYER = 0.1;
/** Conjugué du nombre d'or : rangs et angles bien répartis d'un identifiant au suivant. */
const GOLDEN = 0.618_033_988_749_895;
/** Facteurs d'étalement du rayon et de la hauteur de la place, indépendants du rang. */
const SPREAD_FACTOR = 0.754_877_666_246_693;
const LAYER_FACTOR = 0.569_840_290_998_053;

/** Attente d'un repas dans le bac : facteur, et point d'arrivée des rations (x, z). */
export interface MealAnticipation {
  factor: number;
  x: number;
  z: number;
}

/**
 * Facteur d'anticipation au temps `time` d'une distribution prévue au temps `distribution`
 * (secondes simulées) : 0 hors de la fenêtre [`distribution` − `windowSeconds`,
 * `distribution`], monte en douceur (`smoothstep`) jusqu'à 1 à l'heure du repas, bornes
 * incluses (0 à l'ouverture, 1 à l'heure). Une valeur non finie ou une fenêtre non positive
 * donne 0.
 */
export function feedingAnticipation(
  time: number,
  distribution: number,
  windowSeconds: number = ANTICIPATION_SECONDS,
): number {
  if (!Number.isFinite(time) || !Number.isFinite(distribution)) {
    return 0;
  }
  if (!(windowSeconds > 0) || !Number.isFinite(windowSeconds)) {
    return 0;
  }
  const start = distribution - windowSeconds;
  if (time < start || time > distribution) {
    return 0;
  }
  const u = (time - start) / windowSeconds;
  return u * u * (3 - 2 * u);
}

/**
 * Secondes simulées jusqu'à la prochaine heure de `hours` sur l'horloge `clock`, au temps
 * `time` : 0 pile à l'heure, moins d'une journée sinon (une journée entière sans heure).
 * Horloge figée : l'écart à l'heure figée, qui ne diminue pas.
 */
export function secondsToNextRation(
  clock: DayClock,
  time: number,
  hours: readonly number[],
): number {
  const hour = hourAt(clock, time);
  let next = HOURS_PER_DAY;
  for (const h of hours) {
    next = Math.min(next, (((h - hour) % HOURS_PER_DAY) + HOURS_PER_DAY) % HOURS_PER_DAY);
  }
  return (next * clock.dayLengthSeconds) / HOURS_PER_DAY;
}

/**
 * Attente du repas dans `world` sur l'horloge `clock`, écrite dans `out` : facteur nul sans
 * distributeur, sans horloge ou en mode décor ; sinon `feedingAnticipation` de la prochaine
 * distribution, et point d'arrivée des paillettes (`feederMealPoint`, #1296, #1308, #1333).
 */
export function mealAnticipationInto(
  world: World,
  clock: DayClock | null,
  out: MealAnticipation,
): MealAnticipation {
  out.factor = 0;
  const { feeder } = world;
  if (feeder === undefined || clock === null || world.careMode === 'decor') {
    return out;
  }
  const wait = secondsToNextRation(clock, world.time, feeder.hours);
  out.factor = feedingAnticipation(world.time, world.time + wait);
  if (out.factor > 0) {
    const spot = feederMealPoint(world, groundFor(world));
    out.x = spot.x;
    out.z = spot.z;
  }
  return out;
}

/**
 * Vrai si l'espèce `species` attend le repas : nageuse, diurne (`DIURNAL`), qui mange à la
 * surface (`SURFACE_FEEDER_MIN_RATIO`), sans anémone d'attache. Les espèces de fond, nocturnes,
 * marcheuses et amphibies ne bougent pas.
 */
export function anticipatesMeal(species: SpeciesId): boolean {
  const def = SPECIES[species];
  return (
    DIURNAL[species] &&
    def.feeding.maxHeightRatio >= SURFACE_FEEDER_MIN_RATIO &&
    def.anemone === undefined &&
    def.walker === undefined &&
    def.amphibian === undefined
  );
}

/**
 * Place visée par `fish` sous le distributeur, écrite dans `out`, ou `null` : espèce qui
 * n'attend pas, facteur encore sous le rang du poisson (le groupe se forme peu à peu, chacun
 * à son tour, tous à l'heure), ou poisson déjà à sa place (`ANTICIPATION_HOVER_RADIUS`).
 * La place, dans un disque de `ANTICIPATION_SPREAD` autour du point de chute, étagée sous le
 * haut de la nage (`ANTICIPATION_DEPTH`, `ANTICIPATION_LAYER`), reste dans les bornes `hard`
 * de `bounds`, à `ANTICIPATION_WALL_CLEARANCE` des vitres.
 */
export function anticipationTargetInto(
  fish: Fish,
  meal: MealAnticipation,
  bounds: SwimBounds,
  out: Vec3,
): Vec3 | null {
  if (!(meal.factor > 0) || !anticipatesMeal(fish.species)) {
    return null;
  }
  const rank = fraction(fish.id * GOLDEN);
  if (!(meal.factor > rank)) {
    return null;
  }
  const angle = 2 * Math.PI * rank;
  const radius = ANTICIPATION_SPREAD * Math.sqrt(fraction(fish.id * SPREAD_FACTOR));
  const { hard } = bounds;
  out.x = clampInside(meal.x + Math.cos(angle) * radius, hard.minX, hard.maxX);
  out.z = clampInside(meal.z + Math.sin(angle) * radius, hard.minZ, hard.maxZ);
  const depth = ANTICIPATION_DEPTH + ANTICIPATION_LAYER * fraction(fish.id * LAYER_FACTOR);
  out.y = clamp(hard.maxY - depth, hard.minY, hard.maxY);
  const dx = out.x - fish.x;
  const dz = out.z - fish.z;
  return dx * dx + dz * dz < ANTICIPATION_HOVER_RADIUS * ANTICIPATION_HOVER_RADIUS ? null : out;
}

/**
 * `value` ramené dans [`min`, `max`] à `ANTICIPATION_WALL_CLEARANCE` des bords, ou au milieu
 * si l'intervalle est plus étroit que deux fois cet écart.
 */
function clampInside(value: number, min: number, max: number): number {
  const low = min + ANTICIPATION_WALL_CLEARANCE;
  const high = max - ANTICIPATION_WALL_CLEARANCE;
  return low > high ? (min + max) / 2 : clamp(value, low, high);
}

/** Partie fractionnaire, dans [0, 1). */
function fraction(value: number): number {
  return value - Math.floor(value);
}
