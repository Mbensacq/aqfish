import {
  cachedAlgaePatches,
  hasAlgae,
  scrapeAlgaeInPlace,
  scrapedPatch,
  scrapedPatchesAlong,
  type AlgaePatch,
  type ScraperRay,
} from './algae';
import { withCatappaCount } from './catappa';
import { environmentWater } from './environment';
import {
  initialMaintenance,
  maintenanceDone,
  type MaintenanceState,
  type MaintenanceTask,
} from './maintenance';
import {
  hasPlantGrowth,
  isGrowingPlant,
  plantCuttable,
  plantShade,
  prunePlantInPlace,
  shownGrowth,
  type MutablePlantGrowth,
} from './plant-growth';
import { MAX_CONCENTRATIONS, type MutableWaterState } from './water';
import { cloneWorld } from './world-clone';
import type { MutableWorld, World } from './world-types';

/** Algues, plantes, entretien et feuilles de catappa du bac (#1247 : sortis de `sim/world.ts`). */

/** Plaques d'algues du bac de `world` (`algaePatches`), vides hors des bacs à algues. */
export function worldAlgaePatches(world: World): readonly AlgaePatch[] {
  return hasAlgae(world.environment)
    ? cachedAlgaePatches(world.seed, environmentWater(world))
    : NO_ALGAE_PATCHES;
}

const NO_ALGAE_PATCHES: readonly AlgaePatch[] = Object.freeze([]);

/**
 * Raclette (issue #476), **en modifiant** `world` : retire la plaque d'algues visible
 * touchée la première par le rayon (`origin`, `direction`, repère du bac). Ne touche ni aux
 * poissons ni au reste de l'eau. Renvoie l'indice de la plaque retirée, `-1` si aucune.
 */
export function scrapeWorldAlgaeInPlace(
  world: MutableWorld,
  origin: readonly [number, number, number],
  direction: readonly [number, number, number],
): number {
  const index = scrapedPatch(worldAlgaePatches(world), world.water.algae, origin, direction);
  return index >= 0 && scrapeAlgaeInPlace(world.water as MutableWaterState, index) ? index : -1;
}

/**
 * Passage de raclette le long d'une trajectoire (#604), **en modifiant** `world` : chaque
 * plaque visible touchée par l'un des rayons `rays` est retirée (`scrapedPatchesAlong`).
 * Renvoie les indices des plaques retirées, dans l'ordre du passage.
 */
export function scrapeWorldAlgaeAlongInPlace(
  world: MutableWorld,
  rays: readonly ScraperRay[],
): number[] {
  const touched = scrapedPatchesAlong(worldAlgaePatches(world), world.water.algae, rays);
  for (const index of touched) {
    scrapeAlgaeInPlace(world.water as MutableWaterState, index);
  }
  return touched;
}

/**
 * Ammoniaque ajoutée par une coupe de la séance d'entretien (#623) : la partie coupée pourrit.
 * En mg/L ; approximation de jeu (ancienne valeur 0,05 convertie, issue #793).
 */
export const PLANT_CUT_AMMONIA = 0.025;

/**
 * Coupe de la séance d'entretien (étape « taille », #623), **en modifiant** `world` : taille la
 * plante d'indice `index` de `World.decor` (`pruneWorldPlantInPlace`, cette plante seulement)
 * et la partie coupée ajoute `PLANT_CUT_AMMONIA` d'ammoniaque (déchet organique, bornée à
 * `MAX_CONCENTRATIONS.ammonia`). Renvoie vrai si une partie a été coupée ; faux (monde
 * inchangé) pour un indice inconnu, un autre élément, une plante sans pousse visible ou un bac
 * où rien ne pousse.
 * La plante repousse ensuite selon son modèle (`stepPlantGrowthInPlace`).
 */
export function cutWorldPlantInPlace(world: MutableWorld, index: number): boolean {
  if (!pruneWorldPlantInPlace(world, index)) {
    return false;
  }
  const water = world.water as MutableWaterState;
  water.ammonia = Math.min(MAX_CONCENTRATIONS.ammonia, water.ammonia + PLANT_CUT_AMMONIA);
  return true;
}

