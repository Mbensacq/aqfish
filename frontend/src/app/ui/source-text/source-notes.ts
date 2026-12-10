import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Précisions des références de sources dans la langue de l'interface (#1094, ADR 0212) : les
 * références de `sim/` (« FishBase ; Seriously Fish : 17–28 °C, désaccord ») gardent leurs
 * précisions françaises, insérées telles quelles jusqu'ici (`docs/PIEGES.md`, cycle 400). Chaque
 * précision connue est retrouvée par son français (clés `sourceNote.*` de
 * `catalog-sources-fr.ts`) ; les plages (« 5 à 19 »), les décimales et la ponctuation
 * (« : », « ; ») suivent la langue. Les adresses web ne sont jamais touchées. En français, le
 * texte rendu est la référence à l'identique. Module sans Angular.
 */

/** Préfixe des clés des précisions. */
const NOTE_PREFIX = 'sourceNote.';

/** Adresse web, laissée telle quelle. */
const URL = /(https?:\/\/[^\s)]+)/;

/** Plage de nombres écrite en français (« 5 à 19 », « 6 à 10,3 »). */
const FRENCH_RANGE = /(\d+(?:,\d+)?) à (\d+(?:,\d+)?)/g;

/** Virgule décimale entre deux chiffres. */
const DECIMAL_COMMA = /(\d),(\d)/g;

/** Clés des précisions, de la plus longue à la plus courte (en français). */
const NOTE_KEYS: readonly MessageKey[] = (Object.keys(FR) as MessageKey[])
  .filter((key) => key.startsWith(NOTE_PREFIX))
  .sort((a, b) => FR[b].length - FR[a].length);

/** Clé de chaque précision, retrouvée par son français. */
const NOTE_BY_FRENCH: ReadonlyMap<string, MessageKey> = new Map(
  NOTE_KEYS.map((key) => [FR[key], key]),
);

/**
 * Toutes les précisions en une passe, la plus longue d'abord : rien n'est traduit deux fois.
 * Limites de mot Unicode : une précision n'est jamais prise dans un mot plus long
 * (« environ » dans « environnement », #1106).
 */
const NOTES = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${NOTE_KEYS.map((key) =>
    FR[key].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  ).join('|')})(?![\\p{L}\\p{N}])`,
  'gu',
);

/** Précisions françaises connues (`sourceNote.*`), pour les tests. */
export function sourceNoteKeys(): readonly MessageKey[] {
  return NOTE_KEYS;
}

/** Parties de `text` séparées par `mark`, recollées par la clé `key` de la langue de `t`. */
function joinIn(t: Translate, text: string, mark: string, key: MessageKey): string {
  return text.split(mark).reduce((left, right) => t(key, { left, right }));
}

/** Morceau de texte sans adresse web, dans la langue de `t`. */
function plainIn(t: Translate, text: string): string {
  const notes = text.replace(NOTES, (french) => {
    const key = NOTE_BY_FRENCH.get(french);
    return key === undefined ? french : t(key);
  });
  const ranges = notes.replace(FRENCH_RANGE, (_, min: string, max: string) =>
    t('sourceText.range', { min, max }),
  );
  const decimals = ranges.replace(DECIMAL_COMMA, `$1${t('sheetText.decimal')}$2`);
  const colons = joinIn(t, decimals, ' : ', 'sourceText.colon');
  return joinIn(t, colons, ' ; ', 'sourceText.semicolon');
}

/**
 * Référence `reference` (déjà rendue publique : `publicReference`) dans la langue de `t` : ses
 * précisions, plages, décimales et ponctuation ; les adresses web restent telles quelles.
 */
export function sourceNotesIn(t: Translate, reference: string): string {
  return reference
    .split(URL)
    .map((part, index) => (index % 2 === 1 ? part : plainIn(t, part)))
    .join('');
}
