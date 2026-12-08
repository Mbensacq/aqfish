import { hardnessUnit, speciesSheet, type ValueRange } from '../../sim/species-sheet';
import { tankComparison, type TankComparisonRow, type TankFit } from '../../sim/species-care';
import type { SpeciesId } from '../../sim/species';
import { formatTenth } from '../../sim/water-dashboard';
import type { Hardness } from '../../sim/water-hardness';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { rangeIn, sheetNumber } from '../sheet-texts/sheet-texts';

/**
 * Comparaison des besoins d'une espèce avec l'eau du bac dans la langue de l'interface (#1070,
 * ADR 0212) : verdicts de `tankComparison` (`sim/species-care.ts`), textes recomposés avec les
 * clés `careText.*` du catalogue. En français, les textes sont ceux de `sim/` (un test le
 * vérifie). Module sans Angular.
 */

/** Clé de chaque verdict (les clés n'ont pas de tiret). */
const FIT_KEYS = {
  'dans-la-plage': 'careText.fit.inRange',
  limite: 'careText.fit.borderline',
  'hors-plage': 'careText.fit.outOfRange',
} as const satisfies Readonly<Record<TankFit, MessageKey>>;

/** Ligne affichée de la comparaison : celle de `sim/`, nom de plage dans la langue. */
export interface TankComparisonView extends Omit<TankComparisonRow, 'rangeLabel'> {
  readonly rangeLabel: string;
}

/** Valeur du bac, plages et unité de la ligne `parameter` de la fiche de `id`. */
interface Measure {
  readonly value: number;
  readonly preferred: ValueRange;
  readonly unit: string;
  readonly label: string;
  readonly single: boolean;
}

function tenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Écart de `value` à `range` (`gapText`) dans la langue de `t`. */
function gapIn(t: Translate, measure: Measure): string {
  const { value, preferred, unit } = measure;
  if (!Number.isFinite(value)) {
    return t('careText.gap.unknown');
  }
  const range = measure.single ? t('careText.rangeName.single') : t('careText.rangeName.preferred');
  const amountOf = (gap: number): string => {
    const amount = sheetNumber(t, tenth(gap));
    return unit === '' ? amount : `${amount} ${unit}`;
  };
  if (value > preferred.max) {
    return t('careText.gap.above', { amount: amountOf(value - preferred.max), range });
  }
  if (value < preferred.min) {
    return t('careText.gap.below', { amount: amountOf(preferred.min - value), range });
  }
  return t('careText.gap.inside', { range });
}

/** Valeur du bac au dixième, avec le séparateur de la langue, ou « inconnue ». */
function tankValueIn(t: Translate, { value, unit }: Measure): string {
  if (!Number.isFinite(value)) {
    return t('careText.compare.unknown');
  }
  const text = formatTenth(value).replace(',', t('sheetText.decimal'));
  return unit === '' ? text : `${text} ${unit}`;
}

function measureOf(
  t: Translate,
  id: SpeciesId,
  row: TankComparisonRow,
  water: { readonly temperature: number; readonly ph: number; readonly hardness?: Hardness },
): Measure {
  const sheet = speciesSheet(id);
  switch (row.parameter) {
    case 'temperature':
      return {
        value: water.temperature,
        preferred: sheet.temperaturePreferred.value,
        unit: '°C',
        label: t('careText.compare.temperature'),
        single: false,
      };
    case 'ph':
      return {
        value: water.ph,
        preferred: sheet.phPreferred.value,
        unit: '',
        label: t('careText.compare.ph'),
        single: false,
      };
    case 'hardness': {
      const range = sheet.hardness.value;
      return {
        value: water.hardness?.[range.kind] ?? Number.NaN,
        preferred: range,
        unit: hardnessUnit(range),
        label: t(`sheetText.label.hardness.${range.kind}`),
        single: true,
      };
    }
  }
}

/**
 * Comparaison de `id` avec l'eau du bac (`tankComparison`) dans la langue de `t` : mêmes lignes
 * et mêmes verdicts, textes traduits.
 */
export function tankComparisonIn(
  t: Translate,
  id: SpeciesId,
  temperature: number,
  ph: number,
  hardness?: Hardness,
): readonly TankComparisonView[] {
  const water = { temperature, ph, hardness };
  return tankComparison(id, temperature, ph, hardness).map((row) => {
    const measure = measureOf(t, id, row, water);
    return {
      ...row,
      label: measure.label,
      tank: tankValueIn(t, measure),
      preferred: rangeIn(t, measure.preferred, measure.unit),
      rangeLabel: measure.single
        ? t('careText.rangeLabel.single')
        : t('careText.rangeLabel.preferred'),
      fitLabel: t(FIT_KEYS[row.fit]),
      gap: gapIn(t, measure),
    };
  });
}
