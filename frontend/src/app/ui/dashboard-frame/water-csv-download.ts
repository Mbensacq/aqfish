import type { Locale } from '../../core/i18n/i18n';
import type { WaterHistoryView } from '../../sim/water-history';
import {
  CSV_BYTE_ORDER_MARK,
  WATER_CSV_COLUMNS,
  waterCsvFileName,
  waterHistoryCsv,
  type WaterCsvColumn,
  type WaterCsvTexts,
} from '../../sim/water-history-csv';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/** Clé du catalogue de l'en-tête de chaque colonne. */
const HEADER_KEYS: Readonly<Record<WaterCsvColumn, MessageKey>> = {
  time: 'waterCsv.time',
  temperature: 'waterCsv.temperature',
  ammonia: 'waterCsv.ammonia',
  nitrite: 'waterCsv.nitrite',
  nitrate: 'waterCsv.nitrate',
  ph: 'waterCsv.ph',
  event: 'waterCsv.event',
};

/** Libellés de l'export dans la langue de `t`. */
export function waterCsvTextsIn(t: Translate): WaterCsvTexts {
  const headers = Object.fromEntries(
    WATER_CSV_COLUMNS.map((column) => [column, t(HEADER_KEYS[column])]),
  ) as Record<WaterCsvColumn, string>; // Toutes les colonnes de `WATER_CSV_COLUMNS` y sont.
  return { headers, waterChange: t('waterCsv.waterChange') };
}

/** Ce que demande un export des mesures. */
export interface WaterCsvRequest {
  readonly view: WaterHistoryView;
  readonly tankName: string;
  readonly locale: Locale;
  readonly t: Translate;
}

/**
 * Télécharge les mesures de l'eau en CSV (#1116), par le même mécanisme que l'export de la
 * sauvegarde (#70) : lien vers un `Blob`, cliqué puis libéré. Le fichier commence par la marque
 * d'ordre des octets, pour qu'un tableur le lise en UTF-8. Renvoie `false` si le document n'a
 * pas de fenêtre ou si la création du fichier échoue.
 */
export function downloadWaterCsv(doc: Document, request: WaterCsvRequest): boolean {
  const win = doc.defaultView;
  if (!win) {
    return false;
  }
  try {
    const text = waterHistoryCsv(request.view, request.locale, waterCsvTextsIn(request.t));
    const blob = new Blob([CSV_BYTE_ORDER_MARK + text], { type: 'text/csv;charset=utf-8' });
    const url = win.URL.createObjectURL(blob);
    const link = doc.createElement('a');
    link.href = url;
    link.download = waterCsvFileName(request.tankName, request.locale);
    link.click();
    win.setTimeout(() => win.URL.revokeObjectURL(url), 0);
    return true;
  } catch {
    return false;
  }
}
