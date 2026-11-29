import { createFeeder, feederHours, hasFeeder, refillFeederInPlace } from './auto-feeder';
import type { MutableWorld } from './world-types';

/** Distributeur automatique du bac (issue #583), sorti de `sim/world.ts` (issue #892). */

/**
 * Pose, règle ou retire le distributeur automatique du bac (issue #583), **en modifiant**
 * `world` : `null` le retire ; des heures (1 à 4, normalisées par `feederHours`) le posent,
 * plein, ou changent les heures d'un distributeur déjà posé sans toucher à sa réserve.
 * Renvoie faux, sans rien changer, pour des heures invalides ou un bac sans distributeur
 * possible (`hasFeeder`).
 */
export function setWorldFeederInPlace(
  world: MutableWorld,
  hours: readonly number[] | null,
): boolean {
  if (hours === null) {
    delete world.feeder;
    return true;
  }
  const normalized = feederHours(hours);
  if (normalized === null || !hasFeeder(world.environment)) {
    return false;
  }
  world.feeder =
    world.feeder === undefined
      ? createFeeder(normalized)
      : { hours: normalized, stock: world.feeder.stock };
  return true;
}

/**
 * Remplit le distributeur du bac (issue #583), **en modifiant** `world` ; faux sans
 * distributeur.
 */
export function refillWorldFeederInPlace(world: MutableWorld): boolean {
  if (world.feeder === undefined) {
    return false;
  }
  refillFeederInPlace(world.feeder);
  return true;
}
