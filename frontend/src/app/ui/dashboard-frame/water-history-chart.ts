import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';

import {
  DEFAULT_WATER_SAMPLE,
  type DashboardGaugeId,
  type WaterSample,
} from '../../sim/water-dashboard';
import {
  WATER_HISTORY_CAPACITY,
  toleratedRange,
  type WaterHistoryView,
} from '../../sim/water-history';
import type { PhBands } from '../../sim/water-ph';
import { DEFAULT_WATER_READOUT } from '../../sim/water-quality';
import {
  gaugeNameIn,
  gaugeValueIn,
  shownGaugeValueIn,
  spokenGaugeValueIn,
} from '../gauge-texts/gauge-texts';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n, type Translate } from '../i18n/i18n';
import { downloadWaterCsv } from './water-csv-download';

/** Hauteur de la courbe, en pixels de la grille (largeur : un pixel par relevé). */
export const CURVE_HEIGHT = 24;

/** Écart minimal de l'échelle verticale, pour qu'une eau stable ne dessine pas de faux relief. */
export const CURVE_MIN_SPAN: Readonly<Record<DashboardGaugeId, number>> = {
  temperature: 2,
  ammonia: 0.5,
  nitrite: 0.125,
  nitrate: 5,
  ph: 0.5,
};

/** Une colonne de la courbe, en pixels de la grille. */
export interface CurveColumn {
  readonly x: number;
  readonly y: number;
  readonly height: number;
}

/** Courbe prête à dessiner. Objet de données pur. */
export interface CurveGeometry {
  readonly columns: readonly CurveColumn[];
  readonly marks: readonly number[];
  /** Plage tolérée, rognée à l'échelle ; `null` : hors de l'échelle ou aucune. */
  readonly band: { readonly y: number; readonly height: number } | null;
  readonly min: number;
  readonly max: number;
  /** Valeurs extrêmes de la série ; `null` si elle n'a aucune valeur finie. */
  readonly range: { readonly min: number; readonly max: number } | null;
}

/**
 * Géométrie de la courbe : le relevé le plus récent à droite, un pixel par relevé, échelle
 * calée sur les valeurs (au moins `minSpan`). Une colonne relie sa valeur à la précédente, un
 * trou (valeur non finie) coupe la courbe.
 */
export function curveGeometry(
  values: readonly number[],
  marks: readonly number[],
  band: { readonly min: number; readonly max: number } | null,
  minSpan: number,
): CurveGeometry {
  const finite = values.filter(Number.isFinite);
  if (finite.length === 0) {
    return { columns: [], marks: [], band: null, min: 0, max: 0, range: null };
  }
  const low = Math.min(...finite);
  const high = Math.max(...finite);
  const center = (low + high) / 2;
  const span = Math.max(high - low, minSpan);
  const min = center - span / 2;
  const max = center + span / 2;
  const rowOf = (value: number): number =>
    Math.min(
      CURVE_HEIGHT - 1,
      Math.max(0, Math.round(((max - value) / (max - min)) * (CURVE_HEIGHT - 1))),
    );
  const offset = WATER_HISTORY_CAPACITY - values.length;
  const columns: CurveColumn[] = [];
  let previous: number | null = null;
  values.forEach((value, rank) => {
    if (!Number.isFinite(value)) {
      previous = null;
      return;
    }
    const row = rowOf(value);
    const top = previous === null ? row : Math.min(row, previous);
    const bottom = previous === null ? row : Math.max(row, previous);
    columns.push({ x: offset + rank, y: top, height: bottom - top + 1 });
    previous = row;
  });
  return {
    columns,
    marks: marks.map((rank) => offset + rank),
    band: clippedBand(band, min, max),
    min,
    max,
    range: { min: low, max: high },
  };
}

function clippedBand(
  band: { readonly min: number; readonly max: number } | null,
  min: number,
  max: number,
): CurveGeometry['band'] {
  if (band === null || band.max < min || band.min > max) {
    return null;
  }
  const y = Math.round(((max - Math.min(band.max, max)) / (max - min)) * CURVE_HEIGHT);
  const bottom = Math.round(((max - Math.max(band.min, min)) / (max - min)) * CURVE_HEIGHT);
  return bottom > y ? { y, height: bottom - y } : null;
}

/** « aucun changement d’eau », « 1 changement d’eau », « 3 changements d’eau ». */
function changesText(count: number, t: Translate): string {
  if (count === 0) {
    return t('curve.changes.none');
  }
  return count === 1 ? t('curve.changes.one') : t('curve.changes.many', { count });
}

/**
 * Phrase lue aux lecteurs d'écran : valeur actuelle, extrêmes, changements d'eau, dans la
 * langue de `t` (#1038 ; noms, valeurs et unités des jauges traduits depuis #1091).
 */
export function curveSummary(
  id: DashboardGaugeId,
  current: number,
  geometry: CurveGeometry,
  waterChanges: number,
  t: Translate,
): string {
  const name = gaugeNameIn(t, id);
  if (geometry.range === null) {
    return t('curve.summary.empty', { name });
  }
  return t('curve.summary', {
    name,
    current: spokenGaugeValueIn(t, id, current),
    min: spokenGaugeValueIn(t, id, geometry.range.min),
    max: spokenGaugeValueIn(t, id, geometry.range.max),
    changes: changesText(waterChanges, t),
  });
}

