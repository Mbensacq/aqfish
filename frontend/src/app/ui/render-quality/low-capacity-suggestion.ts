import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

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
        <p class="low-capacity-suggestion__title" id="faible-capacite-titre">L’image rame</p>
        <p class="low-capacity-suggestion__text">
          Le mode faible capacité revient à des graphismes plus simples, plus fluides sur les
          ordinateurs modestes. La page se recharge, le bac est conservé.
        </p>
        <div class="low-capacity-suggestion__actions">
          <button
            type="button"
            class="low-capacity-suggestion__primary"
            (click)="quality.setLowCapacity(true)"
          >
            Passer en faible capacité
          </button>
          <button
            type="button"
            class="low-capacity-suggestion__secondary"
            (click)="quality.dismissSuggestion()"
          >
            Plus tard
          </button>
        </div>
      </section>
    }
  `,
})
export class LowCapacitySuggestion {
  protected readonly quality = inject(RenderQualityState);
}
