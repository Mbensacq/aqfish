import type { SpeciesColors, SpeciesDefinition } from './species';

/**
 * Définitions des poissons d'eau froide (`sim/species.ts`, même règle de sourçage) : poisson
 * rouge (#654) et white cloud (#1084). Séparées de `sim/species.ts` pour tenir sa limite de
 * taille (`docs/CONVENTIONS.md`) ; `SPECIES` les réexporte.
 */

/**
 * Poisson rouge (Carassius auratus), bassin (issue #654) : poisson d'eau froide sociable, au
 * corps plus court et plus haut que la koï, haute dorsale et caudale fourchue.
 *
 * - Robes : trois robes courantes, tirées de la graine du monde et de l'identifiant
 *   (`variantDraw: 'graine'`, comme les koïs) : « commun » (orange, ventre or), « sarasa »
 *   (rouge et blanc) et « jaune ». Couleurs de la palette commune (docs/DA.md), choisies pour
 *   se détacher de l'eau sombre du bassin.
 * - `bodyLength` (10 cm) : **approximation de jeu**, plus petit qu'un adulte réel (25 cm en
 *   aquarium, OATA ; 30 cm et plus, FishKeeper) pour garder la proportion des koïs du jeu.
 * - Nage en groupe lâche, plus vive que la koï ; vitesses, virages, banc, alimentation :
 *   **approximations de jeu**. Valeurs réelles et sources : `sim/species-sheet.ts`.
 */
const ROUGE_COMMUN: SpeciesColors = {
  stripe: '#f08a2c',
  accent: '#f08a2c',
  back: '#f08a2c',
  belly: '#f2c14e',
  fin: '#f08a2c',
  eye: '#1c1c22',
};

export const ROUGE: SpeciesDefinition = {
  id: 'rouge',
  name: 'Poisson rouge',
  scientificName: 'Carassius auratus',
  bodyLength: 0.1,
  cruiseSpeed: 0.06,
  minSpeed: 0.03,
  maxSpeed: 0.12,
  wanderTurnRate: 0.8,
  avoidTurnRate: 2.2,
  maxPitch: 0.25,
  wallMargin: 0.05,
  tailBeatFrequency: 1.8,
  // Groupe de quatre à l’ajout ; le bassin n’en a pas d’office (captures identiques).
  defaultPopulation: 4,
  maxPopulation: 10,
  schooling: {
    neighborRadius: 0.45,
    separationRadius: 0.2,
    separationWeight: 1.2,
    alignmentWeight: 0.7,
    cohesionWeight: 0.4,
    turnRate: 1,
    minDistance: 0.11,
  },
  silhouette: 'rouge',
  colors: ROUGE_COMMUN,
  variants: [
    {
      id: 'commun',
      name: 'Poisson rouge commun',
      silhouette: 'rouge',
      scale: 1,
      colors: ROUGE_COMMUN,
    },
    {
      id: 'sarasa',
      name: 'Poisson rouge sarasa',
      silhouette: 'rouge',
      scale: 1,
      colors: {
        stripe: '#f2ead8',
        accent: '#d94a3a',
        back: '#d94a3a',
        belly: '#f2ead8',
        fin: '#d94a3a',
        eye: '#1c1c22',
      },
    },
    {
      id: 'jaune',
      name: 'Poisson rouge jaune',
      silhouette: 'rouge',
      scale: 1,
      colors: {
        stripe: '#ffd166',
        accent: '#f2c14e',
        back: '#f2c14e',
        belly: '#f2ead8',
        fin: '#ffd166',
        eye: '#1c1c22',
      },
    },
  ],
  variantDraw: 'graine',
  // Mange dans toute la hauteur d'eau, faim pleine en 4 min : approximations de jeu.
  feeding: {
    hungerRate: 1 / 240,
    perceptionRadius: 0.45,
    turnRate: 1.8,
    minHeightRatio: 0,
    maxHeightRatio: 1,
  },
};

/**
 * White cloud (Tanichthys albonubes), bac d'eau froide (issue #1084) : petit cyprinidé de banc,
 * paisible, d'eau fraîche (14 à 22 °C, Seriously Fish), proposé au bac d'eau froide sans y
 * être peuplé d'office.
 *
 * - Robe : dos brun olive, ligne dorée du museau au pédoncule soulignée d'une bande sombre,
 *   ventre clair, dorsale, anale et caudale rouges (Seriously Fish). Couleurs de la palette
 *   commune (docs/DA.md).
 * - `bodyLength` (5 cm) : **approximation de jeu**, un peu plus grand que l'adulte réel (4 cm,
 *   FishBase ; 40 mm SL, Seriously Fish) pour la lisibilité, et pas sous 5 cm (plus petit
 *   poisson du jeu, `docs/PIEGES.md`).
 * - Banc lâche dans la moitié haute ; vitesses, virages, banc, alimentation : **approximations
 *   de jeu**. Valeurs réelles et sources : `sim/species-sheet.ts`.
 */
export const NUAGE: SpeciesDefinition = {
  id: 'nuage',
  name: 'White cloud',
  scientificName: 'Tanichthys albonubes',
  bodyLength: 0.05,
  cruiseSpeed: 0.06,
  minSpeed: 0.03,
  maxSpeed: 0.13,
  wanderTurnRate: 1,
  avoidTurnRate: 3,
  maxPitch: 0.3,
  wallMargin: 0.03,
  tailBeatFrequency: 3,
  // Groupe de dix à l'ajout (Seriously Fish : 10 et plus) ; absent du bac au départ.
  defaultPopulation: 10,
  maxPopulation: 20,
  schooling: {
    // Banc lâche (#1097) : deux longueurs de corps d'écart au moins, pour que les dix se
    // distinguent de côté au lieu de s'empiler en un amas.
    neighborRadius: 0.28,
    separationRadius: 0.1,
    separationWeight: 1.4,
    alignmentWeight: 1,
    cohesionWeight: 0.6,
    turnRate: 1.8,
    minDistance: 0.05,
  },
  silhouette: 'nuage',
  colors: {
    stripe: '#f2c14e',
    accent: '#1c1c22',
    // Brun sombre de la palette (#1097) : le dos se détache du sable vu de dessus.
    back: '#45423e',
    belly: '#f2ead8',
    fin: '#e63946',
    eye: '#1c1c22',
  },
  // Moitié haute, entre 35 % et 90 % de la hauteur d'eau.
  depth: {
    minHeightRatio: 0.35,
    maxHeightRatio: 0.9,
    floorZone: 0.07, // portée commune des parois (`MAX_FLOOR_ZONE`)
    ascentRate: 0,
    ascentDuration: 1,
  },
  feeding: {
    hungerRate: 1 / 150,
    perceptionRadius: 0.32,
    turnRate: 2.6,
    minHeightRatio: 0.3,
    maxHeightRatio: 1,
  },
};
