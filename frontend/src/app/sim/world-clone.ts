import { copyBurrowHolds } from './burrow-holds';
import type { MutableWorld, World } from './world-types';

/**
 * Copie profonde d'un monde, modifiable (aucune donnée partagée avec `world`) ; les guets au
 * terrier en cours, tenus à côté de l'état, suivent la copie (`sim/burrow-holds.ts`).
 */
export function cloneWorld(world: World): MutableWorld {
  const copy = structuredClone(world) as MutableWorld;
  copyBurrowHolds(world.entities, copy.entities);
  return copy;
}
