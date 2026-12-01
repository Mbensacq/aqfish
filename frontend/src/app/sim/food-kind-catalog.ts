/**
 * Catalogue des types de nourriture (issue #892, étendu par #943, ADR 0192 et 0196) : données
 * seules, sans logique ni dépendance, lues par la chute des granulés (`sim/food.ts`), les
 * repas (`sim/food-kind.ts`) et le panneau de nourrissage (`ui/food-kind-picker`).
 *
 * Quatre familles : **flottante ou coulante** (aliments secs), **végétale**, **congelée ou
 * vivante** et **spéciale invertébrés** (issue #959 : nourriture pour crevettes, complément
 * calcium pour escargots). Pour chaque type : où il reste dans l'eau (`layer`), comment il tombe
 * (`floatsFirst`, `sinkSpeed`), combien de temps il reste posé avant de pourrir
 * (`groundSeconds`), ce qu'il charge l'eau en pourrissant (`rotLoad`) et ce qu'il nourrit
 * (`nutrition`, comparée au régime de l'espèce).
 *
 * Toutes les valeurs numériques sont des **approximations de jeu** : l'ordre (flottant, lent,
 * coulant ; vers et légumes qui pourrissent plus vite que l'aliment sec) suit la pratique
 * aquariophile courante (`docs/SOINS.md`, « Types de nourriture »), pas une mesure.
 *
 * Les paillettes gardent exactement le comportement d'avant l'issue #892 (flottaison tirée au
 * dépôt, chute à 2,5 cm/s, 30 s au fond, charge 1) : un bac nourri par défaut ne change pas.
 */

/** Types de nourriture, dans l'ordre du panneau de nourrissage (familles à la suite). */
export const FOOD_KINDS = [
  'paillettes',
  'granules-flottants',
  'pastilles',
  'granules-coulants',
  'spiruline',
  'legumes',
  'artemias',
  'daphnies',
  'proies',
  'crevettes',
  'calcium',
] as const;

export type FoodKind = (typeof FOOD_KINDS)[number];

/** Familles, dans l'ordre du panneau. */
export const FOOD_FAMILIES = ['seche', 'vegetale', 'vivante', 'invertebres'] as const;

export type FoodFamily = (typeof FOOD_FAMILIES)[number];

/** Noms des familles, affichés en titre de groupe. */
export const FOOD_FAMILY_LABELS: Readonly<Record<FoodFamily, string>> = Object.freeze({
  seche: 'Flottante ou coulante',
  vegetale: 'Végétale',
  vivante: 'Congelée ou vivante',
  invertebres: 'Spéciale invertébrés',
});

/** Où la nourriture reste dans l'eau : à la surface, dans la colonne d'eau ou au fond. */
export type FoodLayer = 'surface' | 'colonne' | 'fond';

/** Ce que nourrit un type : tout le monde (`mixte`), les herbivores ou les carnivores. */
export type FoodNutrition = 'mixte' | 'vegetale' | 'animale';

/** Fiche d'un type de nourriture (voir l'en-tête du module). */
export interface FoodKindInfo {
  readonly label: string;
  readonly family: FoodFamily;
  readonly layer: FoodLayer;
  readonly nutrition: FoodNutrition;
  /** Vrai : flotte d'abord la durée tirée au dépôt (`FoodPellet.floatTime`) ; faux : coule aussitôt. */
  readonly floatsFirst: boolean;
  /** Vitesse de chute, en m/s ; 0 : reste à la surface jusqu'à pourrir. */
  readonly sinkSpeed: number;
  /** Temps passé posé (ou à flotter, s'il ne coule pas) avant de pourrir, en secondes. */
  readonly groundSeconds: number;
  /** Charge de l'eau d'un granulé pourri, en multiple de celle d'une paillette. */
  readonly rotLoad: number;
  /** Explication en une ligne, au format cartel (`docs/INTERFACE.md`). */
  readonly cartel: string;
}

/** Vitesse de chute des paillettes, en m/s (celle d'avant l'issue #892, `FOOD_SINK_SPEED`). */
const FLAKE_SINK = 0.025;
/** Chute d'un aliment qui coule franchement (granulé, pastille, ver), en m/s. */
const FAST_SINK = 0.1;
/** Dérive lente d'une proie vivante ou décongelée dans la colonne d'eau, en m/s. */
const DRIFT_SINK = 0.008;

