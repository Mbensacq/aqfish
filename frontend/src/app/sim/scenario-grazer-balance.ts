import { MAX_TOTAL_FISH } from './constants';
import type { DecorItem } from './decor';
import type { EnvironmentId } from './environment';
import { grazerOf } from './grazing';
import {
  growthOf,
  hasPlantGrowth,
  isGrowingPlant,
  MAX_SAVED_PLANT_GROWTH,
  type PlantGrowth,
} from './plant-growth';
import { plantSpecies, plantSpeciesOf, type PlantSpeciesId } from './plant-species';
import { countOutOf, outOf } from './scenario-bounds';
import type { Entity } from './world-types';

/**
 * Brouteur et plante fragile vus par les scénarios guidés (#1278, ADR 0214) : condition
 * `grazer-balance`, vraie quand le bac compte au moins `grazers` brouteurs d'algues (`GRAZERS` de
 * `sim/grazing.ts` : néritine, otocinclus, ancistrus, crevette cerise), que ses vitres sont
 * couvertes d'algues à `coverage` au plus (`algaeCoverage`) et que la plus basse pousse de ses
 * plantes à tige exigeantes en lumière (besoin `fort`, `sim/plant-light.ts`) atteint `growth`
 * voxels. Elle dit qu'un brouteur a réglé les algues sans que la plante fragile en pâtisse.
 *
 * Ni le broutage, ni les plantes n'exposent ces grandeurs : le nombre de brouteurs se compte sur
 * les animaux du bac et la pousse se lit dans `WaterState.plantGrowth`, sans champ ajouté au
 * monde ; ni la simulation, ni le format de sauvegarde ne changent.
 *
 * Adaptation à la simulation (#1278) : les brouteurs d'algues du jeu ne mangent aucune plante
 * (seuls le poisson rouge et le koï en grignotent, `sim/plant-grazing.ts`, absents du bac
 * tropical). Ce qui abîme la plante fragile, c'est l'autre façon de « régler » les algues :
 * baisser l'éclairage. Une plante à fort besoin ne pousse plus à mi-lumière et dépérit en dessous
 * (`plantLightResponse`), alors que les algues déjà posées restent sur les vitres.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Pousse lue quand le bac n'a aucune plante fragile : sous tout seuil admis (`growth` ≥ 0). */
export const NO_FRAGILE_PLANT = -1;

/** Relevé lu par `grazer-balance`, en plus de la couverture des algues. */
export interface GrazerBalanceFacts {
  /** Brouteurs d'algues du bac (`grazerOf`). */
  readonly grazers: number;
  /**
   * Plus basse pousse des plantes à tige à fort besoin de lumière, en voxels ;
   * `NO_FRAGILE_PLANT` sans aucune.
   */
  readonly fragileGrowth: number;
}

/** Vrai si `item` est une plante à tige à fort besoin de lumière : une plante fragile. */
export function isFragilePlant(item: DecorItem): boolean {
  return (
    isGrowingPlant(item) && plantSpeciesOf({ form: 'tall', species: item.species }).light === 'fort'
  );
}

/** Brouteurs d'algues parmi `entities`, sans tableau intermédiaire. */
export function countGrazers(entities: readonly Pick<Entity, 'species'>[]): number {
  let count = 0;
  for (const animal of entities) {
    if (grazerOf(animal.species) !== undefined) {
      count++;
    }
  }
  return count;
}

/** Plus basse pousse des plantes fragiles de `decor`, `NO_FRAGILE_PLANT` sans aucune. */
export function fragilePlantGrowth(
  decor: readonly DecorItem[],
  growth: PlantGrowth | undefined,
): number {
  let lowest = Number.POSITIVE_INFINITY;
  for (const item of decor) {
    if (isFragilePlant(item)) {
      lowest = Math.min(lowest, growthOf(growth, item.seed));
    }
  }
  return lowest === Number.POSITIVE_INFINITY ? NO_FRAGILE_PLANT : lowest;
}

