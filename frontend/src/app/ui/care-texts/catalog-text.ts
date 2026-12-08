import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Textes de `sim/` retrouvés par leur français (#1070) : une clé du catalogue de référence dont
 * le nom commence par un préfixe donné et dont le texte français est mot pour mot celui de
 * `sim/`. Sert aux textes partagés par plusieurs espèces (précisions légales, fréquences des
 * repas), qui n'ont pas de clé par espèce. Module sans Angular.
 */

const INDEXES = new Map<string, ReadonlyMap<string, MessageKey>>();

/** Index « texte français → clé » des clés de `FR` qui commencent par `prefix`. */
function indexOf(prefix: string): ReadonlyMap<string, MessageKey> {
  let index = INDEXES.get(prefix);
  if (index === undefined) {
    const entries = (Object.keys(FR) as MessageKey[])
      .filter((key) => key.startsWith(prefix))
      .map((key) => [FR[key], key] as const);
    index = new Map(entries);
    INDEXES.set(prefix, index);
  }
  return index;
}

/** Clé de préfixe `prefix` dont le français est `text`, ou `undefined`. */
export function keyOfFrench(prefix: string, text: string): MessageKey | undefined {
  return indexOf(prefix).get(text);
}

/**
 * `text` (français de `sim/`) dans la langue de `t`, par la clé de préfixe `prefix` qui porte ce
 * texte ; un texte sans clé reste tel quel, pour qu'aucun texte ne disparaisse.
 */
export function frenchTextIn(t: Translate, prefix: string, text: string): string {
  const key = keyOfFrench(prefix, text);
  return key === undefined ? text : t(key);
}
