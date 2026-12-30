import type { SpeciesId } from './species';

/**
 * Constantes de l'alimentation partagées par `sim/feeding.ts` et `sim/food-kind.ts` (module
 * à part pour éviter un cycle d'import entre les deux).
 */

/**
 * Espèces du fond qui aspirent les pastilles posées, au museau (`sim/axolotl-suction.ts`, issue
 * #1395) : elles ne mangent pas comme les nageurs (`eatMassInPlace`).
 */
export const SUCTION_FEEDERS: ReadonlySet<SpeciesId> = new Set<SpeciesId>(['axolotl']);

/** Faim retirée par granulé mangé (remise à zéro partielle). */
export const PELLET_SATIATION = 0.25;

/**
 * Recalage de la faim sur le jour de jeu (issue #964, ADR 0203) : facteur appliqué à la montée
 * de la faim de toutes les espèces (`FeedingParams.hungerRate`, `growHunger`). Un animal
 * nourri une fois par jour de jeu (1 200 s) n'atteint plus la faim maximale avant le repas
 * suivant ; un guppy, le plus vorace, met deux jours de jeu à passer de rassasié à affamé au
 * maximum (2 à 3 jours de jeûne sans dommage pour un poisson tropical). **Approximation de
 * jeu** ; puissance de deux, donc multiplication exacte.
 */
export const HUNGER_DAY_SCALE = 1 / 16;
