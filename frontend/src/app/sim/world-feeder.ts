import {
  createFeeder,
  feederBottomDropPoint,
  feederHours,
  hasFeeder,
  rationsDue,
  refillFeederInPlace,
  takeRationsInPlace,
} from './auto-feeder';
import { DEFAULT_DAY_LENGTH_SECONDS, type DayClock } from './daylight';
import { feederFrontPoint, type FeederGround } from './feeder-landing';
import { feederMealPoint } from './feeder-meal-point';
import { hungerPerSecond } from './feeding';
import { PELLET_SATIATION, SUCTION_FEEDERS } from './feeding-constants';
import type { FoodKind } from './food-kind-catalog';
import { isScavenger } from './scavenging';
import { SPECIES, type SpeciesId } from './species';
import type { PopulationCounts } from './population';
import { hungerCounts } from './wellbeing';
import type { Entity, MutableWorld } from './world-types';

/** Distributeur automatique du bac (issue #583), sorti de `sim/world.ts` (issue #892). */

/**
 * Pose, règle ou retire le distributeur automatique du bac (issue #583), **en modifiant**
 * `world` : `null` le retire ; des heures (1 à 4, normalisées par `feederHours`) le posent,
 * plein, ou changent les heures d'un distributeur déjà posé sans toucher à sa réserve.
 * Renvoie faux, sans rien changer, pour des heures invalides ou un bac sans distributeur
 * possible (`hasFeeder`).
 */
export function setWorldFeederInPlace(
  world: MutableWorld,
  hours: readonly number[] | null,
): boolean {
  if (hours === null) {
    delete world.feeder;
    return true;
  }
  const normalized = feederHours(hours);
  if (normalized === null || !hasFeeder(world.environment)) {
    return false;
  }
  world.feeder =
    world.feeder === undefined
      ? createFeeder(normalized)
      : { hours: normalized, stock: world.feeder.stock };
  return true;
}

/**
 * Remplit le distributeur du bac (issue #583), **en modifiant** `world` ; faux sans
 * distributeur.
 */
export function refillWorldFeederInPlace(world: MutableWorld): boolean {
  if (world.feeder === undefined) {
    return false;
  }
  refillFeederInPlace(world.feeder);
  return true;
}

/**
 * Marge d'une ration du distributeur sur ce que mangent les animaux en un jour de jeu
 * (`dailyPellets`) : 1,1. Jusqu'à #1333, la marge valait 1 mais chaque part était arrondie au
 * lâcher supérieur (`FOOD_PER_DROP`, 5 granulés) : au récif par défaut, 15 granulés pour 11,4
 * mangés, et le quart de la ration pourrissait. La ration se compte maintenant au granulé ; à
 * 1, un poisson-clown sur trois restait sans rien certains jours, d'où 10 % de marge. Plus de
 * marge polluait l'eau (#1308). À quatre rations par jour, le surplus pourrit au fond
 * (scénario « Le distributeur qui part en week-end »). **Approximation de jeu.**
 */
export const FEEDER_RATION_MARGIN = 1.1;

/**
 * Plus haute tranche de repas (`feeding.maxHeightRatio`) d'une espèce qui ne mange qu'au fond
 * (#1308) : corydoras, kuhli et ancistrus (0,1) ne remarquent un granulé que posé ou presque.
 * **Approximation de jeu.**
 */
export const BOTTOM_FEEDING_MAX_RATIO = 0.15;

/** Nourriture de la part du fond d'une ration (`feederRation`) : elle coule aussitôt. */
export const FEEDER_BOTTOM_FOOD: FoodKind = 'granules-coulants';

/**
 * Granulés (`PELLET_SATIATION` chacun) que mange en un jour de jeu un animal de l'espèce
 * `species` : la montée de sa faim sur `DEFAULT_DAY_LENGTH_SECONDS` (`hungerPerSecond`).
 * Un néon en mange 1,67, un guppy 2, un corydoras 1,25.
 */
export function dailyPellets(species: SpeciesId): number {
  return (hungerPerSecond(SPECIES[species]) * DEFAULT_DAY_LENGTH_SECONDS) / PELLET_SATIATION;
}

/**
 * Vrai si `species` mange au fond seulement : poisson dont la faim compte (`hungerCounts`) et
 * dont la tranche de repas ne dépasse pas `BOTTOM_FEEDING_MAX_RATIO`, ou charognard
 * (`isScavenger`, qui ne mange que les granulés posés), ou l'axolotl, qui les aspire (#1395).
 */
export function eatsAtBottom(species: SpeciesId): boolean {
  const def = SPECIES[species];
  return (
    isScavenger(species) ||
    SUCTION_FEEDERS.has(species) ||
    (hungerCounts(def) && def.feeding.maxHeightRatio <= BOTTOM_FEEDING_MAX_RATIO)
  );
}

/**
 * Vrai si le distributeur nourrit `species` : sa part compte dans la ration (`feederRation`),
 * mangeur de granulés (`hungerCounts`) ou du fond (`eatsAtBottom`, axolotl compris). Faux pour
 * les grenouilles et les tritons, qui ne cherchent pas la nourriture.
 */
