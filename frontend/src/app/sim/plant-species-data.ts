import type { EnvironmentId } from './environment';
import type { PlantForm } from './plant';
import type { SpeciesId } from './species';

/**
 * Données du catalogue des espèces de plantes (issue #940, lot 1a de #912, ADR 0195) : des
 * espèces réelles, robustes et courantes, en données seules. Les fonctions qui les lisent
 * sont dans `sim/plant-species.ts`.
 */

/** Type de plante, pour l'absorption d'azote (`docs/ECOSYSTEME.md` § 3.3). */
export type PlantKind = 'flottante' | 'rapide' | 'lente';

/** Besoin en lumière d'une espèce. */
export type PlantLight = 'faible' | 'moyen' | 'fort';

/**
 * Mode de fixation : `sol` (racines dans le sable), `epiphyte` (rhizome fixé sur un bois ou
 * une roche, pourrit s'il est enterré) ou `surface` (plante flottante, sans support).
 */
export type PlantAnchor = 'sol' | 'epiphyte' | 'surface';

/** Données d'une espèce qui portent une source ou la mention « approximation de jeu ». */
export const PLANT_SOURCED_FIELDS = ['kind', 'light', 'anchor', 'eatenBy'] as const;
export type PlantSourcedField = (typeof PLANT_SOURCED_FIELDS)[number];

/** Références des sources, numérotées comme dans `docs/ESPECES.md` § « Plantes ». */
export const PLANT_REFERENCES = {
  tropicaAnubias: 'Tropica, fiche Anubias barteri nana [P1]',
  flowgrowAnubias: 'Flowgrow, Anubias barteri var. nana [P2]',
  tropicaCrypt: 'Tropica, fiche Cryptocoryne wendtii « Tropica » [P3]',
  reddy: 'Reddy et De Busk 1985, cité par The Krib [P4]',
} as const;

/** Espèce de plante du catalogue. */
export interface PlantSpeciesData {
  readonly id: string;
  /** Nom courant, en français. */
  readonly name: string;
  readonly scientificName: string;
  /** Forme provisoire du modèle voxel (`sim/plant.ts`), en attendant le lot 4 (#915). */
  readonly form: PlantForm;
  readonly kind: PlantKind;
  readonly light: PlantLight;
  readonly anchor: PlantAnchor;
  /** Environnements du jeu où l'espèce peut vivre. */
  readonly habitats: readonly EnvironmentId[];
  /** Espèces animales du jeu qui la mangent (données seules ; le broutage vient en partie B). */
  readonly eatenBy: readonly SpeciesId[];
  /** Source de chaque donnée sourcée ; une donnée absente est une approximation de jeu. */
  readonly sources: Readonly<Partial<Record<PlantSourcedField, string>>>;
}

const R = PLANT_REFERENCES;

