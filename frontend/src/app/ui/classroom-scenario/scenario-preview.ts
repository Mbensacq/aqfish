import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { I18n } from '../i18n/i18n';
import { scenarioPreviewText } from './scenario-preview-text';

/**
 * Aperçu d'un scénario avant lancement (#1213, ADR 0214), sous son bouton dans la liste du
 * guide : milieu, animaux de départ, nombre de consignes, jour de départ s'il est fixé. Liste de
 * définitions nommée par le titre du scénario ; tout est inséré par interpolation ou liaison
 * d'attribut, donc en texte, même le titre d'un scénario importé (`imported`). N'affiche que :
 * le lancement reste au bouton du guide.
 */
@Component({
  selector: 'app-scenario-preview',
  template: `<dl
    class="preview"
    [attr.data-scenario-preview]="scenario().id"
    [attr.aria-label]="text().label"
  >
    @for (line of text().lines; track line.id) {
      <div class="preview__line" [attr.data-scenario-preview-line]="line.id">
        <dt class="preview__label">{{ line.label }}</dt>
        <dd class="preview__value">{{ line.value }}</dd>
      </div>
    }
  </dl>`,
  styleUrl: './scenario-preview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScenarioPreview {
  private readonly i18n = inject(I18n);

  readonly scenario = input.required<ClassroomScenario>();
  /** Scénario importé d'un fichier : son titre vient du fichier (#1194). */
  readonly imported = input(false);

  protected readonly text = computed(() =>
    scenarioPreviewText(this.scenario(), {
      imported: this.imported(),
      t: this.i18n.t,
      locale: this.i18n.locale(),
    }),
  );
}
