import { gulpsAir } from './air-gulp';
import { fleeGlassTapInPlace } from './glass-tap';
import { steerNoveltyInPlace } from './novelty';
import { SPECIES } from './species';
import {
  forgetSurfaceRipplesInPlace,
  noteSurfaceTouchInPlace,
  touchedSurfaceOnGulp,
} from './surface-ripples';
import { guardNestInPlace } from './world-bubble-nest';
import type { SwimBounds } from './swimmer';
import { applyCurrentInPlace, isRiverSpecies, type CurrentVelocity } from './water-current';
import type { Entity, Mutable, MutableWorld } from './world-types';

/** Courant du pas de nage : vitesse de l'eau, et vrai si elle n'est pas nulle. */
export interface SwimFlow {
  readonly flow: CurrentVelocity;
  readonly flowing: boolean;
}

/**
 * Suites du pas de nage d'un nageur (`swimOneInPlace`, `sim/world.ts`), dans cet ordre : rond à
 * la surface si sa montée pour respirer vient de la toucher (issue #1326), fuite
 * du dernier tapotement sur la vitre (issue #905, sans effet hors fuite) ou, sinon, curiosité
 * pour un décor nouvellement posé (issue #908, sans effet sans pose récente) ou, sinon, garde
 * du nid de bulles par son bâtisseur (issue #907, sans effet sans nid), puis courant (issue
 * #460, sans effet eau immobile). `time` : temps du monde au début du pas.
 */
export function afterSwimInPlace(
  fish: Mutable<Entity>,
  world: Pick<MutableWorld, 'glassTap' | 'novelty' | 'time' | 'bubbleNest' | 'surfaceRipples'>,
  current: SwimFlow,
  bounds: SwimBounds,
  dt: number,
): void {
  noteGulpTouchInPlace(fish, world, bounds);
  if (
    !fleeGlassTapInPlace(fish, world.glassTap, world.time, dt) &&
    !steerNoveltyInPlace(fish, world.novelty, world.time, dt)
  ) {
    guardNestInPlace(fish, world.bubbleNest, dt);
  }
  if (current.flowing) {
    applyCurrentInPlace(fish, current.flow, dt, isRiverSpecies(fish.species), bounds);
  }
}

/**
 * Ronds à la surface (issue #1326) : retrait des ronds effacés (ici plutôt qu'au pas de vie,
 * sauté en mode décor), puis un rond quand un poisson qui avale de l'air (`gulpsAir`) touche la
 * surface au sommet de sa montée (`touchedSurfaceOnGulp`), au-dessus de lui.
 */
function noteGulpTouchInPlace(
  fish: Mutable<Entity>,
  world: Pick<MutableWorld, 'time' | 'surfaceRipples'>,
  bounds: SwimBounds,
): void {
  forgetSurfaceRipplesInPlace(world);
  const def = SPECIES[fish.species];
  if (
    def.depth !== undefined &&
    gulpsAir(def) &&
    touchedSurfaceOnGulp(fish, def.depth.ascentDuration, bounds.hard.maxY)
  ) {
    noteSurfaceTouchInPlace(world, fish.x, fish.z);
  }
}
