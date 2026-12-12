import type { ScenarioCurve, ScenarioCurveSeries } from '../../sim/scenario-curve';

/**
 * Géométrie du graphique du bilan de scénario (#1148) : la courbe de la grandeur suivie, tracée
 * en SVG par le code, sans bibliothèque ni image. Fonctions pures, en unités du `viewBox`.
 */

/** Taille du `viewBox`. */
export const REPORT_CHART_WIDTH = 560;
export const REPORT_CHART_HEIGHT = 200;

/** Zone tracée : marge à gauche pour les valeurs, en bas pour les heures. */
export const REPORT_CHART_PLOT = { left: 72, right: 548, top: 10, bottom: 168 } as const;

/** Écart minimal de l'échelle verticale : une eau stable ne dessine pas de faux relief. */
export const REPORT_CHART_MIN_SPAN: Readonly<Record<ScenarioCurveSeries, number>> = {
  ammonia: 0.1,
  nitrite: 0.05,
  nitrate: 5,
  temperature: 2,
  ph: 0.5,
};

/** Durée minimale de l'axe des heures (scénario fini au départ). */
const MIN_HOURS = 1;

/** Les concentrations partent de zéro ; température et pH se centrent sur leurs valeurs. */
function startsAtZero(series: ScenarioCurveSeries): boolean {
  return series !== 'temperature' && series !== 'ph';
}

/** Point tracé, en unités du `viewBox`. */
export interface ReportChartPoint {
  readonly x: number;
  readonly y: number;
}

/** Graduation : position sur son axe et valeur écrite à côté. */
export interface ReportChartTick {
  readonly position: number;
  readonly value: number;
}

/** Graphique prêt à dessiner. */
export interface ReportChart {
  /** Marques des relevés. */
  readonly points: readonly ReportChartPoint[];
  /** Tracé SVG qui relie les relevés ; vide sous deux relevés. */
  readonly path: string;
  /** Graduations verticales : bas, milieu, haut de l'échelle. */
  readonly yTicks: readonly ReportChartTick[];
  /** Graduations horizontales, en heures de jeu : départ et fin. */
  readonly xTicks: readonly ReportChartTick[];
  /** Plus petite et plus grande valeur relevée. */
  readonly range: { readonly min: number; readonly max: number };
}

/** Coordonnée arrondie au dixième : un tracé court, sans flottants bruyants. */
function round(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Échelle verticale de `values` (non vide) pour `series`. */
function valueScale(
  series: ScenarioCurveSeries,
  values: readonly number[],
): { readonly min: number; readonly max: number } {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const span = REPORT_CHART_MIN_SPAN[series];
  if (startsAtZero(series) && low >= 0) {
    return { min: 0, max: Math.max(high, span) };
  }
  const center = (low + high) / 2;
  const half = Math.max(high - low, span) / 2;
  return { min: center - half, max: center + half };
}

/**
 * Graphique de `curve` sur un axe des heures de 0 à `endHours` (durée du scénario, au moins le
 * dernier relevé) ; `null` si la courbe n'a aucun relevé.
 */
export function reportChart(curve: ScenarioCurve, endHours: number): ReportChart | null {
  const { points } = curve;
  if (points.length === 0) {
    return null;
  }
  const values = points.map((point) => point.value);
  const scale = valueScale(curve.series, values);
  const lastHours = points[points.length - 1]!.hours;
  const hours = Math.max(Number.isFinite(endHours) ? endHours : 0, lastHours, MIN_HOURS);
  const { left, right, top, bottom } = REPORT_CHART_PLOT;
  const xOf = (h: number) => round(left + (h / hours) * (right - left));
  const yOf = (v: number) =>
    round(bottom - ((v - scale.min) / (scale.max - scale.min)) * (bottom - top));
  const drawn = points.map((point) => ({ x: xOf(point.hours), y: yOf(point.value) }));
  const middle = (scale.min + scale.max) / 2;
  return {
    points: drawn,
    path:
      drawn.length < 2
        ? ''
        : drawn.map((point, rank) => `${rank === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join(' '),
    yTicks: [scale.min, middle, scale.max].map((value) => ({ position: yOf(value), value })),
    xTicks: [
      { position: xOf(0), value: 0 },
      { position: xOf(hours), value: hours },
    ],
    range: { min: Math.min(...values), max: Math.max(...values) },
  };
}
