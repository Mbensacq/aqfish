import type { RockSpot } from './rock-graze';

/**
 * Arrêts à la roche en cours (issue #1394) : pour chaque poisson qui s'y tient au dernier pas, son
 * point d'arrêt, lu par la bouchée du même pas et par le rendu. Donnée dérivée, à côté du monde et
 * non dedans (sauvegardes inchangées), comme les guets au terrier (`sim/burrow-holds.ts`).
 */
const HOLDS = new WeakMap<object, RockSpot>();

/** Note l'arrêt de `fish` au pas courant, ou aucun (`null`). Les points sont immuables. */
export function noteRockHold(fish: object, spot: RockSpot | null): void {
  if (spot === null) {
    HOLDS.delete(fish);
  } else {
    HOLDS.set(fish, spot);
  }
}

/** Point où `fish` picore au dernier pas de son monde, ou `null`. */
export function rockSpotOf(fish: object): RockSpot | null {
  return HOLDS.get(fish) ?? null;
}

/** Reporte les arrêts de `from` sur leurs copies `to`, de même rang (copie d'un monde). */
export function copyRockHolds(from: readonly object[], to: readonly object[]): void {
  for (let i = 0; i < from.length; i++) {
    noteRockHold(to[i], rockSpotOf(from[i]));
  }
}
