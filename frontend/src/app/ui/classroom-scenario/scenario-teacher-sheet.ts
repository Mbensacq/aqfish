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

import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { I18n } from '../i18n/i18n';
import { expectedValueText } from './scenario-condition-text';
import { SCENARIO_KEYS, SCENARIO_LEVEL_KEYS, type ScenarioStepKeys } from './scenario-texts';

/** Objectif de la fiche : clés des textes de la consigne et valeur attendue écrite. */
interface TeacherObjective {
  readonly id: string;
  readonly keys: ScenarioStepKeys;
  readonly expected: string;
}

/**
 * Fiche de l'enseignant d'un scénario (#1146, ADR 0214) : but, niveau et durée estimée, puis
 * chaque consigne (action, « Pourquoi ? », valeur attendue) et la réponse attendue. Tout vient
 * des données du scénario (`sim/`), traduites par `SCENARIO_KEYS`. Même feuille que le bilan
 * (`scenario-report-sheet.scss`) et même règle d'impression (`styles.scss`, « Bilan de
 * scénario », par `data-scenario-report`) : à l'impression, seule la fiche reste.
 *
 * Ouverte depuis la liste des scénarios du guide, qu'elle recouvre : dialogue modal, Tab tourne
 * entre ses deux boutons, Échap ferme sans fermer le guide, et aucune touche ne va aux
 * raccourcis de l'application.
 */
@Component({
  selector: 'app-scenario-teacher-sheet',
  template: `<section
    class="report"
    data-scenario-report
    [attr.data-teacher-sheet]="scenario().id"
    role="dialog"
    aria-modal="true"
    aria-labelledby="scenario-teacher-title"
    (keydown)="onKeydown($event)"
  >
    <h1 id="scenario-teacher-title" class="report__title">
      {{ t('scenario.teacher.title', { title: t(keys().title) }) }}
    </h1>
    <p class="report__meta" data-teacher-sheet-meta>{{ meta() }}</p>
    <h2 class="report__section">{{ t('scenario.teacher.goal') }}</h2>
    <p class="report__conclusion" data-teacher-sheet-goal>{{ t(keys().goal) }}</p>
    <h2 class="report__section">{{ t('scenario.teacher.steps') }}</h2>
    <ol class="report__steps">
      @for (objective of objectives(); track objective.id) {
        <li class="report__objective" [attr.data-teacher-sheet-step]="objective.id">
          <p class="report__objective-title">{{ t(objective.keys.title) }}</p>
          <p>
            <b>{{ t('scenario.teacher.action') }}</b> {{ t(objective.keys.action) }}
          </p>
          <p>
            <b>{{ t('scenario.teacher.why') }}</b> {{ t(objective.keys.why) }}
          </p>
          <p data-teacher-sheet-expected>
            <b>{{ t('scenario.teacher.expected') }}</b> {{ objective.expected }}
          </p>
        </li>
      }
    </ol>
    <h2 class="report__section">{{ t('scenario.teacher.answer') }}</h2>
    <p class="report__conclusion" data-teacher-sheet-answer>{{ t(keys().conclusion) }}</p>
    <p class="report__privacy">{{ t('scenario.teacher.privacy') }}</p>
    <div class="report__actions">
      <button #print type="button" data-teacher-sheet-print (click)="printPage()">
        {{ t('scenario.report.print') }}
      </button>
      <button #close type="button" data-teacher-sheet-close (click)="closed.emit()">
        {{ t('scenario.report.close') }}
      </button>
    </div>
  </section>`,
  styleUrl: './scenario-report-sheet.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScenarioTeacherSheet {
  private readonly i18n = inject(I18n);
  private readonly document = inject(DOCUMENT);
  protected readonly t = this.i18n.t;

  /** Scénario décrit. */
  readonly scenario = input.required<ClassroomScenario>();
  /** « Fermer » ou Échap. */
  readonly closed = output<void>();

  private readonly printButton = viewChild<ElementRef<HTMLButtonElement>>('print');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('close');

  protected readonly keys = computed(() => SCENARIO_KEYS[this.scenario().id]);

  /** Niveau et durée estimée, comme dans la liste du guide (#1147). */
  protected readonly meta = computed(() => {
    const scenario = this.scenario();
    return this.t('guide.scenarioMeta', {
      level: this.t(SCENARIO_LEVEL_KEYS[scenario.level]),
      minutes: scenario.durationMinutes,
    });
  });

  protected readonly objectives = computed<readonly TeacherObjective[]>(() => {
    const keys = this.keys();
    const locale = this.i18n.locale();
    return this.scenario().steps.map((step) => ({
      id: step.id,
      keys: keys.steps[step.id],
      expected: expectedValueText(this.t, step.condition, locale),
    }));
  });

  constructor() {
    // Sans défilement : la fiche, plus haute que l'écran, s'ouvre sur son titre.
    afterNextRender(() => this.printButton()?.nativeElement.focus({ preventScroll: true }));
  }

  /** Ouvre la boîte d'impression du navigateur ; aucune requête réseau. */
  protected printPage(): void {
    this.document.defaultView?.print();
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Dialogue modal posé sur le guide : ni le guide ni les raccourcis ne reçoivent la touche.
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closed.emit();
    } else if (event.key === 'Tab') {
      this.trapTab(event);
    }
  }

  /** Tab et Maj+Tab tournent entre « Imprimer » et « Fermer », seuls éléments du dialogue. */
  private trapTab(event: KeyboardEvent): void {
    const first = this.printButton()?.nativeElement;
    const last = this.closeButton()?.nativeElement;
    const active = this.document.activeElement;
    if (event.shiftKey && active !== last) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && active !== first) {
      event.preventDefault();
      first?.focus();
    }
  }
}
