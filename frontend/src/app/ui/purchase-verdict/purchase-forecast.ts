import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { plannedWorld } from '../../sim/planned-tank';
import { purchaseForecast } from '../../sim/purchase-forecast';
import { forecastSummary, type ForecastSummary } from '../../sim/purchase-forecast-lines';
import type { PurchasePlan } from '../../sim/purchase-verdict';
import { DEFAULT_SAVE_SETTINGS } from '../../sim/save';
import { createShare } from '../../sim/share-link';
import { I18n } from '../i18n/i18n';
import { purchaseLevelLabel } from '../purchase-texts/purchase-texts';
import { PurchaseLines } from './purchase-lines';

/** Clé d'un plan : le résumé affiché n'est valable que pour le plan qui l'a produit. */
function planKey(plan: PurchasePlan): string {
  return JSON.stringify(plan);
}

/**
 * « Trois mois en accéléré » et « Voir ce bac » du verdict « avant d'acheter » (#996, ADR 0209).
 * Les trois mois tournent au clic (`sim/purchase-forecast.ts`, une fraction de seconde) ; le
 * résumé disparaît dès que le plan change. « Voir ce bac » écrit le bac envisagé dans
 * l'adresse comme un lien partagé (#426, ADR 0105) : le simulateur propose alors de l'importer,
 * sans rien remplacer sans confirmation.
 */
@Component({
  selector: 'app-purchase-forecast',
  template: `<section class="forecast" data-purchase-forecast aria-labelledby="trois-mois-titre">
    <h3 class="forecast__title" id="trois-mois-titre">{{ t('forecast.title') }}</h3>
    <p class="forecast__intro">{{ t('forecast.intro') }}</p>
    <div class="forecast__actions">
      <button type="button" data-purchase-forecast-run (click)="run()">
        {{ t('forecast.run') }}
      </button>
      @if (canView()) {
        <button type="button" data-purchase-view (click)="view()">
          {{ t('forecast.view') }}
        </button>
      }
    </div>
    @if (summary(); as result) {
      <p class="forecast__summary" data-purchase-forecast-summary aria-live="polite">
        {{ t('forecast.summary', { level: levelLabel(result.level) }) }}
      </p>
      <app-purchase-lines [lines]="result.lines" [label]="t('forecast.linesLabel')" />
    }
    @if (notice(); as text) {
      <p class="forecast__notice" data-purchase-view-notice role="status">{{ text }}</p>
    }
  </section>`,
  styleUrl: './purchase-forecast.scss',
  imports: [PurchaseLines],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PurchaseForecastPanel {
  private readonly document = inject(DOCUMENT);
  /** Textes de l'interface (#1009, ADR 0212). */
  protected readonly t = inject(I18n).t;

  /** Bac envisagé. */
  readonly plan = input.required<PurchasePlan>();
  /**
   * « Voir ce bac » proposé. Faux dans le module intégrable (#918, ADR 0211) : le bac s'y ouvre
   * par le lien « Ouvrir dans aqfish », dans un nouvel onglet, pas dans l'`iframe`.
   */
  readonly canView = input(true);
  /** Le bac envisagé est proposé au simulateur (le panneau peut se fermer). */
  readonly viewed = output<void>();

  private readonly result = signal<{ key: string; summary: ForecastSummary } | null>(null);
  /** Message de « Voir ce bac » quand le bac ne tient pas dans un lien. */
  protected readonly notice = signal<string | null>(null);

  /** Résumé du plan affiché, `null` s'il n'a pas été lancé pour ce plan. */
  protected readonly summary = computed(() => {
    const result = this.result();
    return result !== null && result.key === planKey(this.plan()) ? result.summary : null;
  });

  protected levelLabel(level: ForecastSummary['level']): string {
    return purchaseLevelLabel(this.t, level);
  }

  protected run(): void {
    const plan = this.plan();
    this.result.set({ key: planKey(plan), summary: forecastSummary(purchaseForecast(plan)) });
  }

  protected async view(): Promise<void> {
    const win = this.document.defaultView;
    if (win === null) {
      return;
    }
    const base = win.location.href.split('#')[0];
    const outcome = await createShare(base, plannedWorld(this.plan()), DEFAULT_SAVE_SETTINGS);
    if (outcome.kind === 'fichier') {
      this.notice.set(this.t('forecast.tooRich', { reason: outcome.reason }));
      return;
    }
    this.notice.set(null);
    win.location.hash = outcome.url.slice(outcome.url.indexOf('#') + 1);
    this.viewed.emit();
  }
}