export function eatsFromFeeder(species: SpeciesId): boolean {
  return eatsAtBottom(species) || hungerCounts(SPECIES[species]);
}

/**
 * Vrai si un animal au moins des effectifs `population` mange la ration du distributeur
 * (`eatsFromFeeder`) : sinon, il ne lâche rien (#1333) et le panneau le dit.
 */
export function hasFeederEaters(population: PopulationCounts): boolean {
  return Object.entries(population).some(
    ([species, count]) => count > 0 && eatsFromFeeder(species as SpeciesId),
  );
}

/** Granulés d'une ration : paillettes pour la pleine eau, granulés coulants pour le fond. */
export interface FeederRation {
  readonly flakePellets: number;
  readonly bottomPellets: number;
}

/**
 * Ration du distributeur pour les animaux `animals` (#1296, #1308, #1333), faim ou non
 * (l'appareil ne voit pas les poissons) : pour chaque animal qui mange les granulés
 * (`hungerCounts`) ou les restes (charognard, comme au gros pas, `feedAnimalsInPlace`),
 * `dailyPellets` × `FEEDER_RATION_MARGIN` granulés ; la part des animaux du fond
 * (`eatsAtBottom`) en granulés coulants, le reste en paillettes, chaque part arrondie au granulé
 * supérieur. Aucun granulé sans mangeur (grenouilles seules, #1333). L'axolotl compte pour
 * `dailyPellets` depuis qu'il aspire les pastilles du fond (#1395). Avant #1308, toute la ration tombait en paillettes
 * (deux par animal) : mangées en pleine eau, elles n'atteignaient jamais les corydoras.
 */
export function feederRation(animals: readonly Entity[]): FeederRation {
  let flakes = 0;
  let bottom = 0;
  for (const animal of animals) {
    const { species } = animal;
    if (eatsAtBottom(species)) {
      bottom += dailyPellets(species);
    } else if (hungerCounts(SPECIES[species])) {
      flakes += dailyPellets(species);
    }
  }
  return { flakePellets: pelletsFor(flakes), bottomPellets: pelletsFor(bottom) };
}

/**
 * Granulés entiers pour `need` granulés × `FEEDER_RATION_MARGIN`, arrondis au-dessus (à 1e-9
 * près, pour qu'un compte juste ne gagne pas un granulé par l'erreur d'arrondi des réels) ; 0
 * sans besoin.
 */
function pelletsFor(need: number): number {
  return need > 0 ? Math.ceil(need * FEEDER_RATION_MARGIN - 1e-9) : 0;
}

/** Granulés d'une ration (`feederRation`), toutes parts comprises. */
export function feederRationPellets(animals: readonly Entity[]): number {
  const { flakePellets, bottomPellets } = feederRation(animals);
  return flakePellets + bottomPellets;
}

/**
 * Rations dues entre `startTime` (exclu) et `world.time` (inclus) sur l'horloge `clock`
 * (`rationsDue`), **retirées** de la réserve du distributeur de `world` (`takeRationsInPlace`) :
 * nombre de rations réellement lâchées. 0 sans distributeur, réserve vide ou aucune ration due.
 */
export function feederRationsDue(world: MutableWorld, clock: DayClock, startTime: number): number {
  const { feeder } = world;
  if (feeder === undefined) {
    return 0;
  }
  const due = rationsDue(clock, startTime, world.time, feeder.hours);
  return due === 0 ? 0 : takeRationsInPlace(feeder, due);
}

/** Granulés lâchés d'un même point, d'une même nourriture (`feederDrops`). */
export interface FeederDrop {
  readonly x: number;
  readonly z: number;
  readonly kind: FoodKind;
  /** Nombre de granulés (lâchés par dépôts de `FOOD_PER_DROP`, le dernier partiel). */
  readonly count: number;
}

const NO_DROPS: readonly FeederDrop[] = Object.freeze([]);

/**
 * Lâchers des rations dues (`feederRationsDue`, réserve diminuée d'autant) dans le lieu
 * `ground` (#1308) : les paillettes de `feederRation` au point d'arrivée du repas
 * (`feederMealPoint` : près de l'anémone des poissons-clowns, sinon sur le sol libre près du
 * point de chute), la part du fond en granulés coulants au milieu du bac
 * (`feederBottomDropPoint`), ou devant la vitre avant s'il y a un axolotl (`feederFrontPoint`,
 * #1411). Aucun sans ration due (rien n'est alloué).
 */
export function feederDrops(
  world: MutableWorld,
  clock: DayClock,
  startTime: number,
  ground: FeederGround,
): readonly FeederDrop[] {
  const rations = feederRationsDue(world, clock, startTime);
  if (rations === 0) {
    return NO_DROPS;
  }
  const { flakePellets, bottomPellets } = feederRation(world.entities);
  const flakes = feederMealPoint(world, ground);
  const bottom = world.entities.some(({ species }) => SUCTION_FEEDERS.has(species))
    ? feederFrontPoint(world.decor, ground)
    : feederBottomDropPoint(ground.water);
  return [
    { x: flakes.x, z: flakes.z, kind: 'paillettes', count: rations * flakePellets },
    { x: bottom.x, z: bottom.z, kind: FEEDER_BOTTOM_FOOD, count: rations * bottomPellets },
  ];
}
