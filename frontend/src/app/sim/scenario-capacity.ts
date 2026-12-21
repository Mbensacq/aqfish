import type { DecorItem } from './decor';
import { isSpeciesId, MAX_TOTAL_FISH } from './population';
import type { SpeciesId } from './species';
import { capacityStatus, populationOf } from './tank-capacity';
import { waterVolumeBreakdown, type WaterVolumeSource } from './tank-water-volume';
import type { World } from './world-types';

/**
 * Capacité du bac vue par les scénarios guidés (#1306, ADR 0214) : condition
 * `capacity-respected-with-animals`, vraie quand l'occupation du bac (`capacityStatus`, la même
 * que la ligne « % de la capacité » de la section Population) est à 100 % au plus **et** que le bac
 * compte au moins `count` animaux de `species`. Retirer des poissons fait baisser l'occupation
 * mais ne remplit donc pas la condition : la réponse attendue est d'agrandir le bac.
 *
 * Règles inchangées : la capacité compte chaque animal à sa taille adulte (`sim/tank-capacity.ts`,
 * OATA pour le poisson rouge) sur le volume d'eau réel, décor déduit (`sim/tank-water-volume.ts`).
 * L'occupation est lue même en mode décor, où l'ajout n'est pas bridé : la condition parle du bac,
 * pas du mode de jeu.
 *
 * **Cache documenté** (`docs/CONVENTIONS.md` § 1) : le volume réel construit les voxels du décor
 * et ne doit pas tourner à chaque image (`sim/tank-capacity-limits.ts`). Les relevés d'un scénario,
 * eux, sont pris à chaque pas affiché. Le volume est donc gardé par tableau de décor
 * (`WeakMap`) avec l'environnement, les dimensions et le nombre d'obstacles : le décor n'est
 * jamais modifié en place (`setDecorInPlace` et `setTankDimensionsInPlace` remplacent le tableau),
 * donc un même tableau, mêmes dimensions, donne le même volume. Seul le compte des animaux est
 * refait à chaque relevé. Aucun effet sur la simulation ni sur la sauvegarde.
 *
 * Fonctions pures et déterministes (le cache ne change aucun résultat) : aucun tirage, aucune
 * horloge.
 */

/** Condition `capacity-respected-with-animals`. */
export interface CapacityRespectedCondition {
  readonly kind: 'capacity-respected-with-animals';
  /** Espèce à garder dans le bac. */
  readonly species: SpeciesId;
  /** Animaux de `species` au moins, entier dans `CAPACITY_COUNT_BOUNDS`. */
  readonly count: number;
}

/** Relevé lu par `capacity-respected-with-animals` (champs de `ScenarioFacts`). */
export interface CapacityFacts {
  /**
   * Occupation du bac (besoin sur volume réel) : 1 = 100 % ; infinie pour un besoin dans un bac
   * sans eau. Une valeur `NaN` (état corrompu) ne remplit jamais la condition.
   */
  readonly capacityOccupation: number;
  /** Animaux de chaque espèce présente dans le bac (absente : aucun). */
  readonly speciesCounts: Readonly<Partial<Record<SpeciesId, number>>>;
}

/** Bornes de `count` : à 0, un bac vide de l'espèce la remplirait. */
export const CAPACITY_COUNT_BOUNDS = [1, MAX_TOTAL_FISH] as const;

/** Volume gardé pour un tableau de décor, et la clé (lieu, dimensions) qui l'a donné. */
interface VolumeMemo {
  readonly key: string;
  readonly liters: number;
  readonly grossLiters: number;
}

const VOLUMES = new WeakMap<readonly DecorItem[], VolumeMemo>();

/** Clé du volume de `source`, hors décor (porté par la `WeakMap`). */
function volumeKey(source: WaterVolumeSource): string {
  const dims = source.dimensions;
  const size = dims === undefined ? 'defaut' : `${dims.width}x${dims.height}x${dims.depth}`;
  return `${source.environment}|${size}|${source.obstacles.length}`;
}

/** Volumes réel et brut de `source`, recalculés seulement si le décor ou le bac a changé. */
function cachedVolume(source: WaterVolumeSource): VolumeMemo {
  const key = volumeKey(source);
  const memo = VOLUMES.get(source.decor);
  if (memo !== undefined && memo.key === key) {
    return memo;
  }
  const volume = waterVolumeBreakdown(source);
  const fresh = { key, liters: volume.liters, grossLiters: volume.grossLiters };
  VOLUMES.set(source.decor, fresh);
  return fresh;
}

/** Relevé de `capacity-respected-with-animals` pour `world`. */
export function capacityFacts(world: WaterVolumeSource & Pick<World, 'entities'>): CapacityFacts {
  const volume = cachedVolume(world);
  const population = populationOf(world);
  const status = capacityStatus({
    liters: volume.liters,
    milieuLiters: volume.grossLiters,
    population,
  });
  const speciesCounts: Partial<Record<SpeciesId, number>> = {};
  for (const entry of population) {
    speciesCounts[entry.species] = entry.count;
  }
  return { capacityOccupation: status.occupation, speciesCounts };
}

/**
 * Vrai si l'occupation est à 100 % au plus et que le bac compte au moins `count` animaux de
 * `species` ; un relevé non fini ne la rend jamais vraie.
 */
export function capacityRespectedWithAnimals(
  condition: Omit<CapacityRespectedCondition, 'kind'>,
  facts: CapacityFacts,
): boolean {
  const count = facts.speciesCounts[condition.species] ?? 0;
  return (
    Number.isFinite(facts.capacityOccupation) &&
    facts.capacityOccupation <= 1 &&
    Number.isFinite(count) &&
    count >= condition.count
  );
}

/** Raison pour laquelle l'espèce de la condition est inconnue, `null` si elle est au catalogue. */
export function capacitySpeciesUnreachable(species: string): string | null {
  return isSpeciesId(species)
    ? null
    : `espèce du catalogue attendue (reçu : ${String(species).slice(0, 40)})`;
}
