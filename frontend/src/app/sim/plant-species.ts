import type { PlantForm } from './plant';
import {
  PLANT_SPECIES_DATA,
  type PlantSourcedField,
  type PlantSpeciesData,
} from './plant-species-data';

/**
 * Catalogue des espèces de plantes (issue #940, lot 1a de #912, ADR 0195) : lecture des
 * données de `sim/plant-species-data.ts`. Une plante du décor sans espèce écrite (sauvegarde
 * antérieure à #940, décor par défaut) a l'espèce par défaut de sa forme
 * (`DEFAULT_SPECIES_BY_FORM`), du même type d'absorption que sa forme avant #940 : la
 * simulation ne change pas.
 */

/** Identifiant d'une espèce de plante, stable (sérialisé dans le décor). */
export type PlantSpeciesId = (typeof PLANT_SPECIES_DATA)[number]['id'];

/** Espèce de plante du catalogue. */
export type PlantSpecies = PlantSpeciesData & { readonly id: PlantSpeciesId };

/** Espèces du catalogue, dans l'ordre d'affichage. */
export const PLANT_SPECIES: readonly PlantSpecies[] = PLANT_SPECIES_DATA;

/** Identifiants du catalogue, dans l'ordre d'affichage. */
export const PLANT_SPECIES_IDS: readonly PlantSpeciesId[] = PLANT_SPECIES.map((s) => s.id);

const BY_ID = new Map<string, PlantSpecies>(PLANT_SPECIES.map((s) => [s.id, s]));

/** Mention d'une donnée sans source consultable (`docs/ESPECES.md`, règle 2). */
export const GAME_APPROXIMATION = 'approximation de jeu';

/**
 * Espèce par défaut de chaque forme : celle qu'on donne à une plante sans espèce écrite.
 * Même type d'absorption que la forme avant #940 (tige rapide, touffe lente, radeau flottant).
 */
export const DEFAULT_SPECIES_BY_FORM: Readonly<Record<PlantForm, PlantSpeciesId>> = {
  tall: 'egeria-densa',
  tuft: 'cryptocoryne-wendtii',
  floating: 'salvinia',
};

/** Vrai si `value` est un identifiant d'espèce de plante du catalogue. */
export function isPlantSpeciesId(value: unknown): value is PlantSpeciesId {
  return typeof value === 'string' && BY_ID.has(value);
}

/**
 * Espèce d'identifiant `id`.
 * @throws RangeError si l'identifiant est inconnu.
 */
export function plantSpecies(id: PlantSpeciesId): PlantSpecies {
  const species = BY_ID.get(id);
  if (species === undefined) {
    throw new RangeError(`espèce de plante inconnue : ${String(id)}`);
  }
  return species;
}

/**
 * Espèce d'une plante du décor : son espèce écrite, sinon celle par défaut de sa forme
 * (migration des décors antérieurs à #940).
 */
export function plantSpeciesOf(plant: {
  readonly form: PlantForm;
  readonly species?: PlantSpeciesId;
}): PlantSpecies {
  return plantSpecies(plant.species ?? DEFAULT_SPECIES_BY_FORM[plant.form]);
}

/** Source de la donnée `field` de `species`, ou `GAME_APPROXIMATION` si elle n'en a pas. */
export function plantFieldSource(species: PlantSpecies, field: PlantSourcedField): string {
  return species.sources[field] ?? GAME_APPROXIMATION;
}
