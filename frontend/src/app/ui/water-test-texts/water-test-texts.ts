import {
  boundPrefix,
  kitAdviceKey,
  kitNumber,
  kitValueKey,
  PARAMETER_LABELS,
  WATER_KIT_INFO,
  type KitValue,
  type WaterKit,
} from '../../sim/water-test';
import type { WaterTestTextKey } from '../../sim/water-test-text';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Résultat d'un test de l'eau dans la langue de l'interface (#1110, ADR 0212) : valeurs lues et
 * conseil, décrits par `sim/water-test.ts` et `sim/water-test-text.ts`, composés ici avec les
 * clés `waterTestText.*` du catalogue. Le français du catalogue est celui de la simulation, mot
 * pour mot (`water-test-texts.spec.ts`). Module sans Angular.
 */

/** Clé du catalogue d'un texte du résultat d'un test. */
export function waterTestKey(key: WaterTestTextKey): MessageKey {
  return `waterTestText.${key}`;
}

/** Valeur lue (`formatKitValue`) dans la langue de `t` : « ≥ 8 mg/L », « 7 drops ». */
export function kitValueTextIn(t: Translate, kit: WaterKit, value: KitValue): string {
  return t(waterTestKey(kitValueKey(kit, value)), {
    prefix: boundPrefix(value),
    number: kitNumber(kit, value).replace('.', t('sheetText.decimal')),
    unit: WATER_KIT_INFO[kit].unit,
  });
}

/** Grandeurs et valeurs lues d'un test terminé, comme `WaterTestView.results`. */
export function kitResultsIn(
  t: Translate,
  kit: WaterKit,
  values: readonly KitValue[],
): readonly { readonly label: string; readonly text: string }[] {
  return values.map((value) => ({
    label: PARAMETER_LABELS[value.parameter],
    text: kitValueTextIn(t, kit, value),
  }));
}

/** Conseil d'un résultat (`kitAdvice`) dans la langue de `t`. */
export function kitAdviceIn(t: Translate, kit: WaterKit, values: readonly KitValue[]): string {
  return t(waterTestKey(kitAdviceKey(kit, values)));
}