/** Fiches des types, dans l'ordre de `FOOD_KINDS`. */
export const FOOD_KIND_INFO: Readonly<Record<FoodKind, FoodKindInfo>> = Object.freeze({
  paillettes: {
    label: 'Paillettes',
    family: 'seche',
    layer: 'surface',
    nutrition: 'mixte',
    floatsFirst: true,
    sinkSpeed: FLAKE_SINK,
    groundSeconds: 30,
    rotLoad: 1,
    cartel: 'Flottent quelques secondes puis coulent lentement : les nageurs rapides les prennent.',
  },
  'granules-flottants': {
    label: 'Granulés flottants',
    family: 'seche',
    layer: 'surface',
    nutrition: 'mixte',
    floatsFirst: true,
    sinkSpeed: 0,
    groundSeconds: 40,
    rotLoad: 1,
    cartel: 'Restent à la surface : rien pour les poissons de fond.',
  },
  pastilles: {
    label: 'Pastilles végétales',
    family: 'seche',
    layer: 'fond',
    nutrition: 'vegetale',
    floatsFirst: false,
    sinkSpeed: FAST_SINK,
    groundSeconds: 45,
    rotLoad: 1,
    cartel: 'Coulent aussitôt et tiennent au fond : pour les brouteurs et les herbivores.',
  },
  'granules-coulants': {
    label: 'Granulés coulants',
    family: 'seche',
    layer: 'fond',
    nutrition: 'mixte',
    floatsFirst: false,
    sinkSpeed: FAST_SINK,
    groundSeconds: 45,
    rotLoad: 1,
    cartel: 'Coulent aussitôt : la part des poissons de fond (corydoras, loches).',
  },
  spiruline: {
    label: 'Flocons de spiruline',
    family: 'vegetale',
    layer: 'colonne',
    nutrition: 'vegetale',
    floatsFirst: true,
    sinkSpeed: 0.015,
    groundSeconds: 30,
    rotLoad: 1,
    cartel: 'Algue en flocons qui descend lentement : complément végétal de tous les bacs.',
  },
  legumes: {
    label: 'Légumes blanchis',
    family: 'vegetale',
    layer: 'fond',
    nutrition: 'vegetale',
    floatsFirst: false,
    sinkSpeed: 0.05,
    groundSeconds: 30,
    rotLoad: 1.5,
    cartel: 'Courgette ou épinard ébouillanté, posé au fond : à retirer avant qu’il pourrisse.',
  },
  artemias: {
    label: 'Artémias',
    family: 'vivante',
    layer: 'colonne',
    nutrition: 'animale',
    floatsFirst: false,
    sinkSpeed: DRIFT_SINK,
    groundSeconds: 30,
    rotLoad: 1.2,
    cartel: 'Petits crustacés qui dérivent dans l’eau : proies des carnivores de pleine eau.',
  },
  daphnies: {
    label: 'Daphnies',
    family: 'vivante',
    layer: 'colonne',
    nutrition: 'animale',
    floatsFirst: false,
    sinkSpeed: DRIFT_SINK,
    groundSeconds: 30,
    rotLoad: 1.2,
    cartel: 'Puces d’eau qui dérivent entre deux eaux : proies légères, riches en fibres.',
  },
  proies: {
    label: 'Proies congelées (vers de vase)',
    family: 'vivante',
    layer: 'fond',
    nutrition: 'animale',
    floatsFirst: false,
    sinkSpeed: 0.05,
    groundSeconds: 30,
    rotLoad: 1.5,
    cartel: 'Larves rouges qui coulent : riches, pour les carnivores ; pourrissent vite.',
  },
  // Spéciale invertébrés (#959) : granulés minuscules qui coulent, mangés au fond par les
  // crevettes ; les poissons de fond rapides peuvent les prendre avant elles (`sim/feeding.ts`).
  crevettes: {
    label: 'Nourriture pour crevettes',
    family: 'invertebres',
    layer: 'fond',
    nutrition: 'mixte',
    floatsFirst: false,
    sinkSpeed: FAST_SINK,
    groundSeconds: 45,
    rotLoad: 1,
    cartel: 'Granulés minuscules qui coulent : pour les crevettes, une pincée au fond.',
  },
  // Complément calcium (#959) : bloc végétal minéralisé qui tient longtemps au fond sans se
  // défaire ; nourrit les escargots herbivores comme une pastille.
  calcium: {
    label: 'Complément calcium',
    family: 'invertebres',
    layer: 'fond',
    nutrition: 'vegetale',
    floatsFirst: false,
    sinkSpeed: FAST_SINK,
    groundSeconds: 90,
    rotLoad: 1,
    cartel: 'Bloc minéral qui coule et tient au fond : pour les escargots et leur coquille.',
  },
});

/** Vitesse de chute la plus forte du catalogue, en m/s (bornes de la sauvegarde). */
export const MAX_FOOD_SINK_SPEED = Math.max(...FOOD_KINDS.map((k) => FOOD_KIND_INFO[k].sinkSpeed));
