import {
  anemoneFootprints,
  anemoneHomes,
  anemoneLayout,
  type Anemone,
  type AnemoneHome,
} from './anemones';
import { coralLayout, type CoralColony } from './corals';
import type { DecorItem } from './decor';
import {
  environmentById,
  placeDimensions,
  placeEnvironment,
  placeKey,
  type Place,
} from './environment';
import { SPECIES, type AnemoneBondParams } from './species';
import type { Entity, World, WorldFeatures } from './world-types';

/*
 * Éléments du monde tirés de la graine (coraux, anémones et leurs points d'attache), sortis
 * de `world.ts` (#1292) avec leur cache par tableau de décor ; réexportés par `world.ts`.
 */

/**
 * Coraux (`sim/corals.ts`, ADR 0040) et anémones (`sim/anemones.ts`, ADR 0041) d'un
 * environnement, tirés de la graine autour du décor `decor` : ce que `createWorld` ajoute aux
 * obstacles, et ce que la sauvegarde et le rendu recalculent.
 */
export function seededFeatures(
  seed: number,
  place: Place,
  decor: readonly DecorItem[],
): { corals: CoralColony[]; anemones: Anemone[] } {
  const env = environmentById(placeEnvironment(place));
  const dims = placeDimensions(place);
  // Anémones d'abord : les coraux évitent leur emprise (ADR 0041).
  const anemones = anemoneLayout(seed, dims, env.anemones, decor);
  const corals = coralLayout(seed, dims, env.corals, decor, anemoneFootprints(anemones));
  return { corals, anemones };
}

/** Nombre de poissons attachés à une anémone (`SpeciesDefinition.anemone`) parmi `entities`. */
export function bondedCount(entities: readonly Entity[]): number {
  let n = 0;
  for (const e of entities) {
    if (SPECIES[e.species].anemone !== undefined) {
      n += 1;
    }
  }
  return n;
}

/**
 * Anémone du poisson attaché de rang `rank` (rang parmi les poissons attachés, dans l'ordre
 * des entités) : `perAnemone` poissons par anémone, puis on recommence à la première ;
 * `null` sans anémone ou pour une espèce sans attache.
 *
 * Le rang est stable pour les poissons qui restent : le panneau retire toujours le poisson
 * le plus récent de l'espèce (`setPopulationInPlace`), en fin de tableau, et ajoute en fin
 * de tableau ; les autres espèces n'entrent pas dans le compte (ADR 0041, cycle 54).
 */
export function homeForRank(
  homes: readonly AnemoneHome[],
  bond: AnemoneBondParams | undefined,
  rank: number,
): AnemoneHome | null {
  if (bond === undefined || homes.length === 0) {
    return null;
  }
  return homes[Math.floor(rank / bond.perAnemone) % homes.length];
}

/**
 * Éléments tirés de la graine, mis en cache par tableau de décor (le décor d'un monde n'est
 * jamais modifié en place : un changement de décor donne un nouveau tableau).
 */
const FEATURES_CACHE = new WeakMap<
  readonly DecorItem[],
  { seed: number; key: string; features: WorldFeatures }
>();
const NO_FEATURES: WorldFeatures = Object.freeze({
  corals: Object.freeze([]),
  anemones: Object.freeze([]),
  homes: Object.freeze([]),
});
/** Nombre de calculs de `seededFeatures` faits pour `worldFeatures` (tests : cache). */
let featureComputations = 0;

/** Nombre de dispositions calculées par `worldFeatures` depuis le chargement (tests). */
export function worldFeatureComputations(): number {
  return featureComputations;
}

/**
 * Fige et met en cache les éléments tirés de la graine pour le tableau de décor `decor`
 * (`worldFeatures`) ; appelé par `createWorld`, qui vient de les calculer.
 */
export function cacheFeatures(
  seed: number,
  key: string,
  decor: readonly DecorItem[],
  corals: readonly CoralColony[],
  anemones: readonly Anemone[],
): WorldFeatures {
  const features: WorldFeatures = Object.freeze({
    corals: Object.freeze([...corals]),
    anemones: Object.freeze([...anemones]),
    homes: Object.freeze(anemoneHomes(anemones)),
  });
  FEATURES_CACHE.set(decor, { seed, key, features });
  return features;
}

/**
 * Coraux, anémones et points d'attache de `world` (`seededFeatures`), figés et mis en cache
 * par tableau de décor : la disposition (modèles voxels compris) n'est recalculée que si le
 * décor, la graine ou l'environnement change. `createWorld` remplit le cache.
 */
export function worldFeatures(world: World): WorldFeatures {
  const env = environmentById(world.environment);
  if (env.corals === null && env.anemones === null) {
    return NO_FEATURES;
  }
  const key = placeKey(world);
  const hit = FEATURES_CACHE.get(world.decor);
  if (hit && hit.seed === world.seed && hit.key === key) {
    return hit.features;
  }
  featureComputations += 1;
  const { corals, anemones } = seededFeatures(world.seed, world, world.decor);
  return cacheFeatures(world.seed, key, world.decor, corals, anemones);
}

/** Points d'attache des anémones de `world` (`anemoneHomes`), mis en cache (`worldFeatures`). */
export function worldAnemoneHomes(world: World): readonly AnemoneHome[] {
  return worldFeatures(world).homes;
}

/**
 * Nombre d'obstacles de `world` tirés de la graine (coraux et anémones), sans recalcul quand
 * le décor n'a pas changé (`worldFeatures`).
 */
export function seededObstacleCount(world: World): number {
  const { corals, anemones } = worldFeatures(world);
  return corals.length + anemones.length;
}
