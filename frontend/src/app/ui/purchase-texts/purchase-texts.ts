import { GAME_APPROXIMATION_LABEL, type PurchaseLine } from '../../sim/purchase-line';
import {
  composePurchaseText,
  type PurchaseText,
  type PurchaseTextKey,
} from '../../sim/purchase-text';
import type { PurchaseLevel } from '../../sim/purchase-verdict';
import { PROJECT_DOCUMENTATION } from '../../sim/species-sheet';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Verdict « avant d'acheter » et trois mois en accéléré dans la langue de l'interface (#1053,
 * ADR 0212). Sujet, raison et source de chaque ligne sont décrits par `sim/purchase-text.ts` et
 * composés ici avec les clés `purchase.<clé>` du catalogue. Dans une référence insérée telle
 * quelle, la mention « documentation du projet » est traduite ; le reste de la référence (noms
 * de sources, de produits) ne l'est pas. Module sans Angular.
 */

/** Sujet, raison et source d'une ligne, composés. */
export interface PurchaseLineView {
  readonly subject: string;
  readonly text: string;
  readonly source: string;
}

/** Clé du catalogue d'un texte du verdict (une clé absente du catalogue ne compile pas). */
export function purchaseKey(key: PurchaseTextKey): MessageKey {
  return `purchase.${key}`;
}

/** Libellé du niveau `level` traduit par `t`. */
export function purchaseLevelLabel(t: Translate, level: PurchaseLevel): string {
  return t(`purchase.level.${level}`);
}

/** Référence `reference` dont chaque « documentation du projet » est traduite par `t`. */
function referenceIn(t: Translate, reference: string | number): string {
  return String(reference).replaceAll(PROJECT_DOCUMENTATION, t('sourceText.projectDocumentation'));
}

/** Texte du verdict décrit, composé dans la langue de `t`. */
export function purchaseTextIn(t: Translate, text: PurchaseText): string {
  return composePurchaseText(text, (key, params) =>
    key === 'reference'
      ? t(purchaseKey(key), { reference: referenceIn(t, params['reference']) })
      : t(purchaseKey(key), params),
  );
}

/** Première lettre en capitale. */
function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Sujet (première lettre en capitale), raison et source affichée (« Source : … » ou
 * « Approximation de jeu ») de `line`, dans la langue de `t`.
 */
export function purchaseLineView(t: Translate, line: PurchaseLine): PurchaseLineView {
  const source =
    line.source === GAME_APPROXIMATION_LABEL
      ? t('buy.approximation')
      : t('buy.source', { source: purchaseTextIn(t, line.texts.source) });
  return {
    subject: capitalized(purchaseTextIn(t, line.texts.subject)),
    text: purchaseTextIn(t, line.texts.text),
    source,
  };
}
