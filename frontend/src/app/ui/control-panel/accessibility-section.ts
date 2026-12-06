import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { I18n } from '../i18n/i18n';
import { ReducedMotionState } from '../reduced-motion/reduced-motion-state';
import { SectionLegend } from '../settings-window/settings-search-filter';

/**
 * Section « Accessibilité » du panneau « Réglages » (#406 ; sortie du panneau au #697) :
 * « Réduire les mouvements », initialisée sur la préférence système, choix mémorisé dans
 * l'état partagé avec l'aquarium et l'indication de l'interface masquée.
 *
 * L'hôte est le `fieldset` de la section, posé par le panneau (ADR 0161).
 */
@Component({
  imports: [SectionLegend],
  // Sélecteur d'attribut : le `fieldset` reste l'enfant direct du panneau (ADR 0161).
  selector: 'fieldset[app-accessibility-section]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './accessibility-section.scss',
  template: `
    <legend class="control-panel__legend" appSectionLegend>{{ t('accessibility.title') }}</legend>
    <label class="control-panel__check" data-reduced-motion>
      <input type="checkbox" [checked]="reducedMotion()" (change)="onReducedMotion($event)" />
      {{ t('accessibility.reducedMotion') }}
    </label>
  `,
})
export class AccessibilitySection {
  protected readonly t = inject(I18n).t;
  private readonly motionState = inject(ReducedMotionState);
  /** État effectif de l'option (choix des réglages, sinon préférence système). */
  protected readonly reducedMotion = this.motionState.reduced;

  /** Case « Réduire les mouvements » (#406) : réglée et mémorisée dans l'état partagé. */
  protected onReducedMotion(event: Event): void {
    this.motionState.setReduced((event.target as HTMLInputElement).checked);
  }
}
