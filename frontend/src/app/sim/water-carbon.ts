import {
  CARE_PRODUCT_TEXTS,
  frenchProductText,
  productText,
  type CareProductText,
} from './care-product-text';
import type { MutableWaterState, WaterState } from './water';

/**
 * Charbon actif du filtre (issue #531, ADR 0122). Pur et déterministe : aucun hasard, aucune
 * horloge, aucune allocation par pas.
 *
 * Modèle (`docs/SOINS.md`, « Charbon actif ») : présent (`WaterState.carbon`, absent par défaut),
 * il adsorbe le médicament (demi-vie courte dans `stepTreatmentInPlace`) et retire la teinte des
 * tanins (`waterReadout`). Il ne retire ni le sel ni la chaleur, et il ne sature pas :
 * **approximation de jeu**.
 */

/** Demi-vie du médicament avec du charbon, en secondes simulées. Approximation de jeu. */
export const CARBON_MEDICATION_HALF_LIFE = 120;

/** Texte de la mise en garde : un médicament et du charbon dans le même bac. */
export const CARBON_TREATMENT_WARNING = CARE_PRODUCT_TEXTS['warning.carbon'];

/**
 * Résultat d'un changement du charbon : un message, parfois une mise en garde, en français
 * (`message`, `warning`) et décrits pour l'interface (`texts`, `warningTexts`, #1102).
 */
export interface CarbonOutcome {
  readonly message: string;
  readonly texts: CareProductText;
  readonly warning?: string;
  readonly warningTexts?: CareProductText;
}

/** Résultat décrit par `texts` et, s'il y en a une, la mise en garde `warningTexts`. */
function carbonOutcome(
  texts: CareProductText,
  warningTexts: CareProductText | null = null,
): CarbonOutcome {
  const message = frenchProductText(texts);
  return warningTexts === null
    ? { message, texts }
    : { message, texts, warning: frenchProductText(warningTexts), warningTexts };
}

/** Place (`present`) ou retire le charbon de `water`, **en le modifiant**. */
export function setCarbonInPlace(water: MutableWaterState, present: boolean): CarbonOutcome {
  if (!present) {
    delete water.carbon;
    return carbonOutcome(productText('carbon.removed'));
  }
  water.carbon = true;
  return carbonOutcome(
    productText('carbon.added'),
    carbonAgainstMedication(water) ? productText('warning.carbon') : null,
  );
}

/** Vrai si du charbon côtoie un médicament encore dans l'eau. */
export function carbonAgainstMedication(water: Pick<WaterState, 'carbon' | 'medication'>): boolean {
  return water.carbon === true && water.medication !== undefined;
}
