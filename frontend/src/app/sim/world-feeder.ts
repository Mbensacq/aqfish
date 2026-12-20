import {
  createFeeder,
  feederHours,
  hasFeeder,
  rationsDue,
  refillFeederInPlace,
  takeRationsInPlace,
} from './auto-feeder';
import type { DayClock } from './daylight';
import { FOOD_PER_DROP } from './food';
import { isScavenger } from './scavenging';
import { SPECIES } from './species';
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
 * Granulés d'une ration du distributeur par animal du bac (issue #1296) : un peu plus que ce
 * qu'il mange par jour de jeu (un guppy, le plus vorace, a faim de 0,5 par jour, soit deux
 * granulés de `PELLET_SATIATION`). Une ration est donc réglée pour un repas par jour : à quatre
 * rations par jour, le surplus pourrit au fond (scénario « Le distributeur qui part en
 * week-end »). **Approximation de jeu.**
 */
export const FEEDER_PELLETS_PER_ANIMAL = 2;

/**
 * Lâchers de granulés (`FOOD_PER_DROP` chacun) d'une ration du distributeur pour les animaux
 * `animals` (issue #1296) : `FEEDER_PELLETS_PER_ANIMAL` granulés par animal qui mange les
 * granulés ou les restes (`hungerCounts`, ou charognard comme au gros pas,
 * `feedAnimalsInPlace`), arrondi au lâcher supérieur, faim ou non (l'appareil ne voit pas les
 * poissons) ; au moins un lâcher. Avant, une ration ne valait qu'un lâcher, quel que soit le bac.
 */
export function feederRationDrops(animals: readonly Entity[]): number {
  let eaters = 0;
  for (const animal of animals) {
    if (hungerCounts(SPECIES[animal.species]) || isScavenger(animal.species)) {
      eaters++;
    }
  }
  return Math.max(1, Math.ceil((eaters * FEEDER_PELLETS_PER_ANIMAL) / FOOD_PER_DROP));
}

/**
 * Lâchers de granulés des rations dues entre `startTime` (exclu) et `world.time` (inclus) sur
 * l'horloge `clock` (`rationsDue`), **en retirant** ces rations de la réserve du distributeur
 * de `world` (`takeRationsInPlace`) : rations réellement lâchées × `feederRationDrops`.
 * 0 sans distributeur, réserve vide ou aucune ration due.
 */
export function feederDropsDue(world: MutableWorld, clock: DayClock, startTime: number): number {
  const { feeder } = world;
  if (feeder === undefined) {
    return 0;
  }
  const due = rationsDue(clock, startTime, world.time, feeder.hours);
  if (due === 0) {
    return 0;
  }
  return takeRationsInPlace(feeder, due) * feederRationDrops(world.entities);
}
