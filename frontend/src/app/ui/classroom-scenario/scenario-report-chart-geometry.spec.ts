import { describe, expect, it } from 'vitest';

import type { ScenarioCurve, ScenarioCurvePoint } from '../../sim/scenario-curve';
import {
  REPORT_CHART_MIN_SPAN,
  REPORT_CHART_PLOT,
  reportChart,
} from './scenario-report-chart-geometry';

const { left, right, top, bottom } = REPORT_CHART_PLOT;

function curve(
  series: ScenarioCurve['series'],
  points: readonly ScenarioCurvePoint[],
): ScenarioCurve {
  return { series, intervalHours: 0.25, points };
}

describe('graphique du bilan de scénario (#1148)', () => {
  it('historique vide : aucun graphique', () => {
    expect(reportChart(curve('ammonia', []), 12)).toBeNull();
  });

  it('un seul point : une marque, aucun trait, axe des heures d’au moins une heure', () => {
    const chart = reportChart(curve('nitrate', [{ hours: 0, value: 10 }]), 0)!;
    expect(chart.points).toEqual([{ x: left, y: top }]);
    expect(chart.path).toBe('');
    expect(chart.xTicks).toEqual([
      { position: left, value: 0 },
      { position: right, value: 1 },
    ]);
    expect(chart.yTicks.map((tick) => tick.value)).toEqual([0, 5, 10]);
    expect(chart.range).toEqual({ min: 10, max: 10 });
  });

  it('trace les relevés de gauche à droite, du départ à la fin du scénario', () => {
    const chart = reportChart(
      curve('ammonia', [
        { hours: 0, value: 0 },
        { hours: 5, value: 0.2 },
        { hours: 10, value: 0.1 },
      ]),
      20,
    )!;
    const middleX = left + (right - left) / 4;
    expect(chart.points.map((point) => point.x)).toEqual([
      left,
      Math.round(middleX * 10) / 10,
      Math.round((left + (right - left) / 2) * 10) / 10,
    ]);
    expect(chart.points[0]!.y).toBe(bottom);
    expect(chart.points[1]!.y).toBe(top);
    expect(chart.points[2]!.y).toBe((top + bottom) / 2);
    expect(chart.path).toBe(
      `M${left} ${bottom} L${chart.points[1]!.x} ${top} L${chart.points[2]!.x} ${chart.points[2]!.y}`,
    );
    expect(chart.xTicks.map((tick) => tick.value)).toEqual([0, 20]);
    expect(chart.yTicks).toEqual([
      { position: bottom, value: 0 },
      { position: (top + bottom) / 2, value: 0.1 },
      { position: top, value: 0.2 },
    ]);
  });

  it('allonge l’axe des heures jusqu’au dernier relevé si la durée est plus courte ou non finie', () => {
    const points = [
      { hours: 0, value: 0.01 },
      { hours: 8, value: 0.02 },
    ];
    expect(reportChart(curve('ammonia', points), 3)!.xTicks[1]!.value).toBe(8);
    expect(reportChart(curve('ammonia', points), Number.NaN)!.xTicks[1]!.value).toBe(8);
    expect(reportChart(curve('ammonia', points), 8)!.points[1]!.x).toBe(right);
  });

  it('concentrations : échelle depuis zéro, d’au moins l’écart minimal', () => {
    const chart = reportChart(
      curve('nitrite', [
        { hours: 0, value: 0.01 },
        { hours: 1, value: 0.02 },
      ]),
      1,
    )!;
    expect(chart.yTicks[0]!.value).toBe(0);
    expect(chart.yTicks[2]!.value).toBe(REPORT_CHART_MIN_SPAN.nitrite);
  });

  it('température et pH : échelle centrée sur les valeurs, d’au moins l’écart minimal', () => {
    const flat = reportChart(
      curve('temperature', [
        { hours: 0, value: 25 },
        { hours: 1, value: 25 },
      ]),
      1,
    )!;
    expect(flat.yTicks.map((tick) => tick.value)).toEqual([24, 25, 26]);
    expect(flat.points.every((point) => point.y === (top + bottom) / 2)).toBe(true);
    const ph = reportChart(
      curve('ph', [
        { hours: 0, value: 6 },
        { hours: 2, value: 7 },
      ]),
      2,
    )!;
    expect(ph.yTicks.map((tick) => tick.value)).toEqual([6, 6.5, 7]);
    expect(ph.points.map((point) => point.y)).toEqual([bottom, top]);
  });

  it('garde toutes les marques dans la zone tracée', () => {
    const points = Array.from({ length: 48 }, (_, rank) => ({
      hours: rank * 2,
      value: 20 + Math.sin(rank) * 5,
    }));
    const chart = reportChart(curve('temperature', points), 100)!;
    expect(chart.points).toHaveLength(48);
    for (const point of chart.points) {
      expect(point.x).toBeGreaterThanOrEqual(left);
      expect(point.x).toBeLessThanOrEqual(right);
      expect(point.y).toBeGreaterThanOrEqual(top);
      expect(point.y).toBeLessThanOrEqual(bottom);
    }
  });
});
