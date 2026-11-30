import type { PlantLight } from './plant-species-data';

/**
 * Réponse des plantes à la lumière selon leur espèce (issue #948, lot 1b de #912, ADR 0197) :
 * fonctions pures, sans état. La lumière du bac est le facteur `plantLightFactor`
 * (`sim/plant-growth.ts`), dans [0, 1] : 1 dès la durée d'éclairage par défaut, proportionnel
 * en dessous.
 *
 * Règles (**approximations de jeu** sur l'ordre de grandeur, le classement des besoins vient du
 * catalogue `sim/plant-species-data.ts`) :
 * - besoin **moyen** : la pousse suit la lumière (règle d'avant #948, bac par défaut inchangé) ;
 * - besoin **faible** : pousse pleine dès la moitié de la lumière (`PLANT_LOW_LIGHT_FULL`) :
 *   l'espèce tolère l'ombre ;
 * - besoin **fort** : rien sous la moitié de la lumière (`PLANT_HIGH_LIGHT_MIN`), puis une pousse
 *   qui remonte jusqu'à la pleine lumière ; en dessous, la plante **dépérit** : sa pousse recule,
 *   jusqu'à `PLANT_DECLINE_MAX` de son rythme dans le noir, jamais sous sa hauteur d'origine.
 * Sans aucune lumière, une plante à besoin faible ou moyen ne pousse plus, sans dépérir.
 */

/** Lumière à partir de laquelle une plante à faible besoin pousse à plein. */
export const PLANT_LOW_LIGHT_FULL = 0.5;

/** Lumière sous laquelle une plante à fort besoin ne pousse plus et dépérit. */
export const PLANT_HIGH_LIGHT_MIN = 0.5;

/** Recul de la pousse d'une plante à fort besoin dans le noir, en part de son rythme. */
export const PLANT_DECLINE_MAX = 0.5;

/**
 * Réponse d'une plante de besoin `need` à la lumière `light` (dans [0, 1]) : un facteur de son
 * rythme de pousse, dans [−`PLANT_DECLINE_MAX`, 1] ; négatif, la plante dépérit. Une lumière non
 * finie ou négative compte pour le noir ; au-dessus de 1, pour 1.
 */
export function plantLightResponse(need: PlantLight, light: number): number {
  const l = light > 0 && Number.isFinite(light) ? Math.min(1, light) : 0;
  switch (need) {
    case 'faible':
      return Math.min(1, l / PLANT_LOW_LIGHT_FULL);
    case 'moyen':
      return l;
    case 'fort':
      return l >= PLANT_HIGH_LIGHT_MIN
        ? (l - PLANT_HIGH_LIGHT_MIN) / (1 - PLANT_HIGH_LIGHT_MIN)
        : (PLANT_DECLINE_MAX * (l - PLANT_HIGH_LIGHT_MIN)) / PLANT_HIGH_LIGHT_MIN;
  }
}

/**
 * Multiplicateur à appliquer à un facteur de pousse qui contient déjà la lumière `light` (règle
 * du besoin moyen), pour obtenir la réponse d'une espèce de besoin `need` : exactement 1 pour le
 * besoin moyen (aucun arrondi ajouté), 0 dans le noir. Négatif si la plante dépérit (à
 * appliquer alors au rythme seul : `plantLightResponse`).
 */
export function lightScaleOf(need: PlantLight, light: number): number {
  if (need === 'moyen') {
    return 1;
  }
  const response = plantLightResponse(need, light);
  if (response < 0) {
    return response;
  }
  return light > 0 && Number.isFinite(light) ? response / Math.min(1, light) : 0;
}
