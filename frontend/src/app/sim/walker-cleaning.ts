import { assertSeed, deriveSeed } from '../core/random/prng';
import { SPECIES, type CleaningParams } from './species';
import type { Fish } from './swimmer';

/**
 * Approche des poissons de passage par un marcheur du fond (crevette nettoyeuse, issue #656),
 * sortie de `sim/axolotl.ts` : créneaux d'approche, instantané des habitants, poisson approché.
 */

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const UINT32_RANGE = 4294967296;
/** Sel du tirage des créneaux d'approche des poissons (#656). */
const CLEANING_SALT = 0x3c6ef372;

/**
 * Vrai si le créneau `slot` de l'individu `id` est un créneau d'approche des poissons
 * (#656) : fonction pure de la graine, de l'identifiant et du créneau, vraie pour une part
 * `cleaning.share` des créneaux. Ne vaut que pour les créneaux de marche (`stepWalker`).
 */
export function walkerCleansAt(
  cleaning: CleaningParams,
  seed: number,
  id: number,
  slot: number,
): boolean {
  const individual = deriveSeed((assertSeed(seed) ^ CLEANING_SALT) >>> 0, id);
  return deriveSeed(individual, slot >>> 0) / UINT32_RANGE < cleaning.share;
}

/**
 * Habitant tel que le lit l'approche des poissons (#656) : identifiant, espèce et position.
 * Un `Fish` convient ; `World` passe un instantané des positions du début du pas
 * (`neighborsInto`, #669).
 */
export type WalkerNeighbor = Pick<Fish, 'id' | 'species' | 'x' | 'y' | 'z'>;

/**
 * Vrai si l'un de `fishes` marche sur le fond et approche les poissons de passage
 * (`BottomWalkerParams.cleaning`) : sinon, aucun instantané n'est utile.
 */
export function hasCleaningWalker(fishes: readonly Pick<Fish, 'species'>[]): boolean {
  for (const fish of fishes) {
    if (SPECIES[fish.species].walker?.cleaning !== undefined) {
      return true;
    }
  }
  return false;
}

/**
 * Instantané de `fishes` (identifiant, espèce, position), écrit dans `out` et renvoyé (#669) :
 * `out` prend la longueur de `fishes` ; ses objets sont réutilisés d'un appel à l'autre, un
 * nouvel objet n'est créé que si la population croît. Pris avant la boucle de pas, il donne à
 * l'approche des poissons les positions du **début** du pas, comme le banc et la nourriture,
 * quel que soit l'ordre de mise à jour.
 */
export function neighborsInto(
  fishes: readonly WalkerNeighbor[],
  out: Mutable<WalkerNeighbor>[],
): Mutable<WalkerNeighbor>[] {
  const n = fishes.length;
  for (let i = 0; i < n; i++) {
    const fish = fishes[i];
    let slot = out[i];
    if (slot === undefined) {
      slot = { id: fish.id, species: fish.species, x: 0, y: 0, z: 0 };
      out[i] = slot;
    }
    slot.id = fish.id;
    slot.species = fish.species;
    slot.x = fish.x;
    slot.y = fish.y;
    slot.z = fish.z;
  }
  out.length = n;
  return out;
}

/**
 * Poisson que l'individu `fish` approche (#656) : parmi `others`, le plus proche à
 * l'horizontale, à au plus `cleaning.radius`, au-dessus de lui d'au plus `cleaning.maxHeight`
 * (jamais en dessous), en ne comptant que les nageurs (ni lui-même, ni un autre marcheur du
 * fond, ni une espèce amphibie). À égalité, le premier du tableau. `null` si aucun.
 */
export function cleaningTarget<T extends WalkerNeighbor>(
  fish: WalkerNeighbor,
  others: readonly T[],
  cleaning: CleaningParams,
): T | null {
  let best: T | null = null;
  let bestDistance = cleaning.radius * cleaning.radius;
  for (const other of others) {
    if (other.id === fish.id) {
      continue;
    }
    const def = SPECIES[other.species];
    if (def.walker !== undefined || def.amphibian !== undefined) {
      continue;
    }
    const height = other.y - fish.y;
    if (!(height >= 0 && height <= cleaning.maxHeight)) {
      continue;
    }
    const dx = other.x - fish.x;
    const dz = other.z - fish.z;
    const distance = dx * dx + dz * dz;
    if (distance <= bestDistance && (best === null || distance < bestDistance)) {
      best = other;
      bestDistance = distance;
    }
  }
  return best;
}
