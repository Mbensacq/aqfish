import { dropsyAllInPlace } from './dropsy';
import { fungusAllInPlace } from './fungus';
import { infectAllInPlace } from './disease';
import { rotAllFinsInPlace } from './fin-rot';
import { starveInPlace } from './wellbeing';
import { velvetAllInPlace } from './velvet';
import { cloneWorld } from './world-clone';
import type { Entity, Mutable, MutableWorld, World } from './world-types';

/** Maux imposés à tout le bac (captures, paramètres d'URL), sortis de `sim/world.ts` (#1247). */

/**
 * Animaux affamés de longue date (`starveInPlace`, paramètre de capture `affames=1`, issue
 * #208) : renvoie un nouvel état, `world` n'est jamais modifié.
 */
export function starveWorld(world: World): World {
  const next = cloneWorld(world);
  starveWorldInPlace(next);
  return next;
}

/** Comme `starveWorld`, **en modifiant** `world` (monde en construction, avant le rendu). */
export function starveWorldInPlace(world: MutableWorld): void {
  starveInPlace(world.entities as Mutable<Entity>[]);
}

/**
 * Points blancs au stade aggravé pour tous les poissons qui peuvent les attraper
 * (`infectAllInPlace`, paramètre d'URL `points-blancs=1`, issue #366), **en modifiant**
 * `world` (monde en construction, avant le rendu).
 */
export function infectWorldInPlace(world: MutableWorld): void {
  infectAllInPlace(world.entities as Mutable<Entity>[], world.environment);
}

/**
 * Pourriture des nageoires au stade maximal pour tous les poissons qui peuvent l'attraper
 * (`rotAllFinsInPlace`, paramètre d'URL `pourriture=1`, issue #485), **en modifiant**
 * `world` (monde en construction, avant le rendu).
 */
export function rotWorldFinsInPlace(world: MutableWorld): void {
  rotAllFinsInPlace(world.entities as Mutable<Entity>[], world.environment);
}

/**
 * Velours au maximum pour tous les poissons qui peuvent l'attraper (`velvetAllInPlace`,
 * paramètre d'URL `velours=1`, issue #532), **en modifiant** `world` (monde en construction).
 */
export function velvetWorldInPlace(world: MutableWorld): void {
  velvetAllInPlace(world.entities as Mutable<Entity>[], world.environment);
}

/**
 * Champignons au maximum pour tous les poissons qui peuvent les attraper (`fungusAllInPlace`,
 * paramètre d'URL `champignons=1`, issue #548), **en modifiant** `world` (monde en
 * construction).
 */
export function fungusWorldInPlace(world: MutableWorld): void {
  fungusAllInPlace(world.entities as Mutable<Entity>[], world.environment);
}

/**
 * Hydropisie pour tous les poissons qui peuvent l'attraper (`dropsyAllInPlace`, paramètre
 * d'URL `hydropisie=1`, issue #565), **en modifiant** `world` (monde en construction) :
 * `progress` donne le stade (par défaut le maximum, écailles hérissées).
 */
export function dropsyWorldInPlace(world: MutableWorld, progress?: number): void {
  dropsyAllInPlace(world.entities as Mutable<Entity>[], world.environment, progress);
}
