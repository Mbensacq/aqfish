import { FRY_GROWTH_TIME, FRY_STAGES, hasFry, isFemale, isFry } from './fry';
import type { Fish } from './swimmer';
import { birthFryInPlace } from './world';
import type { MutableWorld } from './world-types';

/**
 * Alevins vus par les scénarios guidés (#1244, ADR 0214) : alevins sauvés, comptés par la
 * condition `fry-alive-at-least`, et portée récente posée au départ (`ScenarioStartTank.fry`).
 * Le modèle des alevins reste celui de `sim/fry.ts` (ADR 0107, refuge gradué de l'ADR 0176),
 * sans changement. À part de `sim/classroom-scenario.ts`, qui approche de la limite de taille des
 * fichiers.
 */

/**
 * Âge, en secondes simulées, à partir duquel un alevin compte comme sauvé : le stade juvénile
 * (`fryStage` 1, plus grand et moins pâle que le nouveau-né), soit 400 s. Un alevin né hors des
 * plantes est mangé bien avant (relevé du cycle 478 : aucun n'atteint cet âge sans plante sur
 * toute une séance) ; un nouveau-né, lui, est à l'abri pendant `FRY_SAFE_AGE` : compter tous les
 * alevins rendrait la condition vraie à chaque mise bas, même dans un bac nu.
 */
export const FRY_SAVED_AGE = FRY_GROWTH_TIME / FRY_STAGES;

/**
 * Alevins sauvés : alevins d'une espèce vivipare (`hasFry`, jeunes crevettes exclues) d'au
 * moins `FRY_SAVED_AGE` secondes. Un alevin devenu adulte ne compte plus.
 */
export function countFrySaved(animals: readonly Pick<Fish, 'species' | 'growth'>[]): number {
  let count = 0;
  for (const animal of animals) {
    if (isFry(animal) && hasFry(animal.species) && (animal.growth ?? 0) >= FRY_SAVED_AGE) {
      count++;
    }
  }
  return count;
}

/**
 * Portée récente au départ (`ScenarioStartTank.fry`), **en modifiant** `world` : la première
 * femelle adulte d'une espèce vivipare (`isFemale`, dans l'ordre des animaux) met bas `count`
 * nouveau-nés près d'elle (`birthFryInPlace`, âge 0), dans la limite des plafonds de l'espèce et
 * du bac. Aucun tirage ; sans mère, ou `count` nul, négatif ou non fini : aucun alevin. Renvoie
 * le nombre d'alevins nés.
 */
export function broodAtStartInPlace(world: MutableWorld, count: number): number {
  const wanted = Number.isFinite(count) ? Math.floor(count) : 0;
  const mother = world.entities.find(
    (fish) => hasFry(fish.species) && !isFry(fish) && isFemale(fish, world.seed),
  );
  if (mother === undefined) {
    return 0;
  }
  let born = 0;
  while (born < wanted && birthFryInPlace(world, mother) !== null) {
    born++;
  }
  return born;
}