/** Catalogue, dans l'ordre d'affichage. */
export const PLANT_SPECIES_DATA = [
  {
    id: 'anubias-nana',
    name: 'Anubias nain',
    scientificName: 'Anubias barteri var. nana',
    form: 'tuft',
    kind: 'lente',
    light: 'faible',
    anchor: 'epiphyte',
    habitats: ['tropical', 'paludarium'],
    eatenBy: [],
    sources: {
      kind: `${R.tropicaAnubias} ; ${R.flowgrowAnubias}`,
      light: `${R.tropicaAnubias} (Flowgrow [P2] : « faible à fort »)`,
      anchor: `${R.tropicaAnubias} ; ${R.flowgrowAnubias}`,
      eatenBy: `${R.tropicaAnubias} (« pas mangée par les poissons herbivores »)`,
    },
  },
  {
    id: 'fougere-java',
    name: 'Fougère de Java',
    scientificName: 'Microsorum pteropus',
    form: 'tuft',
    kind: 'lente',
    light: 'faible',
    anchor: 'epiphyte',
    habitats: ['tropical', 'paludarium'],
    eatenBy: [],
    sources: {},
  },
  {
    id: 'mousse-java',
    name: 'Mousse de Java',
    scientificName: 'Taxiphyllum barbieri',
    form: 'tuft',
    kind: 'lente',
    light: 'faible',
    anchor: 'epiphyte',
    habitats: ['tropical', 'paludarium'],
    eatenBy: [],
    sources: {},
  },
  {
    id: 'cryptocoryne-wendtii',
    name: 'Cryptocoryne de Wendt',
    scientificName: 'Cryptocoryne wendtii',
    form: 'tuft',
    kind: 'lente',
    light: 'faible',
    anchor: 'sol',
    habitats: ['tropical', 'paludarium'],
    eatenBy: [],
    // Tropica donne une croissance « moyenne » : rangée parmi les lentes (classement du jeu).
    sources: { kind: R.tropicaCrypt },
  },
  {
    id: 'echinodorus-bleheri',
    name: 'Plante-épée de l’Amazone',
    scientificName: 'Echinodorus grisebachii « Bleherae »',
    form: 'tuft',
    kind: 'lente',
    light: 'moyen',
    anchor: 'sol',
    habitats: ['tropical'],
    eatenBy: [],
    sources: {},
  },
  {
    id: 'sagittaire',
    name: 'Sagittaire naine',
    scientificName: 'Sagittaria subulata',
    form: 'tuft',
    kind: 'lente',
    light: 'moyen',
    anchor: 'sol',
    habitats: ['tropical', 'bassin', 'eaufroide'],
    eatenBy: [],
    sources: {},
  },
  {
    id: 'vallisnerie',
    name: 'Vallisnérie spiralée',
    scientificName: 'Vallisneria spiralis',
    form: 'tall',
    kind: 'rapide',
    light: 'moyen',
    anchor: 'sol',
    habitats: ['tropical', 'bassin', 'eaufroide'],
    eatenBy: [],
    sources: {},
  },
  {
    id: 'hygrophile',
    name: 'Hygrophile polysperme',
    scientificName: 'Hygrophila polysperma',
    form: 'tall',
    kind: 'rapide',
    light: 'moyen',
    anchor: 'sol',
    habitats: ['tropical'],
    eatenBy: [],
    sources: {},
  },
  {
    id: 'egeria-densa',
    name: 'Élodée dense',
    scientificName: 'Egeria densa',
    form: 'tall',
    kind: 'rapide',
    light: 'moyen',
    anchor: 'sol',
    habitats: ['tropical', 'bassin', 'paludarium', 'eaufroide'],
    eatenBy: ['koi', 'rouge'],
    sources: { kind: R.reddy },
  },
  {
    id: 'elodee-canada',
    name: 'Élodée du Canada',
    scientificName: 'Elodea canadensis',
    form: 'tall',
    kind: 'rapide',
    light: 'moyen',
    anchor: 'sol',
    habitats: ['bassin', 'eaufroide'],
    eatenBy: ['koi', 'rouge'],
    sources: {},
  },
  {
    id: 'cornifle',
    name: 'Cornifle immergé',
    scientificName: 'Ceratophyllum demersum',
    form: 'tall',
    kind: 'rapide',
    light: 'moyen',
    anchor: 'sol',
    habitats: ['tropical', 'bassin', 'paludarium', 'eaufroide'],
    eatenBy: ['rouge'],
    sources: {},
  },
  {
    id: 'ludwigia',
    name: 'Ludwigia rampante',
    scientificName: 'Ludwigia repens',
    form: 'tall',
    kind: 'rapide',
    light: 'fort',
    anchor: 'sol',
    habitats: ['tropical'],
    eatenBy: [],
    sources: {},
  },
  {
    id: 'cabomba',
    name: 'Cabomba',
    scientificName: 'Cabomba caroliniana',
    form: 'tall',
    kind: 'rapide',
    light: 'fort',
    anchor: 'sol',
    habitats: ['tropical'],
    eatenBy: ['rouge'],
    sources: {},
  },
  {
    id: 'salvinia',
    name: 'Salvinia',
    scientificName: 'Salvinia natans',
    form: 'floating',
    kind: 'flottante',
    light: 'fort',
    anchor: 'surface',
    habitats: ['tropical', 'bassin', 'paludarium', 'eaufroide'],
    eatenBy: [],
    sources: { kind: R.reddy },
  },
  {
    id: 'lentille-eau',
    name: 'Petite lentille d’eau',
    scientificName: 'Lemna minor',
    form: 'floating',
    kind: 'flottante',
    light: 'moyen',
    anchor: 'surface',
    habitats: ['tropical', 'bassin', 'paludarium', 'eaufroide'],
    eatenBy: ['koi', 'rouge'],
    sources: { kind: R.reddy },
  },
  {
    id: 'phyllanthus',
    name: 'Phyllanthus flottant',
    scientificName: 'Phyllanthus fluitans',
    form: 'floating',
    kind: 'flottante',
    light: 'fort',
    anchor: 'surface',
    habitats: ['tropical'],
    eatenBy: [],
    sources: {},
  },
] as const satisfies readonly PlantSpeciesData[];
