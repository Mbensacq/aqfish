import type { DescribedTranslate } from '../../sim/described-text';
import {
  tankListDetail,
  tankListHint,
  type TankListEntry,
  type TankListTextKey,
} from '../../sim/tank-list';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Ligne de la liste des bacs dans la langue de l'interface (#1110, ADR 0212) : contenu, litrage,
 * faim et infobulle, décrits par `sim/tank-list.ts` (`TANK_LIST_TEXTS`) et composés ici avec les
 * clés `tankListText.*` du catalogue (une clé absente du catalogue ne compile pas). Le français
 * du catalogue est celui de la simulation, mot pour mot (`tank-list-texts.spec.ts`). Module sans
 * Angular.
 */

/** Clé du catalogue d'un texte de la liste des bacs. */
export function tankListKey(key: TankListTextKey): MessageKey {
  return `tankListText.${key}`;
}

/** Composition des textes de la liste dans la langue de `t` (nombres entiers). */
function translateIn(t: Translate): DescribedTranslate<TankListTextKey> {
  return (key, params) => t(tankListKey(key), params);
}

/** Libellé court d'une ligne (`tankListDetail`) dans la langue de `t`. */
export function tankListDetailIn(
  t: Translate,
  entry: Pick<TankListEntry, 'animals' | 'liters'> &
    Partial<Pick<TankListEntry, 'hunger' | 'pelletFed'>>,
): string {
  return tankListDetail(entry, translateIn(t));
}

/** Infobulle d'une ligne (`tankListHint`) dans la langue de `t` ; `null` sans explication. */
export function tankListHintIn(
  t: Translate,
  entry: Pick<TankListEntry, 'animals' | 'hunger' | 'pelletFed'>,
): string | null {
  return tankListHint(entry, translateIn(t));
}
