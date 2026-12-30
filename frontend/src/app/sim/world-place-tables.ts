import type { WalkerGround } from './axolotl';
import { diffuserOf } from './diffuser';
import { feedingBand, type FeedingBand } from './feeding';
import {
  DEFAULT_ENVIRONMENT_ID,
  environmentById,
  environmentWater,
  PLACE_CACHE_LIMIT,
  placeEnvironment,
  placeKey,
  placeShape,
  type Place,
} from './environment';
import { SPECIES, type SpeciesId } from './species';
import { swimBounds, type SwimBounds } from './swimmer';

/*
 * Tables par lieu (`placeKey`) lues à chaque pas sans allocation : sol des marcheurs, tranches
 * d'eau de l'alimentation et bornes de nage par espèce. Sorties de `world.ts` (#1292) ;
 * `boundsFor` est réexporté par `world.ts`.
 */

/** Sol et eau de chaque lieu (`placeKey`), pour les espèces qui marchent sur le fond. */
const GROUND_CACHE = new Map<string, WalkerGround>();

export function groundFor(place: Place, key: string = placeKey(place)): WalkerGround {
  let ground = GROUND_CACHE.get(key);
  if (!ground) {
    ground = {
      water: environmentWater(place),
      terrain: environmentById(placeEnvironment(place)).terrain,
      diffuser: diffuserOf(place),
    };
    trimCache(GROUND_CACHE);
    GROUND_CACHE.set(key, ground);
  }
  return ground;
}

/** Vide une table par lieu devenue trop grande (`PLACE_CACHE_LIMIT`). */
function trimCache(cache: Map<string, unknown>): void {
  if (cache.size >= PLACE_CACHE_LIMIT) {
    cache.clear();
  }
}

/**
 * Valeur par espèce et par lieu (`placeKey`), calculée une fois : deux tables imbriquées, pour
 * qu'une lecture n'alloue rien (pas de clé composée). `compute` est une fonction de module
 * (pas de fermeture créée à chaque lecture) ; une seule lecture des tables par appel (#97).
 */
function cached<T>(
  cache: Map<string, Map<SpeciesId, T>>,
  species: SpeciesId,
  place: Place,
  key: string,
  compute: (species: SpeciesId, place: Place) => T,
): T {
  let perSpecies = cache.get(key);
  if (!perSpecies) {
    perSpecies = new Map();
    trimCache(cache);
    cache.set(key, perSpecies);
  }
  let value = perSpecies.get(species);
  if (value === undefined) {
    value = compute(species, place);
    perSpecies.set(species, value);
  }
  return value;
}

/** Tranches d'eau de l'alimentation par espèce et par lieu. */
const BAND_CACHE = new Map<string, Map<SpeciesId, FeedingBand>>();

function computeBand(species: SpeciesId, place: Place): FeedingBand {
  return feedingBand(SPECIES[species].feeding, environmentWater(place));
}

export function bandFor(species: SpeciesId, place: Place, key: string): FeedingBand {
  return cached(BAND_CACHE, species, place, key, computeBand);
}

/** Bornes de nage par espèce et par lieu (aucune allocation une fois calculées). */
const BOUNDS_CACHE = new Map<string, Map<SpeciesId, SwimBounds>>();

/**
 * Bornes de nage d'une espèce dans un environnement (le bac tropical par défaut) ou dans un
 * lieu aux dimensions réglées (un monde), partagées : ne pas modifier.
 */
export function boundsFor(
  species: SpeciesId,
  environment: Place = DEFAULT_ENVIRONMENT_ID,
): SwimBounds {
  return boundsAt(species, environment, placeKey(environment));
}

function computeBounds(species: SpeciesId, place: Place): SwimBounds {
  return swimBounds(SPECIES[species], environmentWater(place), placeShape(place));
}

export function boundsAt(species: SpeciesId, place: Place, key: string): SwimBounds {
  return cached(BOUNDS_CACHE, species, place, key, computeBounds);
}
