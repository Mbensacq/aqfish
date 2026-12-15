import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

import type { ScenarioRange, ScenarioReport } from '../../sim/scenario-report';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n } from '../i18n/i18n';
import { ScenarioReportChart } from './scenario-report-chart';
import { formatReportNumber } from './scenario-report-format';
import type { ScenarioDisplayTexts } from './scenario-display-texts';

/** Ligne du tableau des pics : libellé et valeur écrite. */
interface PeakRow {
  readonly id: string;
  readonly label: MessageKey;
  readonly value: string;
}

/** Chiffres après la virgule : concentrations et pH au centième, température au dixième. */
const MG_DIGITS = 2;
const CELSIUS_DIGITS = 1;
const PH_DIGITS = 2;

/**
 * Bilan imprimable d'un scénario terminé (#1134, ADR 0214, lot 8) : titre, durée en heures de
 * jeu, consignes réussies, pics mesurés, courbe de la grandeur suivie (#1148) et texte de fin, puis « Imprimer » et « Fermer ». À
 * l'écran, une feuille claire par-dessus le bac ; à l'impression, la feuille globale
 * (`styles.scss`, « Bilan de scénario ») ne garde qu'elle. Rien n'est envoyé : l'impression
 * passe par le navigateur (`window.print`).
 */
@Component({
  selector: 'app-scenario-report-sheet',
  template: `<section
    class="report"
    data-scenario-report
    role="dialog"
    aria-labelledby="scenario-report-title"
    (keydown.escape)="closed.emit()"
  >
    <h1 id="scenario-report-title" class="report__title">
      {{ t('scenario.report.title', { title: texts().title }) }}
    </h1>
    <p class="report__meta" data-scenario-report-duration>
      {{ t('scenario.report.duration', { hours: hours() }) }}
    </p>
    <h2 class="report__section">{{ t('scenario.report.steps') }}</h2>
    <ol class="report__steps">
      @for (step of report().steps; track step) {
        <li data-scenario-report-step>{{ texts().steps[step].title }}</li>
      }
    </ol>
    <h2 class="report__section">{{ t('scenario.report.peaks') }}</h2>
    <table class="report__peaks">
      <thead>
        <tr>
          <th scope="col">{{ t('scenario.report.measure') }}</th>
          <th scope="col">{{ t('scenario.report.value') }}</th>
        </tr>
      </thead>
      <tbody>
        @for (row of rows(); track row.id) {
          <tr [attr.data-scenario-report-peak]="row.id">
            <th scope="row">{{ t(row.label) }}</th>
            <td>{{ row.value }}</td>
          </tr>
        }
      </tbody>
    </table>
    <h2 class="report__section">{{ t('scenario.report.curve') }}</h2>
    <app-scenario-report-chart [curve]="report().curve" [endHours]="report().gameHours" />
    <h2 class="report__section">{{ t('scenario.report.conclusion') }}</h2>
    <p class="report__conclusion">{{ texts().conclusion }}</p>
    <p class="report__privacy">{{ t('scenario.report.privacy') }}</p>
    <div class="report__actions">
      <button #print type="button" data-scenario-report-print (click)="printPage()">
        {{ t('scenario.report.print') }}
      </button>
      <button type="button" data-scenario-report-close (click)="closed.emit()">
        {{ t('scenario.report.close') }}
      </button>
    </div>
  </section>`,
  imports: [ScenarioReportChart],
  styleUrl: './scenario-report-sheet.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScenarioReportSheet {
  private readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);
  protected readonly t = this.i18n.t;

  /** Bilan affiché (scénario terminé). */
  readonly report = input.required<ScenarioReport>();
  /** Textes du scénario, du catalogue ou du fichier importé (#1194). */
  readonly texts = input.required<ScenarioDisplayTexts>();
  /** « Fermer » ou Échap. */
  readonly closed = output<void>();

  private readonly printButton = viewChild<ElementRef<HTMLButtonElement>>('print');

  /** Heures de jeu au dixième, sans « ,0 » pour un nombre rond. */
  protected readonly hours = computed(() => {
    const tenths = Math.round(this.report().gameHours * 10) / 10;
    return formatReportNumber(tenths, Number.isInteger(tenths) ? 0 : 1, this.i18n.locale());
  });

  protected readonly rows = computed<readonly PeakRow[]>(() => {
    const { peaks } = this.report();
    const locale = this.i18n.locale();
    const mg = (value: number) =>
      this.t('scenario.report.mgPerLiter', {
        value: formatReportNumber(value, MG_DIGITS, locale),
      });
    const range = (span: ScenarioRange, digits: number, unit: (text: string) => string) => {
      const min = unit(formatReportNumber(span.min, digits, locale));
      const max = unit(formatReportNumber(span.max, digits, locale));
      return min === max ? min : this.t('scenario.report.range', { min, max });
    };
    const celsius = (value: string) => this.t('scenario.report.celsius', { value });
    return [
      { id: 'ammonia', label: 'scenario.report.ammonia', value: mg(peaks.compounds.ammonia) },
      { id: 'nitrite', label: 'scenario.report.nitrite', value: mg(peaks.compounds.nitrite) },
      { id: 'nitrate', label: 'scenario.report.nitrate', value: mg(peaks.compounds.nitrate) },
      {
        id: 'temperature',
        label: 'scenario.report.temperature',
        value: range(peaks.temperature, CELSIUS_DIGITS, celsius),
      },
      { id: 'ph', label: 'scenario.report.ph', value: range(peaks.ph, PH_DIGITS, (v) => v) },
    ];
  });

  constructor() {
    afterNextRender(() => this.printButton()?.nativeElement.focus());
  }

  /** Ouvre la boîte d'impression du navigateur ; aucune requête réseau. */
  protected printPage(): void {
    this.document.defaultView?.print();
  }
}