/** Relevé de `grazer-balance` pour les animaux `entities`, le décor `decor` et sa pousse. */
export function grazerBalanceFacts(
  entities: readonly Pick<Entity, 'species'>[],
  decor: readonly DecorItem[],
  growth: PlantGrowth | undefined,
): GrazerBalanceFacts {
  return { grazers: countGrazers(entities), fragileGrowth: fragilePlantGrowth(decor, growth) };
}

/** Condition `grazer-balance`. */
export interface GrazerBalanceCondition {
  readonly kind: 'grazer-balance';
  /** Brouteurs d'algues voulus au moins, entier dans [1, `MAX_TOTAL_FISH`]. */
  readonly grazers: number;
  /** Couverture moyenne des vitres par les algues, au plus, dans [0, 1]. */
  readonly coverage: number;
  /** Pousse de la plante fragile la moins poussée, au moins, en voxels, dans [0, 1000]. */
  readonly growth: number;
}

/**
 * Vrai si le bac compte au moins `grazers` brouteurs, des algues à `coverage` au plus et une
 * plante fragile poussée d'au moins `growth` voxels (aucune plante fragile : jamais). Un relevé
 * non fini ne la rend jamais vraie.
 */
export function grazerBalanced(
  condition: Pick<GrazerBalanceCondition, 'grazers' | 'coverage' | 'growth'>,
  facts: GrazerBalanceFacts & { readonly algaeCoverage: number },
): boolean {
  return (
    Number.isFinite(facts.algaeCoverage) &&
    Number.isFinite(facts.fragileGrowth) &&
    facts.grazers >= condition.grazers &&
    facts.algaeCoverage <= condition.coverage &&
    facts.fragileGrowth >= condition.growth
  );
}

/**
 * Raison pour laquelle `grazer-balance` ne peut jamais devenir vraie, `null` si elle le peut :
 * brouteurs entiers dans [1, `MAX_TOTAL_FISH`] (à 0, la consigne ne demanderait aucun brouteur),
 * couverture dans [0, 1], pousse dans [0, `MAX_SAVED_PLANT_GROWTH`].
 */
export function grazerBalanceUnreachable(
  condition: Pick<GrazerBalanceCondition, 'grazers' | 'coverage' | 'growth'>,
): string | null {
  return (
    countOutOf(condition.grazers, 1, MAX_TOTAL_FISH, 'brouteurs d’algues') ??
    outOf(condition.coverage, 0, 1, 'couverture des algues') ??
    outOf(condition.growth, 0, MAX_SAVED_PLANT_GROWTH, 'pousse de la plante fragile (voxels)')
  );
}

/** Champs du bac de départ lus pour la plante fragile. */
interface FragileStart {
  readonly environment: EnvironmentId;
  readonly withoutPlants?: boolean;
  readonly fragilePlant?: PlantSpeciesId;
}

/**
 * Raison pour laquelle la plante fragile de départ `start.fragilePlant` est impossible, `null`
 * sinon (ou sans plante fragile) : espèce à tige, dans un bac où les plantes poussent et qui garde
 * ses plantes.
 */
export function invalidFragilePlant(start: FragileStart): string | null {
  const species = start.fragilePlant;
  if (species === undefined) {
    return null;
  }
  if (plantSpecies(species).form !== 'tall') {
    return `plante fragile : espèce à tige attendue (reçu : ${species})`;
  }
  if (!hasPlantGrowth(start.environment) || start.withoutPlants === true) {
    return `plante fragile dans un bac sans plante qui pousse (${start.environment})`;
  }
  return null;
}

/**
 * Décor `decor` dont la première plante à tige prend l'espèce `species` (#1278) ; sans espèce,
 * `decor` lui-même. Même place, même graine : seule l'espèce change.
 */
export function withFragilePlant(
  decor: readonly DecorItem[],
  species: PlantSpeciesId | undefined,
): readonly DecorItem[] {
  if (species === undefined) {
    return decor;
  }
  const index = decor.findIndex(isGrowingPlant);
  return index < 0 ? decor : decor.map((item, i) => (i === index ? { ...item, species } : item));
}
