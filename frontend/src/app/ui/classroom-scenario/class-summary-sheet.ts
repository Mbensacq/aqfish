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

import type { Locale } from '../../core/i18n/i18n';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n } from '../i18n/i18n';
import { isIsoDate, type ClassSummaryRow, type ClassSummaryStatus } from './class-summary';
import { onSheetKeydown } from './sheet-dialog-keys';

/** Ligne du bilan de la classe, avec le titre traduit du scénario. */
export interface ClassSummaryLine extends ClassSummaryRow {
  readonly title: string;
}

/** Libellé de chaque statut. */
const STATUS_KEYS: Readonly<Record<ClassSummaryStatus, MessageKey>> = {
  'non-commence': 'scenario.class.status.todo',
  'en-cours': 'scenario.class.status.running',
  termine: 'scenario.class.status.done',
};

/** Date `AAAA-MM-JJ` écrite en toutes lettres dans la langue ; invalide : `null`. */
export function formatClassDate(date: string | null, locale: Locale): string | null {
  if (!isIsoDate(date)) {
    return null;
  }
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Ligne affichée : textes prêts, statut gardé pour les attributs de test. */
interface SheetRow {
  readonly id: string;
  readonly status: ClassSummaryStatus;
  readonly title: string;
  readonly statusText: string;
  readonly date: string;
  readonly hints: string;
}

/**
 * Bilan de la classe (#1212) : tous les scénarios proposés, avec leur statut (non commencé, en
 * cours, terminé), la date de fin et les indices affichés, tirés de ce que ce navigateur a noté
 * (`ScenarioCompletions`). Même feuille et même règle d'impression que la fiche de l'enseignant
 * (`data-scenario-report`) : à l'impression, seul le bilan reste. Les titres sont insérés par
 * interpolation, donc en texte, jamais en HTML.
 *
 * Ouvert depuis le guide, qu'il recouvre : dialogue modal, Tab tourne entre ses deux boutons,
 * Échap ferme sans fermer le guide, et aucune touche ne va aux raccourcis de l'application.
 */
@Component({
  selector: 'app-class-summary-sheet',
  template: `<section
    class="report"
    data-scenario-report
    data-class-summary
    role="dialog"
    aria-modal="true"
    aria-labelledby="class-summary-title"
    (keydown)="onKeydown($event)"
  >
    <h1 id="class-summary-title" class="report__title">{{ t('scenario.class.title') }}</h1>
    <p class="report__meta" data-class-summary-meta>{{ meta() }}</p>
    <table class="report__peaks report__class">
      <thead>
        <tr>
          <th scope="col">{{ t('scenario.class.scenario') }}</th>
          <th scope="col">{{ t('scenario.class.status') }}</th>
          <th scope="col">{{ t('scenario.class.date') }}</th>
          <th scope="col">{{ t('scenario.class.hints') }}</th>
        </tr>
      </thead>
      <tbody>
        @for (row of rows(); track row.id) {
          <tr [attr.data-class-summary-row]="row.id" [attr.data-status]="row.status">
            <th scope="row">{{ row.title }}</th>
            <td>{{ row.statusText }}</td>
            <td>{{ row.date }}</td>
            <td>{{ row.hints }}</td>
          </tr>
        }
      </tbody>
    </table>
    <p class="report__privacy">{{ t('scenario.class.privacy') }}</p>
    <div class="report__actions">
      <button #print type="button" data-class-summary-print (click)="printPage()">
        {{ t('scenario.report.print') }}
      </button>
      <button #close type="button" data-class-summary-close (click)="closed.emit()">
        {{ t('scenario.report.close') }}
      </button>
    </div>
  </section>`,
  styleUrls: ['./scenario-report-sheet.scss', './class-summary-sheet.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassSummarySheet {
  private readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);
  protected readonly t = this.i18n.t;

  /** Une ligne par scénario proposé (`classSummary`), titres traduits. */
  readonly lines = input.required<readonly ClassSummaryLine[]>();
  /** « Fermer » ou Échap. */
  readonly closed = output<void>();

  private readonly printButton = viewChild<ElementRef<HTMLButtonElement>>('print');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('close');

  /** « Scénarios terminés : n sur N ». */
  protected readonly meta = computed(() => {
    const lines = this.lines();
    return this.t('scenario.class.meta', {
      done: lines.filter((line) => line.status === 'termine').length,
      total: lines.length,
    });
  });

  protected readonly rows = computed<readonly SheetRow[]>(() => {
    const locale = this.i18n.locale();
    const missing = this.t('scenario.class.missing');
    return this.lines().map((line) => {
      // Terminé sans détail (réussi avant #1212) : « non noté » ; sinon case vide.
      const absent = line.status === 'termine' ? missing : '';
      return {
        id: line.id,
        status: line.status,
        title: line.title,
        statusText: this.t(STATUS_KEYS[line.status]),
        date: formatClassDate(line.date, locale) ?? absent,
        hints: line.hints === null ? absent : String(line.hints),
      };
    });
  });

  constructor() {
    // Sans défilement : le bilan, plus haut que l'écran, s'ouvre sur son titre.
    afterNextRender(() => this.printButton()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Ouvre la boîte d'impression du navigateur ; aucune requête réseau. */
  protected printPage(): void {
    this.document.defaultView?.print();
  }

  /** Dialogue modal posé sur le guide : Échap ferme, Tab tourne entre les deux boutons. */
  protected onKeydown(event: KeyboardEvent): void {
    onSheetKeydown(event, {
      first: this.printButton()?.nativeElement,
      last: this.closeButton()?.nativeElement,
      active: this.document.activeElement,
      close: () => this.closed.emit(),
    });
  }
}
