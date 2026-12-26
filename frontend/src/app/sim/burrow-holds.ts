import type { BurrowHold } from './burrow-watch';
import type { Vec3 } from './flocking';

/**
 * Guets au terrier en cours (issue #1389), exposés au rendu : pour chaque poisson qui se tient à
 * son terrier au dernier pas, l'entrée déjà trouvée par la simulation (`sim/behaviors.ts`).
 *
 * Donnée dérivée, à côté du monde et non dedans : le guet se recalcule à chaque pas depuis la
 * graine, le temps et la position, donc ni l'état ni les sauvegardes ne le portent. Un monde
 * relu d'une sauvegarde retrouve ses guets à son premier pas. Clé faible sur le poisson :
 * plusieurs mondes ne se mélangent pas, et un animal retiré est oublié avec lui.
 */
const ENTRIES = new WeakMap<object, Vec3>();

/**
 * Note le guet de `fish` au pas courant : à l'entrée de `hold` (copiée), ou aucun (`null`).
 * Alloue au plus une entrée par épisode de guet.
 */
export function noteBurrowHold(fish: object, hold: BurrowHold | null): void {
  if (hold === null) {
    ENTRIES.delete(fish);
    return;
  }
  const entry = ENTRIES.get(fish);
  if (entry === undefined) {
    ENTRIES.set(fish, { x: hold.x, y: hold.y, z: hold.z });
    return;
  }
  entry.x = hold.x;
  entry.y = hold.y;
  entry.z = hold.z;
}

/**
 * Entrée du terrier (au ras des bornes de nage) où `fish` se tient au dernier pas de son monde,
 * ou `null` s'il ne guette pas. À lire tout de suite : l'objet est réécrit au pas suivant.
 */
export function burrowEntryOf(fish: object): Readonly<Vec3> | null {
  return ENTRIES.get(fish) ?? null;
}

/** Reporte les guets de `from` sur leurs copies `to`, de même rang (copie d'un monde). */
export function copyBurrowHolds(from: readonly object[], to: readonly object[]): void {
  for (let i = 0; i < from.length; i++) {
    const entry = ENTRIES.get(from[i]);
    if (entry !== undefined) {
      ENTRIES.set(to[i], { x: entry.x, y: entry.y, z: entry.z });
    }
  }
}
