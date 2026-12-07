import { CYCLE_MIN_FILTER } from './first-tank-path';
import type { PurchaseForecast, ForecastPeak } from './purchase-forecast';
import { FORECAST_DAYS } from './purchase-forecast';
import {
  purchaseLine,
  worstLevel,
  type PurchaseLevel,
  type PurchaseLine,
  type PurchaseOverall,
} from './purchase-line';
import { frenchNumber, publicReference } from './species-sheet';
import {
  joinPurchaseTexts,
  percentText,
  purchaseText,
  sourceText,
  type PurchaseText,
  type PurchaseTextKey,
} from './purchase-text';
import type { WaterQuality } from './water-quality';

/**
 * Résumé lisible des trois mois en accéléré (issue #996, ADR 0209) : une ligne par constat —
 * cycle de l'azote, eau, santé, algues —, chacune avec sa raison chiffrée et sa source ou
 * « approximation de jeu ». Pur : ne fait que lire `PurchaseForecast`.
 */

/** Résumé : niveau d'ensemble et lignes. */
export interface ForecastSummary {
  readonly level: PurchaseOverall;
  readonly lines: readonly PurchaseLine[];
}

/** Couverture d'algues au-delà de laquelle il faut agir. Approximation de jeu. */
export const FORECAST_ALGAE_WARNING = 0.5;
/** Santé sous laquelle le résumé est défavorable. Approximation de jeu. */
export const FORECAST_HEALTH_BAD = 0.5;

const CYCLING_SOURCE = sourceText(publicReference('docs/SOINS.md § 2 (UF/IFAS FA16)'));
const MODEL_SOURCE = purchaseText('source.model', {
  reference: publicReference('docs/ECOSYSTEME.md'),
});

const QUALITY_LEVEL: Readonly<Record<WaterQuality, PurchaseLevel>> = {
  bonne: 'favorable',
  'a-surveiller': 'precautions',
  mauvaise: 'defavorable',
};

/** Clé du nom de chaque état de l'eau, en minuscules (« à surveiller »). */
export const QUALITY_KEYS: Readonly<Record<WaterQuality, PurchaseTextKey>> = {
  bonne: 'quality.bonne',
  'a-surveiller': 'quality.aSurveiller',
  mauvaise: 'quality.mauvaise',
};

function mgValue(value: number): string {
  return frenchNumber(Math.round(value * 100) / 100);
}

function peakText(name: PurchaseTextKey, peak: ForecastPeak): PurchaseText {
  const substance = purchaseText(name);
  return peak.day === 0
    ? purchaseText('peak.zero', { name: substance })
    : purchaseText('peak.value', { name: substance, value: mgValue(peak.value), day: peak.day });
}

function cycleLine(forecast: PurchaseForecast): PurchaseLine {
  const subject = purchaseText('subject.cycle');
  if (forecast.animalsDay === null) {
    const text = purchaseText('cycle.never', { days: FORECAST_DAYS });
    return purchaseLine('cycle-azote', 'defavorable', subject, text, CYCLING_SOURCE);
  }
  const mature =
    forecast.filterMatureDay === null
      ? purchaseText('cycle.notMature', { days: FORECAST_DAYS })
      : purchaseText('cycle.mature', { day: forecast.filterMatureDay });
  const ready = purchaseText('cycle.ready', {
    day: forecast.animalsDay,
    percent: percentText(CYCLE_MIN_FILTER),
  });
  const text = joinPurchaseTexts([purchaseText('cycle.start'), ready, mature], 'join.semicolon');
  return purchaseLine('cycle-azote', 'information', subject, text, CYCLING_SOURCE);
}

function waterLine(forecast: PurchaseForecast): PurchaseLine {
  const peaks = joinPurchaseTexts(
    [
      peakText('substance.ammonia', forecast.ammonia),
      peakText('substance.nitrite', forecast.nitrite),
      peakText('substance.nitrate', forecast.nitrate),
    ],
    'join.comma',
  );
  const watch =
    forecast.firstWatchDay === null
      ? purchaseText('water.good')
      : purchaseText('water.watch', {
          day: forecast.firstWatchDay,
          quality: purchaseText(QUALITY_KEYS[forecast.worstQuality]),
        });
  const final = purchaseText('water.final', {
    days: FORECAST_DAYS,
    quality: purchaseText(QUALITY_KEYS[forecast.finalQuality]),
  });
  const text = purchaseText('water.line', { peaks, watch, final });
  const subject = purchaseText('subject.water');
  return purchaseLine('eau', QUALITY_LEVEL[forecast.worstQuality], subject, text, MODEL_SOURCE);
}

function healthLine(forecast: PurchaseForecast): PurchaseLine {
  const subject = purchaseText('subject.animals');
  const lost = forecast.animalsIn - forecast.animalsLeft;
  const total = forecast.animalsIn;
  if (lost > 0) {
    const text = purchaseText(lost > 1 ? 'health.lost.many' : 'health.lost.one', { lost, total });
    return purchaseLine('sante', 'defavorable', subject, text, MODEL_SOURCE);
  }
  if (forecast.minHealth >= 1) {
    const text = purchaseText('health.good', { total });
    return purchaseLine('sante', 'favorable', subject, text, MODEL_SOURCE);
  }
  const level = forecast.minHealth < FORECAST_HEALTH_BAD ? 'defavorable' : 'precautions';
  const text = purchaseText('health.weak', { percent: percentText(forecast.minHealth) });
  return purchaseLine('sante', level, subject, text, MODEL_SOURCE);
}

function algaeLine(forecast: PurchaseForecast): PurchaseLine {
  const share = percentText(forecast.maxAlgae);
  const subject = purchaseText('subject.algae');
  return forecast.maxAlgae > FORECAST_ALGAE_WARNING
    ? purchaseLine(
        'algues',
        'precautions',
        subject,
        purchaseText('algae.many', { share }),
        purchaseText('source.algae', { reference: publicReference('docs/SOINS.md § 12') }),
      )
    : purchaseLine(
        'algues',
        'information',
        subject,
        purchaseText('algae.few', { share }),
        MODEL_SOURCE,
      );
}

/**
 * Résumé des trois mois de `forecast`. Sans animal arrivé, ni eau, ni santé : seulement le
 * cycle de l'azote et les algues.
 */
export function forecastSummary(forecast: PurchaseForecast): ForecastSummary {
  const withAnimals = forecast.animalsIn > 0;
  const lines = [
    cycleLine(forecast),
    ...(withAnimals ? [waterLine(forecast), healthLine(forecast)] : []),
    algaeLine(forecast),
  ];
  return Object.freeze({ level: worstLevel(lines), lines: Object.freeze(lines) });
}
