/**
 * Requêtes des captures de l'étagère d'animalerie (#419, ADR 0102), partagées par le harnais
 * (`captures.spec.ts`) et le test qui vérifie ce qu'elles chargent (`piece-bacs.spec.ts`, #421).
 */

/** Étagère à trois niveaux, un bac moyen sur chacun. */
const ANIMALERIE = 'piece=1&bacs=etagere-animalerie,moyen@0,moyen@0,moyen@0';

/** Position de la caméra de la vue de trois quarts : mètres, repère du bac de départ. */
export const ANIMALERIE_TROIS_QUARTS_POSITION = { x: 2.9, y: 1.3, z: 2.5 } as const;

const { x, y, z } = ANIMALERIE_TROIS_QUARTS_POSITION;

/**
 * Trois quarts, d'en haut à droite : le préréglage `three-quarter` vise le bac de départ et
 * coupait l'étagère au bord droit de l'image (#421).
 */
export const ANIMALERIE_TROIS_QUARTS = `${ANIMALERIE}&libre=${x}:${y}:${z}:29:-21`;

/** De face et de plus près : les trois niveaux lisibles. */
export const ANIMALERIE_FACE = `${ANIMALERIE}&libre=0.3:0.45:3:-22:-6`;
