import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import { I18n } from '../i18n/i18n';

/**
 * Avancement dans le parcours des scénarios (#1179), en tête de la liste du guide du débutant :
 * « n scénarios réussis sur N », une barre de progression (rôle `progressbar`), puis le prochain
 * scénario conseillé, ou le message de fin quand tous sont réussis. Les nombres viennent de
 * `sim/scenario-level.ts` ; ce composant ne fait que les afficher.
 */
@Component({
  selector: 'app-scenario-progress',
  template: `<div
    class="progress"
    data-guide-scenario-progress
    [attr.data-done]="done()"
    [attr.data-total]="total()"
  >
    <p class="progress__text" data-guide-scenario-progress-text>{{ text() }}</p>
    <div
      class="progress__bar"
      role="progressbar"
      aria-valuemin="0"
      [attr.aria-valuemax]="total()"
      [attr.aria-valuenow]="done()"
      [attr.aria-valuetext]="text()"
      [attr.aria-label]="t('guide.scenarios')"
    >
      <span class="progress__fill" [style.width.%]="percent()"></span>
    </div>
    @if (nextTitle(); as title) {
      <p class="progress__next" data-guide-scenario-next-text>
        {{ t('guide.scenarioNextIntro', { title }) }}
      </p>
    } @else {
      <p class="progress__end" data-guide-scenarios-all-done>{{ t('guide.scenariosAllDone') }}</p>
    }
  </div>`,
  styleUrl: './scenario-progress.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScenarioProgress {
  protected readonly t = inject(I18n).t;

  /** Nombre de scénarios réussis. */
  readonly done = input.required<number>();
  /** Nombre de scénarios proposés. */
  readonly total = input.required<number>();
  /** Titre traduit du prochain scénario conseillé ; `null` : tous réussis. */
  readonly nextTitle = input.required<string | null>();

  /** « n scénario(s) réussi(s) sur N », accordé en français (0 et 1 au singulier). */
  protected readonly text = computed(() =>
    this.t(this.done() > 1 ? 'guide.scenarioProgress.many' : 'guide.scenarioProgress.one', {
      done: this.done(),
      total: this.total(),
    }),
  );

  /** Part réussie, en pourcentage borné à [0, 100] (0 si la liste est vide). */
  protected readonly percent = computed(() => {
    const total = this.total();
    if (!(total > 0)) {
      return 0;
    }
    return Math.min(100, Math.max(0, (this.done() / total) * 100));
  });
}
