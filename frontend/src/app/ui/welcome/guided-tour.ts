import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
} from '@angular/core';

import { I18n } from '../i18n/i18n';
import { TOUR_TIPS } from './tour-tips';
import { WelcomeState } from './welcome-state';

/**
 * Prise en main en trois bulles (#917, ADR 0210) : tourner la caméra, toucher un animal, ouvrir
 * les réglages. Une bulle à la fois, non modale et sans voile : le bac reste manipulable
 * pendant qu'on la lit. « Suivant » avance, « Passer » ou Échap (focus dans la bulle) la
 * referment pour de bon ; « Revoir la prise en main », dans « Commandes », la rouvre. Le focus
 * va à la bulle à chaque étape, pour la passer au clavier. Aucune animation (mouvements réduits
 * respectés d'office).
 */
@Component({
  selector: 'app-guided-tour',
  template: `@if (current(); as step) {
    <section
      class="tour"
      data-guided-tour
      [attr.data-tour-tip]="step.tip.id"
      aria-labelledby="prise-en-main-titre"
      tabindex="-1"
      (keydown.escape)="onEscape($event)"
    >
      <p class="tour__count">
        {{ t('tour.count', { number: step.number, total: step.total }) }}
      </p>
      <h2 class="tour__title" id="prise-en-main-titre">{{ t(step.tip.title) }}</h2>
      <p class="tour__text">{{ t(step.tip.text) }}</p>
      <div class="tour__actions">
        <button type="button" class="tour__button" data-tour-skip (click)="state.skip()">
          {{ t('tour.skip') }}
        </button>
        <button
          type="button"
          class="tour__button tour__button--main"
          data-tour-next
          (click)="state.next()"
        >
          {{ t(step.number === step.total ? 'tour.finish' : 'tour.next') }}
        </button>
      </div>
    </section>
  }`,
  styleUrl: './guided-tour.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuidedTour {
  protected readonly state = inject(WelcomeState);
  /** Textes de l'interface (#1009, ADR 0212). */
  protected readonly t = inject(I18n).t;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** Bulle affichée, avec son rang (à partir de 1) ; `null` : aucune. */
  protected readonly current = computed(() => {
    const index = this.state.tip();
    const tip = index === null ? undefined : TOUR_TIPS[index];
    return tip === undefined || index === null
      ? null
      : { tip, number: index + 1, total: TOUR_TIPS.length };
  });

  constructor() {
    effect(() => {
      if (this.current() !== null) {
        afterNextRender(
          () =>
            this.host.nativeElement
              .querySelector<HTMLElement>('[data-guided-tour]')
              ?.focus({ preventScroll: true }),
          { injector: this.injector },
        );
      }
    });
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.state.skip();
  }
}
