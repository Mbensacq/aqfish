import type { DashboardAlert } from '../../sim/dashboard-alerts';
import type { FoodFamily, FoodKind } from '../../sim/food-kind-catalog';
import {
  lowerFirst,
  PHARMACY_PRODUCT_KEYS,
  PHARMACY_STATUS_KEYS,
  productWhereKey,
  type PharmacyAdvice,
  type PharmacyProduct,
  type PharmacyStatus,
} from '../../sim/pharmacy';
import {
  composePharmacyText,
  NO_PRODUCT_ADVICE,
  type PharmacyText,
  type PharmacyTextKey,
} from '../../sim/pharmacy-text';
import { composeSaveRefusal, type SaveRefusal } from '../../sim/save-refusal-text';
import { alertTextIn } from '../dashboard-texts/dashboard-texts';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Pharmacie, nourritures et refus d'une sauvegarde ou d'un lien dans la langue de l'interface
 * (#1055, ADR 0212). Les textes sont décrits par `sim/pharmacy-text.ts` et
 * `sim/save-refusal-text.ts`, ou associés à l'identifiant d'un type de nourriture
 * (`sim/food-kind-catalog.ts`), et composés ici avec les clés `pharmacyText.*`, `foodText.*` et
 * `refusalText.*` du catalogue (une clé absente du catalogue ne compile pas). Module sans
 * Angular.
 */

/** Clé du catalogue d'un texte de la pharmacie. */
export function pharmacyKey(key: PharmacyTextKey): MessageKey {
  return `pharmacyText.${key}`;
}

/** Texte de la pharmacie `text` dans la langue de `t`. */
export function pharmacyTextIn(t: Translate, text: PharmacyText): string {
  return composePharmacyText(text, (key, params) => t(pharmacyKey(key), params));
}

/** Libellé d'un état (« Disponible », « En cours », « Terminé »). */
export function pharmacyStatusLabel(t: Translate, status: PharmacyStatus): string {
  return t(pharmacyKey(PHARMACY_STATUS_KEYS[status]));
}

/** Nom, usage et emplacement d'un produit. */
export function pharmacyProductView(
  t: Translate,
  product: PharmacyProduct,
): { readonly label: string; readonly use: string; readonly where: string } {
  const name = PHARMACY_PRODUCT_KEYS[product];
  return {
    label: t(pharmacyKey(`product.${name}.label`)),
    use: t(pharmacyKey(`product.${name}.use`)),
    where: t(pharmacyKey(productWhereKey(product))),
  };
}

/**
 * Conseil de la pharmacie : son texte décrit, l'action de l'alerte `alert` (sans produit)
 * composée dans la même langue, sans majuscule initiale.
 */
export function pharmacyAdviceText(
  t: Translate,
  advice: PharmacyAdvice,
  alert: DashboardAlert | undefined,
): string {
  if (advice.texts.key === NO_PRODUCT_ADVICE && alert !== undefined) {
    const action = lowerFirst(alertTextIn(t, alert.texts.action));
    return t(pharmacyKey(NO_PRODUCT_ADVICE), { action });
  }
  return pharmacyTextIn(t, advice.texts);
}

/** Type de nourriture en camelCase dans les clés du catalogue (une clé n'a pas de tiret). */
export const FOOD_NAMES = {
  paillettes: 'paillettes',
  'granules-flottants': 'granulesFlottants',
  pastilles: 'pastilles',
  'granules-coulants': 'granulesCoulants',
  spiruline: 'spiruline',
  legumes: 'legumes',
  artemias: 'artemias',
  daphnies: 'daphnies',
  proies: 'proies',
  crevettes: 'crevettes',
  calcium: 'calcium',
} as const satisfies Record<FoodKind, string>;

/** Titre d'une famille de nourriture. */
export function foodFamilyLabel(t: Translate, family: FoodFamily): string {
  return t(`foodText.family.${family}`);
}

/** Nom d'un type de nourriture. */
export function foodKindLabel(t: Translate, kind: FoodKind): string {
  return t(`foodText.kind.${FOOD_NAMES[kind]}.label`);
}

/** Explication en une ligne (cartel) d'un type de nourriture. */
export function foodKindCartel(t: Translate, kind: FoodKind): string {
  return t(`foodText.kind.${FOOD_NAMES[kind]}.cartel`);
}

/**
 * Raison d'un refus dans la langue de `t` : composée si elle est décrite, sinon telle quelle
 * (diagnostic d'un champ précis, #1028).
 */
export function refusalTextIn(t: Translate, refusal: Pick<SaveRefusal, 'error' | 'texts'>): string {
  return refusal.texts === undefined
    ? refusal.error
    : composeSaveRefusal(refusal.texts, (key, params) => t(`refusalText.${key}`, params));
}
