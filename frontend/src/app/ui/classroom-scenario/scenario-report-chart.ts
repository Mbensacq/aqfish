import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import type { ScenarioCurve, ScenarioCurveSeries } from '../../sim/scenario-curve';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n } from '../i18n/i18n';
import {
  REPORT_CHART_HEIGHT,
  REPORT_CHART_PLOT,
  REPORT_CHART_WIDTH,
  reportChart,
} from './scenario-report-chart-geometry';
import { formatReportNumber } from './scenario-report-format';

/** Nom de la grandeur, avec son unité. */
const SERIES_LABELS: Readonly<Record<ScenarioCurveSeries, MessageKey>> = {
  ammonia: 'scenario.report.curve.ammonia',
  nitrite: 'scenario.report.curve.nitrite',
  nitrate: 'scenario.report.curve.nitrate',
  temperature: 'scenario.report.curve.temperature',
  ph: 'scenario.report.curve.ph',
};

/** Chiffres après la virgule des valeurs écrites aux axes. */
const SERIES_DIGITS: Readonly<Record<ScenarioCurveSeries, number>> = {
  ammonia: 2,
  nitrite: 2,
  nitrate: 1,
  temperature: 1,
  ph: 2,
};

/** Côté d'une marque de relevé, en unités du `viewBox`. */
const MARK_SIZE = 6;

/**
 * Courbe de l'eau du bilan de scénario (#1148) : la grandeur suivie par le scénario, du départ à
 * la fin, en SVG tracé par le code. Lisible en noir et blanc : trait plein, relevés marqués de
 * carrés ouverts, valeurs écrites aux deux axes, filets de graduation en pointillés.
 */
@Component({
  selector: 'app-scenario-report-chart',
  template: `<figure class="chart" data-scenario-report-curve [attr.data-series]="curve().series">
    <figcaption class="chart__caption">{{ t(label()) }}</figcaption>
    @if (chart(); as chart) {
      <svg
        class="chart__svg"
        role="img"
        [attr.viewBox]="viewBox"
        [attr.aria-label]="summary()"
        preserveAspectRatio="xMidYMid meet"
      >
        @for (tick of ticks().y; track $index) {
          <line
            class="chart__grid"
            [attr.x1]="plot.left"
            [attr.x2]="plot.right"
            [attr.y1]="tick.position"
            [attr.y2]="tick.position"
          />
          <text
            class="chart__value"
            data-scenario-report-curve-y
            [attr.x]="plot.left - 8"
            [attr.y]="tick.position"
            text-anchor="end"
            dominant-baseline="middle"
          >
            {{ tick.text }}
          </text>
        }
        <line
          class="chart__axis"
          [attr.x1]="plot.left"
          [attr.x2]="plot.left"
          [attr.y1]="plot.top"
          [attr.y2]="plot.bottom"
        />
        <line
          class="chart__axis"
          [attr.x1]="plot.left"
          [attr.x2]="plot.right"
          [attr.y1]="plot.bottom"
          [attr.y2]="plot.bottom"
        />
        @for (tick of ticks().x; track $index) {
          <text
            class="chart__value"
            data-scenario-report-curve-x
            [attr.x]="tick.position"
            [attr.y]="plot.bottom + 20"
            [attr.text-anchor]="$first ? 'start' : 'end'"
          >
            {{ tick.text }}
          </text>
        }
        @if (chart.path) {
          <path class="chart__line" [attr.d]="chart.path" />
        }
        @for (point of chart.points; track $index) {
          <rect
            class="chart__mark"
            data-scenario-report-curve-mark
            [attr.x]="point.x - markHalf"
            [attr.y]="point.y - markHalf"
            [attr.width]="markSize"
            [attr.height]="markSize"
          />
        }
      </svg>
      <p class="chart__axis-label">{{ t('scenario.report.curve.axis') }}</p>
    } @else {
      <p class="chart__empty" data-scenario-report-curve-empty>
        {{ t('scenario.report.curve.empty') }}
      </p>
    }
  </figure>`,
  styleUrl: './scenario-report-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScenarioReportChart {
  private readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;

  /** Courbe du bilan. */
  readonly curve = input.required<ScenarioCurve>();
  /** Durée du scénario, en heures de jeu : fin de l'axe des heures. */
  readonly endHours = input.required<number>();

  protected readonly viewBox = `0 0 ${REPORT_CHART_WIDTH} ${REPORT_CHART_HEIGHT}`;
  protected readonly plot = REPORT_CHART_PLOT;
  protected readonly markSize = MARK_SIZE;
  protected readonly markHalf = MARK_SIZE / 2;

  protected readonly chart = computed(() => reportChart(this.curve(), this.endHours()));
  protected readonly label = computed(() => SERIES_LABELS[this.curve().series]);
  protected readonly digits = computed(() => SERIES_DIGITS[this.curve().series]);

  /** Graduations des deux axes, avec leur valeur écrite dans la langue de l'interface. */
  protected readonly ticks = computed(() => {
    const chart = this.chart();
    const digits = this.digits();
    return {
      y: (chart?.yTicks ?? []).map((tick) => ({
        position: tick.position,
        text: this.number(tick.value, digits),
      })),
      x: (chart?.xTicks ?? []).map((tick) => ({
        position: tick.position,
        text: this.t('scenario.report.curve.hours', { hours: this.hours(tick.value) }),
      })),
    };
  });

  /** Phrase lue aux lecteurs d'écran : grandeur, durée, plus petite et plus grande valeur. */
  protected readonly summary = computed(() => {
    const chart = this.chart();
    if (!chart) {
      return '';
    }
    const digits = this.digits();
    return this.t('scenario.report.curve.summary', {
      measure: this.t(this.label()),
      hours: this.hours(chart.xTicks[chart.xTicks.length - 1]!.value),
      min: this.number(chart.range.min, digits),
      max: this.number(chart.range.max, digits),
    });
  });

  /** Heures de jeu au dixième, sans « ,0 » pour un nombre rond. */
  private hours(value: number): string {
    const tenths = Math.round(value * 10) / 10;
    return this.number(tenths, Number.isInteger(tenths) ? 0 : 1);
  }

  private number(value: number, digits: number): string {
    return formatReportNumber(value, digits, this.i18n.locale());
  }
}
