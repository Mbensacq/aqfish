import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { I18n } from '../i18n/i18n';
import { RenderQualityState } from './render-quality-state';

/**
 * Proposition du mode faible capacité (ADR 0194), quand l'image rame encore au pixel le plus
 * gros : un cartel discret en bas à gauche, jamais par-dessus les commandes du bac.
 */
@Component({
  selector: 'app-low-capacity-suggestion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './low-capacity-suggestion.scss',
  template: `
    @if (quality.suggested()) {
      <section
        class="low-capacity-suggestion"
        role="status"
        aria-labelledby="faible-capacite-titre"
        data-low-capacity-suggestion
      >
        <p class="low-capacity-suggestion__title" id="faible-capacite-titre">
          {{ t('lowCapacity.title') }}
        </p>
        <p class="low-capacity-suggestion__text">
          {{ t('lowCapacity.text') }}
        </p>
        <div class="low-capacity-suggestion__actions">
          <button
            type="button"
            class="low-capacity-suggestion__primary"
            (click)="quality.setLowCapacity(true)"
          >
            {{ t('lowCapacity.accept') }}
          </button>
          <button
            type="button"
            class="low-capacity-suggestion__secondary"
            (click)="quality.dismissSuggestion()"
          >
            {{ t('lowCapacity.later') }}
          </button>
        </div>
      </section>
    }
  `,
})
export class LowCapacitySuggestion {
  protected readonly quality = inject(RenderQualityState);
  protected readonly t = inject(I18n).t;
}
