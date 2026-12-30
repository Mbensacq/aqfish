import { copyBurrowHolds } from './burrow-holds';
import { copyRockHolds } from './rock-graze-holds';
import type { MutableWorld, World } from './world-types';

/**
 * Copie profonde d'un monde, modifiable (aucune donnée partagée avec `world`) ; les guets au
 * terrier et les arrêts à la roche en cours, tenus à côté de l'état, suivent la copie
 * (`sim/burrow-holds.ts`, `sim/rock-graze-holds.ts`).
 */
export function cloneWorld(world: World): MutableWorld {
  const copy = structuredClone(world) as MutableWorld;
  copyBurrowHolds(world.entities, copy.entities);
  copyRockHolds(world.entities, copy.entities);
  return copy;
}
