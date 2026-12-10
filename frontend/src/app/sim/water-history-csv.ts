import type { Locale } from '../core/i18n/i18n';
import {
  WATER_HISTORY_CAPACITY,
  WATER_HISTORY_SERIES,
  type WaterHistoryView,
} from './water-history';

/**
 * Export des mesures de l'eau en CSV (#1116, épopée « Classe ») : une ligne par relevé de
 * l'historique (ADR 0118), du plus ancien au plus récent, pour qu'élèves et enseignants
 * reprennent les mesures dans un tableur. Fonctions pures : le texte ne dépend que de
 * l'historique, de la langue et des libellés fournis par l'interface (catalogue, ADR 0212).
 *
 * Format selon la langue : en français, séparateur `;` et virgule décimale (ce que lit un
 * tableur réglé en français) ; en anglais, `,` et point. Fins de ligne CRLF (RFC 4180). Un trou
 * de l'historique ou une valeur non finie donne une cellule vide. La dureté n'est pas relevée
 * par l'historique : elle n'a pas de colonne.
 */

/** Colonnes du fichier, dans l'ordre : temps, séries de l'historique, évènement. */
export const WATER_CSV_COLUMNS = ['time', ...WATER_HISTORY_SERIES, 'event'] as const;

/** Identifiant d'une colonne. */
export type WaterCsvColumn = (typeof WATER_CSV_COLUMNS)[number];

/** Libellés fournis par l'interface : en-têtes de colonne et mention d'un changement d'eau. */
export interface WaterCsvTexts {
  readonly headers: Readonly<Record<WaterCsvColumn, string>>;
  readonly waterChange: string;
}

/** Séparateur de champs et marque décimale d'une langue. */
export interface WaterCsvFormat {
  readonly separator: string;
  readonly decimal: string;
}

/** Format de chaque langue. */
export const WATER_CSV_FORMATS: Readonly<Record<Locale, WaterCsvFormat>> = {
  fr: { separator: ';', decimal: ',' },
  en: { separator: ',', decimal: '.' },
};

/**
 * Marque d'ordre des octets ajoutée en tête du fichier téléchargé : sans elle, un tableur
 * courant lit le fichier en Windows-1252 et abîme « ° » et « ₃ ».
 */
export const CSV_BYTE_ORDER_MARK = '﻿';

/** Fin de ligne du fichier (RFC 4180). */
const LINE_END = '\r\n';

/** Heures de jeu par tranche de relevé : l'historique couvre 24 h de jeu (ADR 0118). */
const HOURS_PER_SLOT = 24 / WATER_HISTORY_CAPACITY;

/** Chiffres après la virgule gardés (comme la sauvegarde, au millième). */
const VALUE_SCALE = 1000;

/** Mot du nom de fichier selon la langue. */
const FILE_WORD: Readonly<Record<Locale, string>> = { fr: 'mesures', en: 'measurements' };

/** Longueur maximale du nom du bac dans le nom de fichier. */
const MAX_FILE_SLUG = 40;

/**
 * Texte CSV de l'historique : en-tête puis une ligne par relevé. Colonne `time` : heures de jeu
 * écoulées depuis le début de la partie au moment du relevé ; colonne `event` : mention du
 * changement d'eau, vide sinon. Historique vide : l'en-tête seul.
 */
export function waterHistoryCsv(
  view: WaterHistoryView,
  locale: Locale,
  texts: WaterCsvTexts,
): string {
  const format = WATER_CSV_FORMATS[locale];
  const header = WATER_CSV_COLUMNS.map((column) => texts.headers[column]);
  const lines = [csvLine(header, format.separator)];
  const marks = new Set(view.marks);
  for (let rank = 0; rank < view.count; rank++) {
    const slot = view.lastSlot - (view.count - 1 - rank);
    const cells = [
      csvNumber(slot * HOURS_PER_SLOT, format.decimal),
      ...WATER_HISTORY_SERIES.map((id) => csvNumber(view.series[id][rank], format.decimal)),
      marks.has(rank) ? texts.waterChange : '',
    ];
    lines.push(csvLine(cells, format.separator));
  }
  return lines.join(LINE_END) + LINE_END;
}

/** Nombre écrit au millième avec la marque décimale `decimal` ; vide s'il n'est pas fini. */
function csvNumber(value: number | undefined, decimal: string): string {
  if (value === undefined || !Number.isFinite(value)) {
    return '';
  }
  const rounded = Math.round(value * VALUE_SCALE) / VALUE_SCALE;
  // `+ 0` change -0 en 0 ; au millième, aucune valeur bornée ne s'écrit en notation exposant.
  return String(rounded + 0).replace('.', decimal);
}

/** Ligne de champs séparés par `separator`, chaque champ échappé si besoin. */
function csvLine(cells: readonly string[], separator: string): string {
  return cells.map((cell) => csvField(cell, separator)).join(separator);
}

/**
 * Champ échappé (RFC 4180) : entre guillemets doublés s'il contient le séparateur, un
 * guillemet ou une fin de ligne ; tel quel sinon.
 */
export function csvField(value: string, separator: string): string {
  if (!value.includes(separator) && !/["\r\n]/.test(value)) {
    return value;
  }
  return `"${value.replaceAll('"', '""')}"`;
}

/**
 * Nom du fichier téléchargé : `aqfish-<mot de la langue>-<nom du bac assaini>.csv`. Le nom du
 * bac, choisi par le joueur, perd ses accents et tout caractère hors lettres et chiffres
 * (remplacés par des tirets) ; tronqué, et `bac` / `tank` s'il ne reste rien.
 */
export function waterCsvFileName(tankName: string, locale: Locale): string {
  const slug = tankName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX_FILE_SLUG)
    .replace(/^-+|-+$/g, '');
  const name = slug === '' ? (locale === 'fr' ? 'bac' : 'tank') : slug;
  return `aqfish-${FILE_WORD[locale]}-${name}.csv`;
}