/**
 * Mini-courbe pixel art d'une jauge d'eau sur les dernières 24 h de jeu (issue #511,
 * ADR 0118). La lecture ne repose pas sur la couleur : plage tolérée en motif tramé, valeur
 * actuelle et extrêmes en texte, changements d'eau en traits pleins. Aucune logique de
 * simulation : elle dessine la vue que lui donne l'hôte.
 */
@Component({
  selector: 'app-water-history-chart',
  template: `<section
    class="curve"
    role="group"
    [attr.aria-label]="t('curve.label', { name: name() })"
    tabindex="-1"
    data-water-curve
    [attr.data-gauge]="gauge()"
    [attr.data-points]="geometry().columns.length"
    [attr.data-marks]="geometry().marks.length"
  >
    <p class="curve__head">
      <span class="curve__name">{{ name() }}</span>
      <span class="curve__now" data-water-curve-now>{{ now() }}</span>
    </p>
    <svg
      class="curve__plot"
      role="img"
      [attr.aria-label]="summary()"
      [attr.viewBox]="'0 0 ' + width + ' ' + height"
      preserveAspectRatio="none"
      shape-rendering="crispEdges"
    >
      <defs>
        <pattern id="curve-trame" width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="1" height="1" fill="currentColor" />
          <rect x="1" y="1" width="1" height="1" fill="currentColor" />
        </pattern>
      </defs>
      @if (geometry().band; as band) {
        <rect
          class="curve__band"
          data-water-curve-band
          x="0"
          [attr.y]="band.y"
          [attr.width]="width"
          [attr.height]="band.height"
          fill="url(#curve-trame)"
        />
      }
      @for (x of geometry().marks; track x) {
        <rect
          class="curve__mark"
          data-water-curve-mark
          [attr.x]="x"
          y="0"
          width="1"
          [attr.height]="height"
        />
      }
      @for (column of geometry().columns; track column.x) {
        <rect
          class="curve__line"
          [attr.x]="column.x"
          [attr.y]="column.y"
          width="1"
          [attr.height]="column.height"
        />
      }
    </svg>
    <p class="curve__scale" aria-hidden="true">
      <span>{{ t('curve.start') }}</span>
      <span>{{ extremes() }}</span>
      <span>{{ t('curve.now') }}</span>
    </p>
    <p class="curve__legend" aria-hidden="true">{{ t('curve.legend') }}</p>
    <!-- Export des mesures en CSV (#1116), pour un tableur. -->
    <p class="curve__export">
      <button
        type="button"
        class="curve__button"
        data-water-csv
        [attr.title]="t('curve.exportHint')"
        [disabled]="history() === null"
        (click)="exportCsv()"
      >
        {{ t('curve.export') }}
      </button>
      <span role="status" data-water-csv-status>{{ exportMessage() }}</span>
    </p>
  </section>`,
  styleUrl: './water-history-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WaterHistoryChart {
  private readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);
  protected readonly t = this.i18n.t;
  readonly gauge = input.required<DashboardGaugeId>();
  readonly history = input<WaterHistoryView | null>(null);
  readonly sample = input<WaterSample>(DEFAULT_WATER_SAMPLE);
  readonly bands = input<PhBands>(DEFAULT_WATER_READOUT.phBands);
  /** Nom du bac affiché, repris dans le nom du fichier exporté (#1116). */
  readonly tankName = input('');

  /** Issue du dernier export (gardée par sa clé, traduite à l'affichage) ; `null` : aucun. */
  private readonly exportResult = signal<MessageKey | null>(null);
  protected readonly exportMessage = computed(() => {
    const key = this.exportResult();
    return key === null ? '' : this.t(key);
  });

  protected readonly width = WATER_HISTORY_CAPACITY;
  protected readonly height = CURVE_HEIGHT;

  protected readonly name = computed(() => gaugeNameIn(this.t, this.gauge()));
  protected readonly geometry = computed(() => {
    const id = this.gauge();
    const history = this.history();
    return curveGeometry(
      history?.series[id] ?? [],
      history?.marks ?? [],
      toleratedRange(id, this.sample().environment, this.bands(), this.sample().ambient),
      CURVE_MIN_SPAN[id],
    );
  });
  protected readonly now = computed(() =>
    shownGaugeValueIn(this.t, this.gauge(), this.sample()[this.gauge()]),
  );
  protected readonly extremes = computed(() => {
    const range = this.geometry().range;
    return range === null
      ? this.t('curve.noReading')
      : `min ${gaugeValueIn(this.t, this.gauge(), range.min)} · max ${gaugeValueIn(this.t, this.gauge(), range.max)}`;
  });
  /** Bouton « Exporter les mesures (CSV) » (#1116) : télécharge l'historique affiché. */
  protected exportCsv(): void {
    const view = this.history();
    if (view === null) {
      return;
    }
    const done = downloadWaterCsv(this.document, {
      view,
      tankName: this.tankName(),
      locale: this.i18n.locale(),
      t: this.t,
    });
    this.exportResult.set(done ? 'curve.exported' : 'curve.exportFailed');
  }

  protected readonly summary = computed(() =>
    curveSummary(
      this.gauge(),
      this.sample()[this.gauge()],
      this.geometry(),
      this.geometry().marks.length,
      this.t,
    ),
  );
}
