import type { DecorItem } from './decor';
import { isTankResizable, placeDimensions, type EnvironmentId, type Place } from './environment';
import { plantSpecies, type PlantSpeciesId } from './plant-species';
import { SPECIES, type SpeciesId } from './species';
import type { TankDimensions } from './tank';
import { clampTankDimensionsIn } from './tank-limits';
import { createWorld } from './world';
import type { PopulationEntry, World } from './world-types';

/**
 * Bac **envisagé** du verdict « avant d'acheter » rendu en monde du simulateur (issue #996,
 * ADR 0209) : même volume autant que le milieu le permet, animaux et plantes choisis, sans autre
 * décor. Sert aux trois mois en accéléré (`sim/purchase-forecast.ts`) et à « Voir ce bac ».
 * Pur et déterministe : mêmes entrées, même monde.
 */

/** Graine des bacs envisagés : fixe, pour que le même plan donne toujours le même bac. */
export const PLANNED_TANK_SEED = 1;

/** Plan minimal d'un bac envisagé (sous-ensemble de `PurchasePlan`). */
export interface PlannedTankInput {
  readonly liters: number;
  readonly environment: EnvironmentId;
  readonly animals: readonly PopulationEntry[];
  readonly plants: readonly PlantSpeciesId[];
}

/** Part de la largeur occupée par la rangée de plantes, centrée. */
const PLANT_ROW_WIDTH = 0.7;
/** Profondeur de la rangée de plantes, en part de la profondeur depuis le centre (vers le fond). */
const PLANT_ROW_DEPTH = -0.3;

function boxLiters({ width, height, depth }: TankDimensions): number {
  return width * height * depth * 1000;
}

/**
 * Lieu du bac : dans un milieu réglable (tropical, eau froide), dimensions de l'environnement
 * mises à l'échelle pour approcher `liters`, la largeur rattrapant l'arrondi des autres, bornées
 * (`clampTankDimensionsIn`) ; ailleurs, le
 * bac du milieu tel quel (volume fixe).
 */
export function plannedPlace(environment: EnvironmentId, liters: number): Place {
  if (!isTankResizable(environment) || !(liters > 0) || !Number.isFinite(liters)) {
    return environment;
  }
  const origin = placeDimensions(environment);
  const scale = Math.cbrt(liters / boxLiters(origin));
  const scaled = clampTankDimensionsIn(environment, {
    width: origin.width * scale,
    height: origin.height * scale,
    depth: origin.depth * scale,
  });
  // Hauteur et profondeur arrondies au pas : la largeur rattrape l'écart de volume.
  const width = liters / (scaled.height * scaled.depth * 1000);
  return { environment, dimensions: clampTankDimensionsIn(environment, { ...scaled, width }) };
}

/** Une plante par espèce choisie, en rangée vers le fond, de gauche à droite. */
function plantDecor(plants: readonly PlantSpeciesId[], dims: TankDimensions): DecorItem[] {
  const ids = [...new Set(plants)];
  return ids.map((species, index) => {
    const offset = ids.length === 1 ? 0 : index / (ids.length - 1) - 0.5;
    return {
      kind: 'plant',
      x: offset * PLANT_ROW_WIDTH * dims.width,
      z: PLANT_ROW_DEPTH * dims.depth,
      rotation: 0,
      scale: 1,
      seed: index + 1,
      form: plantSpecies(species).form,
      species,
    };
  });
}

/** Animaux retenus : espèces connues, effectifs entiers strictement positifs, cumulés. */
export function plannedAnimals(animals: readonly PopulationEntry[]): PopulationEntry[] {
  const counts = new Map<SpeciesId, number>();
  for (const { species, count } of animals) {
    const n = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
    if (n > 0 && Object.hasOwn(SPECIES, species)) {
      counts.set(species, (counts.get(species) ?? 0) + n);
    }
  }
  return [...counts].map(([species, count]) => ({ species, count }));
}

/**
 * Monde du bac envisagé : lieu `plannedPlace`, animaux `plannedAnimals` (sauf si
 * `withAnimals` vaut `false`), une plante par espèce choisie, graine `PLANNED_TANK_SEED`.
 * Filtre de départ : celui du milieu (le cyclage d'un bac neuf est fait par l'appelant).
 * @throws RangeError si une plante n'est pas du catalogue.
 */
export function plannedWorld(
  plan: PlannedTankInput,
  options: { withAnimals?: boolean } = {},
): World {
  const place = plannedPlace(plan.environment, plan.liters);
  const decor = plantDecor(plan.plants, placeDimensions(place));
  const animals = options.withAnimals === false ? [] : plannedAnimals(plan.animals);
  return createWorld(PLANNED_TANK_SEED, animals, [], decor, place);
}
