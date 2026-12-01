import { fleeGlassTapInPlace } from './glass-tap';
import { steerNoveltyInPlace } from './novelty';
import { SPECIES } from './species';
import { guardNestInPlace } from './world-bubble-nest';
import type { SwimBounds } from './swimmer';
import { applyCurrentInPlace, isRiverSpecies, type CurrentVelocity } from './water-current';
import type { Entity, Mutable, World } from './world-types';

/** Courant du pas de nage : vitesse de l'eau, et vrai si elle n'est pas nulle. */
export interface SwimFlow {
  readonly flow: CurrentVelocity;
  readonly flowing: boolean;
}

/**
 * Suites du pas de nage d'un nageur (`swimOneInPlace`, `sim/world.ts`), dans cet ordre : fuite
 * du dernier tapotement sur la vitre (issue #905, sans effet hors fuite) ou, sinon, curiosité
 * pour un décor nouvellement posé (issue #908, sans effet sans pose récente) ou, sinon, garde
 * du nid de bulles par son bâtisseur (issue #907, sans effet sans nid), puis courant (issue
 * #460, sans effet eau immobile). `time` : temps du monde au début du pas.
 */
export function afterSwimInPlace(
  fish: Mutable<Entity>,
  world: Pick<World, 'glassTap' | 'novelty' | 'time' | 'bubbleNest'>,
  current: SwimFlow,
  bounds: SwimBounds,
  dt: number,
): void {
  if (
    !fleeGlassTapInPlace(fish, world.glassTap, world.time, dt) &&
    !steerNoveltyInPlace(fish, world.novelty, world.time, dt)
  ) {
    guardNestInPlace(fish, world.bubbleNest, dt);
  }
  if (current.flowing) {
    const river = isRiverSpecies(fish.species);
    const margin = SPECIES[fish.species].wallMargin;
    applyCurrentInPlace(fish, current.flow.x, current.flow.z, dt, river, bounds, margin);
  }
}
