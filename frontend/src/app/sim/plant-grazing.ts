import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import type { DecorItem } from './decor';
import { isGrowingPlant, plantLimits, type MutablePlantGrowth } from './plant-growth';
import { plantSpeciesOf } from './plant-species';
import type { SheetField } from './sheet-field';
import { approx } from './sheet-field';
import type { SpeciesId } from './species';
import { assertTimeStep } from './time-step';

/**
 * Plantes mangées (issue #948, lot 1b de #912, ADR 0197) : les animaux listés dans le catalogue
 * comme « mangée par » (`eatenBy`, `sim/plant-species-data.ts`) grignotent la pousse des plantes
 * à tige du bac. Fonctions pures et déterministes, sans tirage ni allocation par pas.
 *
 * Règles :
 * - chaque mangeur retire au plus `PLANT_EATERS[espèce]` voxels de pousse par jour de jeu,
 *   répartis sur les plantes qu'il mange en proportion de leur pousse (les plus hautes reculent
 *   le plus) ; les animaux mangent dans l'ordre du tableau ;
 * - **seuil minimal** : une plante n'est jamais rongée sous sa hauteur d'origine (pousse 0) ; elle
 *   n'est jamais retirée du décor et repousse dès qu'on la laisse tranquille ;
 * - une plante dont l'espèce n'est pas listée pour ce mangeur n'est pas touchée ;
 * - le grignotage ne calme pas la faim (les repas restent la nourriture des poissons).
 *
 * Touffes et plantes flottantes n'ont pas encore de pousse simulée (`sim/plant-growth.ts`) : elles
 * ne sont pas réduites (formes des nouvelles espèces : #915).
 */

/**
 * Pousse mangée par jour de jeu et par animal, en voxels (**approximations de jeu**) : un koï,
 * plus gros, mange deux fois plus qu'un poisson rouge ; une plante bien nourrie (6 voxels par jour
 * en moyenne) pousse encore sous la dent de deux poissons rouges ; privée d'azote (le quart), plus.
 */
export const PLANT_EATERS: Readonly<Partial<Record<SpeciesId, SheetField<number>>>> = Object.freeze(
  {
    rouge: approx(1),
    koi: approx(2),
  },
);

/** Animal vu par le grignotage des plantes. */
export interface PlantEatingAnimal {
  readonly species: SpeciesId;
}

/** Vrai si l'espèce `species` grignote des plantes. */
export function eatsPlants(species: SpeciesId): boolean {
  return PLANT_EATERS[species] !== undefined;
}

/** Vrai si `item` est une plante à tige que l'espèce `eater` mange. */
export function isEdibleBy(item: DecorItem, eater: SpeciesId): boolean {
  return (
    isGrowingPlant(item) &&
    plantSpeciesOf({ form: 'tall', species: item.species }).eatenBy.includes(eater)
  );
}

/**
 * Grignotage d'un pas `dt`, **en modifiant** `growth` (pousse des plantes, par graine) : voir les
 * règles du module. Une pousse ramenée à zéro est retirée. Renvoie la pousse mangée, en voxels
 * (0 sans mangeur ni pousse).
 * @throws RangeError si `dt` n'est pas un pas valide.
 */
export function grazePlantsInPlace(
  growth: MutablePlantGrowth | undefined,
  decor: readonly DecorItem[],
  animals: readonly PlantEatingAnimal[],
  dt: number,
  surface: number,
): number {
  assertTimeStep(dt);
  if (growth === undefined) {
    return 0;
  }
  let eaten = 0;
  for (const animal of animals) {
    const rate = PLANT_EATERS[animal.species]?.value;
    if (rate !== undefined && rate > 0) {
      eaten += biteInPlace(
        growth,
        decor,
        animal.species,
        (rate * dt) / DEFAULT_DAY_LENGTH_SECONDS,
        surface,
      );
    }
  }
  return eaten;
}

/** Pousse totale des plantes que `eater` mange. */
function ediblePousse(
  growth: MutablePlantGrowth,
  decor: readonly DecorItem[],
  eater: SpeciesId,
  surface: number,
): number {
  let total = 0;
  for (const item of decor) {
    if (isEdibleBy(item, eater)) {
      total += growth[plantLimits(item, surface).key] ?? 0;
    }
  }
  return total;
}

/** Une bouchée de `want` voxels, répartie sur les plantes que `eater` mange ; renvoie sa taille. */
function biteInPlace(
  growth: MutablePlantGrowth,
  decor: readonly DecorItem[],
  eater: SpeciesId,
  want: number,
  surface: number,
): number {
  const total = ediblePousse(growth, decor, eater, surface);
  const bite = Math.min(want, total);
  if (!(bite > 0)) {
    return 0;
  }
  const keep = 1 - bite / total;
  for (const item of decor) {
    if (!isEdibleBy(item, eater)) {
      continue;
    }
    const { key } = plantLimits(item, surface);
    const now = growth[key];
    if (now === undefined) {
      continue;
    }
    if (keep > 0) {
      growth[key] = now * keep;
    } else {
      delete growth[key];
    }
  }
  return bite;
}
