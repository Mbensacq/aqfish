import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';

import type { Locale } from '../../core/i18n/i18n';
import { I18n } from '../i18n/i18n';
import { ClassroomScenarioSession } from './classroom-scenario-session';
import { ScenarioReportSheet } from './scenario-report-sheet';
import { scenarioDisplayTexts, type ScenarioStepTexts } from './scenario-display-texts';

/** Concentration en mg/L à deux décimales, avec la virgule en français. */
export function formatMgPerLiter(value: number, locale: Locale): string {
  const text = (Number.isFinite(value) ? value : 0).toFixed(2);
  return locale === 'fr' ? text.replace('.', ',') : text;
}

/** Consigne affichée : ses textes, faite ou non, en cours ou non. */
interface StepLine {
  readonly id: string;
  readonly texts: ScenarioStepTexts;
  readonly done: boolean;
  readonly current: boolean;
}

/**
 * Panneau « Scénario » (#1117, ADR 0214) : la liste des consignes, chacune cochée d'elle-même
 * quand sa condition devient vraie, la consigne en cours détaillée (action, pourquoi, mesure du
 * composé suivi), puis le texte de fin. En bordure gauche, sans voile ni focus imposé, à la
 * place du parcours « Mon premier aquarium » le temps du scénario. Ouvert par un lien dont le
 * scénario n'existe pas (#1119), il affiche seulement le message qui le dit. Sur téléphone (#1126),
 * le détail (action, pourquoi, autres consignes, note) est replié par défaut pour laisser voir le
 * bac ; un bouton le déplie. Sur grand écran, le bouton est masqué et tout est affiché. Une fois
 * le scénario terminé (#1134), « Imprimer le bilan » ouvre le bilan imprimable. Sous la consigne
 * en cours, « Un indice » affiche son indice, qui vient aussi de lui-même après un moment de jeu
 * sans progrès (#1180) ; la liste étant une région `aria-live`, l'indice est annoncé quand il paraît.
 */
@Component({
  selector: 'app-classroom-scenario',
  template: `@if (session.view(); as view) {
      <aside
        class="scenario"
        [class.scenario--folded]="folded()"
        data-classroom-scenario
        [attr.data-scenario]="view.scenario.id"
        [attr.data-step]="view.current?.id ?? 'fin'"
        [attr.data-done]="view.done"
        [attr.aria-label]="t('scenario.region')"
      >
        <h2 class="scenario__title">
          {{ t('scenario.label') }} {{ texts()?.title }}
          <span class="scenario__count">{{ view.done }}/{{ view.scenario.steps.length }}</span>
        </h2>
        <ol class="scenario__steps" [attr.aria-label]="t('scenario.steps')" aria-live="polite">
          @for (line of lines(); track line.id) {
            <li
              class="scenario__step"
              [class.scenario__step--current]="line.current"
              [attr.data-scenario-step]="line.id"
              [attr.data-checked]="line.done"
            >
              <label class="scenario__check">
                <input type="checkbox" disabled [checked]="line.done" />
                {{ line.texts.title }}
              </label>
              @if (line.current) {
                <p class="scenario__action">{{ line.texts.action }}</p>
                <p class="scenario__why">
                  <b>{{ t('scenario.why') }}</b> {{ line.texts.why }}
                </p>
                @if (measureText(); as text) {
                  <p class="scenario__measure" data-scenario-measure>{{ text }}</p>
                }
                @if (session.hintShown()) {
                  <p class="scenario__hint" data-scenario-hint>
                    <b>{{ t('scenario.hintLabel') }}</b> {{ line.texts.hint }}
                  </p>
                } @else {
                  <button
                    type="button"
                    class="scenario__quit scenario__hint-ask"
                    data-scenario-hint-ask
                    (click)="session.showHint()"
                  >
                    {{ t('scenario.hint') }}
                  </button>
                }
              }
            </li>
          }
        </ol>
        @if (!view.current) {
          <p class="scenario__end" data-scenario-end>
            <b>{{ t('scenario.done') }}</b> {{ texts()?.conclusion }}
          </p>
        }
        @if (session.imported()) {
          <p class="scenario__note" data-scenario-imported>{{ t('scenario.import.running') }}</p>
        }
        @if (session.report()) {
          <button
            type="button"
            class="scenario__quit scenario__print"
            data-scenario-print
            (click)="reportOpen.set(true)"
          >
            {{ t('scenario.printReport') }}
          </button>
        }
        <p class="scenario__note">{{ t('scenario.savedTank') }}</p>
        <button
          type="button"
          class="scenario__quit scenario__fold"
          data-scenario-fold
          [attr.aria-expanded]="!folded()"
          (click)="folded.set(!folded())"
        >
          {{ t(folded() ? 'scenario.showDetails' : 'scenario.hideDetails') }}
        </button>
        <button type="button" class="scenario__quit" data-scenario-quit (click)="session.quit()">
          {{ t('scenario.quit') }}
        </button>
      </aside>
      @if (reportOpen() && session.report(); as report) {
        @if (texts(); as sheetTexts) {
          <app-scenario-report-sheet
            [report]="report"
            [texts]="sheetTexts"
            (closed)="reportOpen.set(false)"
          />
        }
      }
    } @else if (session.unknownLinkId(); as id) {
      <aside class="scenario" data-scenario-unknown role="status">
        <p>{{ t('scenario.unknownLink', { id }) }}</p>
        <button
          type="button"
          class="scenario__quit"
          data-scenario-unknown-close
          (click)="session.dismissUnknownLink()"
        >
          {{ t('scenario.unknownLinkClose') }}
        </button>
      </aside>
    }`,
  imports: [ScenarioReportSheet],
  host: { '[class.scenario-host--report]': 'reportOpen()' },
  styleUrl: './classroom-scenario.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassroomScenarioPanel {
  private readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly session = inject(ClassroomScenarioSession);

  /** Détail replié (téléphone seulement : la feuille de style l'ignore sur grand écran). */
  protected readonly folded = signal(true);

  /** Bilan imprimable ouvert (#1134) : seulement une fois le scénario terminé. */
  protected readonly reportOpen = signal(false);

  /**
   * Textes du scénario en cours : du catalogue pour un scénario proposé, du fichier pour un
   * scénario importé (#1194), affichés par interpolation, donc jamais en HTML.
   */
  protected readonly texts = computed(() => {
    const scenario = this.session.view()?.scenario;
    return scenario
      ? scenarioDisplayTexts(scenario, { imported: this.session.imported(), t: this.t })
      : null;
  });

  protected readonly lines = computed<readonly StepLine[]>(() => {
    const view = this.session.view();
    const texts = this.texts();
    if (!view || !texts) {
      return [];
    }
    return view.scenario.steps.map((step, index) => ({
      id: step.id,
      texts: texts.steps[step.id],
      done: index < view.done,
      current: index === view.done,
    }));
  });

  /** Mesure du composé suivi par la consigne en cours, dans la langue de l'interface. */
  protected readonly measureText = computed(() => {
    const measure = this.session.measure();
    if (!measure) {
      return null;
    }
    const locale = this.i18n.locale();
    return this.t('scenario.measure', {
      value: formatMgPerLiter(measure.value, locale),
      target: formatMgPerLiter(measure.target, locale),
    });
  });
}