/**
 * Taille (issue #477), **en modifiant** `world` : ramène la plante à tige d'indice `index` de
 * `World.decor` à sa hauteur de repli (`prunePlantInPlace`). Renvoie vrai si elle a raccourci
 * (faux pour un autre élément, une plante sans pousse visible ou un bac où rien ne pousse).
 */
export function pruneWorldPlantInPlace(world: MutableWorld, index: number): boolean {
  const item = world.decor[index];
  if (!item || !isGrowingPlant(item) || !hasPlantGrowth(world.environment)) {
    return false;
  }
  return prunePlantInPlace(
    world.water.plantGrowth as MutablePlantGrowth | undefined,
    item,
    environmentWater(world).maxY,
  );
}

/**
 * Commence le suivi de l'entretien de `world` au temps courant s'il n'a pas encore de
 * calendrier (#513) : un bac neuf ou une ancienne sauvegarde ne part pas en retard.
 */
export function ensureWorldMaintenanceInPlace(world: MutableWorld): MaintenanceState {
  return (world.maintenance ??= initialMaintenance(world.time));
}

/** Enregistre la tâche d'entretien `task` faite maintenant, **en modifiant** `world` (#513). */
export function recordWorldMaintenanceInPlace(world: MutableWorld, task: MaintenanceTask): void {
  world.maintenance = maintenanceDone(ensureWorldMaintenanceInPlace(world), task, world.time);
}

/** Vrai si le bac a une plante à tige à tailler (#513). */
export function worldHasPrunablePlants(world: World): boolean {
  return hasPlantGrowth(world.environment) && world.decor.some(isGrowingPlant);
}

/**
 * Vrai si une plante du bac a une pousse à couper maintenant (#644) : la taille la
 * raccourcirait (`plantCuttable`). Faux quand toutes les plantes à tige sont à leur hauteur
 * d'origine (ou presque), ou dans un bac où rien ne pousse.
 */
export function worldHasCuttablePlants(world: World): boolean {
  if (!hasPlantGrowth(world.environment)) {
    return false;
  }
  const surface = environmentWater(world).maxY;
  return world.decor.some((item) => plantCuttable(world.water.plantGrowth, item, surface));
}

/**
 * Pousse affichée (voxels entiers, `shownGrowth`, #477) de l'élément d'indice `index` de
 * `World.decor` : 0 pour un autre élément, ou dans un bac où rien ne pousse.
 */
export function worldShownPlantGrowth(world: World, index: number): number {
  const item = world.decor[index];
  return item && isGrowingPlant(item) && hasPlantGrowth(world.environment)
    ? shownGrowth(world.water.plantGrowth, item, environmentWater(world).maxY)
    : 0;
}

/** Lumière gardée au fond du bac de `world` sous les plantes hautes (`plantShade`, #477). */
export function worldPlantShade(world: World): number {
  return hasPlantGrowth(world.environment)
    ? plantShade(world.water.plantGrowth, world.decor, environmentWater(world).maxY)
    : 1;
}

/**
 * Nombre de feuilles de catappa (`withCatappaCount`, issue #239) : renvoie un nouvel état,
 * `world` n'est jamais modifié.
 * @throws RangeError comme `withCatappaCount`.
 */
export function setWorldCatappa(world: World, count: number): World {
  const next = cloneWorld(world);
  setWorldCatappaInPlace(next, count);
  return next;
}

/**
 * Comme `setWorldCatappa`, **en modifiant** `world` : feuilles neuves ajoutées, les plus
 * décomposées retirées d'abord ; sans feuille, le champ `catappa` disparaît de l'eau.
 * Réservé au propriétaire unique du monde (`ui/aquarium-host`).
 * @throws RangeError comme `withCatappaCount` (monde inchangé).
 */
export function setWorldCatappaInPlace(world: MutableWorld, count: number): void {
  const leaves = withCatappaCount(world.water.catappa, count);
  const water = world.water as MutableWaterState;
  if (leaves.length === 0) {
    delete water.catappa;
  } else {
    water.catappa = leaves;
  }
}
