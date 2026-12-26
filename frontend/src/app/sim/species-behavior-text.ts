import { approx, type SheetField } from './sheet-field';
import type { SpeciesId } from './species';

/**
 * Ligne « Comportement » des espèces qui en ont un (issue #427, `sim/behaviors.ts`, ADR 0106),
 * sortie de `sim/species-sheet.ts` (#1327).
 * Comportements connus des aquariophiles, décrits qualitativement ; aucune source n'a pu être
 * consultée pendant le cycle : marqués `approximation de jeu`, comme leurs durées et rayons. La parade du
 * guppy mâle (#1327) suit la même règle.
 */
export const SPECIES_BEHAVIOR_TEXT: Readonly<Partial<Record<SpeciesId, SheetField<string>>>> =
  Object.freeze({
    corydora: approx('fouille le sable à la recherche de la nourriture tombée'),
    ancistrus: approx('broute les algues des vitres'),
    otocinclus: approx('broute les algues des vitres'),
    gourami: approx('défend un petit territoire, sans blesser ses voisins'),
    gramma: approx('défend un petit territoire, sans blesser ses voisins'),
    guppy: approx(
      'le mâle parade devant les femelles : il se place à leur flanc et frémit, caudale déployée',
    ),
    gobie: approx(
      "guette à l'entrée de son terrier, tête dehors, et jaillit sur la nourriture toute proche",
    ),
    chirurgien: approx('picore les algues, penché museau contre les roches'),
    koi: approx(
      'fouille le fond tête en bas, queue relevée, à la recherche de la nourriture tombée',
    ),
    rouge: approx(
      'fouille le fond tête en bas, queue relevée, à la recherche de la nourriture tombée',
    ),
  });

/** Intitulé de la ligne « Comportement ». */
export const BEHAVIOR_LABEL = 'Comportement';
