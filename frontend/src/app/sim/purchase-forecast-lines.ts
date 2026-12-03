import { CYCLE_MIN_FILTER } from './first-tank-path';
import type { PurchaseForecast, ForecastPeak } from './purchase-forecast';
import { FORECAST_DAYS } from './purchase-forecast';
import {
  GAME_APPROXIMATION_LABEL,
  purchaseLine,
  worstLevel,
  type PurchaseLevel,
  type PurchaseLine,
  type PurchaseOverall,
} from './purchase-line';
import { frenchNumber, publicReference } from './species-sheet';
import { WATER_QUALITY_LABELS, type WaterQuality } from './water-quality';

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

const CYCLING_SOURCE = publicReference('docs/SOINS.md § 2 (UF/IFAS FA16)');
const MODEL_SOURCE = publicReference(`${GAME_APPROXIMATION_LABEL} (docs/ECOSYSTEME.md)`);

const QUALITY_LEVEL: Readonly<Record<WaterQuality, PurchaseLevel>> = {
  bonne: 'favorable',
  'a-surveiller': 'precautions',
  mauvaise: 'defavorable',
};

function percent(share: number): string {
  return `${Math.round(share * 100)} %`;
}

function mgText(value: number): string {
  return `${frenchNumber(Math.round(value * 100) / 100)} mg/L`;
}

function peakText(name: string, peak: ForecastPeak): string {
  return peak.day === 0 ? `${name} 0 mg/L` : `${name} ${mgText(peak.value)} (jour ${peak.day})`;
}

function cycleLine(forecast: PurchaseForecast): PurchaseLine {
  if (forecast.animalsDay === null) {
    const text = `jour 1 : mise en eau avec un filtre neuf ; eau toujours pas prête au jour ${FORECAST_DAYS}, aucun animal ajouté`;
    return purchaseLine('cycle-azote', 'defavorable', 'Cycle de l’azote', text, CYCLING_SOURCE);
  }
  const mature =
    forecast.filterMatureDay === null
      ? `filtre pas encore mûr au jour ${FORECAST_DAYS}`
      : `filtre mûr au jour ${forecast.filterMatureDay}`;
  const text = [
    'jour 1 : mise en eau avec un filtre neuf, sans animal',
    `jour ${forecast.animalsDay} : eau prête (ammoniaque et nitrites bas, filtre efficace à ${percent(CYCLE_MIN_FILTER)} au moins), arrivée des animaux`,
    mature,
  ].join(' ; ');
  return purchaseLine('cycle-azote', 'information', 'Cycle de l’azote', text, CYCLING_SOURCE);
}

function waterLine(forecast: PurchaseForecast): PurchaseLine {
  const peaks = [
    peakText('ammoniaque', forecast.ammonia),
    peakText('nitrites', forecast.nitrite),
    peakText('nitrates', forecast.nitrate),
  ].join(', ');
  const watch =
    forecast.firstWatchDay === null
      ? 'eau « bonne » tout du long'
      : `eau plus « bonne » dès le jour ${forecast.firstWatchDay}, pire état « ${WATER_QUALITY_LABELS[forecast.worstQuality].toLowerCase()} »`;
  const final = `état au jour ${FORECAST_DAYS} : « ${WATER_QUALITY_LABELS[forecast.finalQuality].toLowerCase()} »`;
  const text = `pics avec les animaux : ${peaks} ; ${watch} ; ${final}`;
  return purchaseLine('eau', QUALITY_LEVEL[forecast.worstQuality], 'Eau', text, MODEL_SOURCE);
}

function healthLine(forecast: PurchaseForecast): PurchaseLine {
  const lost = forecast.animalsIn - forecast.animalsLeft;
  if (lost > 0) {
    const text = `${lost} animal${lost > 1 ? 'aux' : ''} mort${lost > 1 ? 's' : ''} sur ${forecast.animalsIn}`;
    return purchaseLine('sante', 'defavorable', 'Animaux', text, MODEL_SOURCE);
  }
  if (forecast.minHealth >= 1) {
    const text = `${forecast.animalsIn} sur ${forecast.animalsIn} en bonne santé tout du long`;
    return purchaseLine('sante', 'favorable', 'Animaux', text, MODEL_SOURCE);
  }
  const level = forecast.minHealth < FORECAST_HEALTH_BAD ? 'defavorable' : 'precautions';
  const text = `santé tombée jusqu’à ${percent(forecast.minHealth)} : animaux affaiblis par l’eau`;
  return purchaseLine('sante', level, 'Animaux', text, MODEL_SOURCE);
}

function algaeLine(forecast: PurchaseForecast): PurchaseLine {
  const share = percent(forecast.maxAlgae);
  return forecast.maxAlgae > FORECAST_ALGAE_WARNING
    ? purchaseLine(
        'algues',
        'precautions',
        'Algues',
        `jusqu’à ${share} des vitres : raclette, éclairage plus court, changements d’eau`,
        publicReference(`docs/SOINS.md § 12 (${GAME_APPROXIMATION_LABEL})`),
      )
    : purchaseLine('algues', 'information', 'Algues', `au plus ${share} des vitres`, MODEL_SOURCE);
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
