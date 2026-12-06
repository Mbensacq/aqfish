import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { DEFAULT_FOOD_STYLE, type FoodStyle } from '../../core/food-style/food-style';
import type { Locale } from '../../core/i18n/i18n';
import { EDITABLE_ENVIRONMENTS } from '../../sim/decor-edit';
import type { EnvironmentId } from '../../sim/environment';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n, type Translate } from '../i18n/i18n';
import { SettingMark } from '../settings-window/settings-search-filter';

/** Sorte de bac en adjectif (« tropical », « d’eau froide »), pour le libellé désactivé. */
const TANK_KINDS: Readonly<Record<EnvironmentId, MessageKey>> = {
  tropical: 'decorSection.tankKind.tropical',
  bassin: 'decorSection.tankKind.bassin',
  paludarium: 'decorSection.tankKind.paludarium',
  recif: 'decorSection.tankKind.recif',
  eaufroide: 'decorSection.tankKind.eaufroide',
};

/**
 * Libellé et infobulle du bouton « Éditer le décor » désactivé (#885, #1036) : une seule
 * chaîne pour l'`aria-label` et le `title`, qui ne peuvent plus diverger. Les bacs
 * d'`EDITABLE_ENVIRONMENTS` y sont énumérés dans la langue (« tropical et d’eau froide »),
 * pour que le libellé suive la liste.
 */
export function decorEditDisabledLabel(t: Translate, locale: Locale): string {
  const kinds = EDITABLE_ENVIRONMENTS.map((id) => t(TANK_KINDS[id]));
  const tanks = new Intl.ListFormat(locale, { type: 'conjunction' }).format(kinds);
  return t('decorSection.editDisabled', { tanks });
}

/**
 * Section « Décor » du panneau « Réglages » (#52 ; sortie du panneau au #697) : « Éditer le
 * décor » sur la ligne du titre (#167, bacs d'`EDITABLE_ENVIRONMENTS` seulement), case
 * « Afficher le décor » et rendu des granulés (#117) sur la même ligne.
 *
 * L'hôte est le `fieldset` de la section, posé par le panneau (ADR 0161).
 */
@Component({
  imports: [SettingMark],
  // Sélecteur d'attribut : le `fieldset` reste l'enfant direct du panneau (ADR 0161).
  selector: 'fieldset[app-decor-section]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './decor-section.scss',
  template: `
    <!-- Éditeur (#167) : sur la ligne du titre, le panneau ne grandit pas (#101). -->
    <legend class="control-panel__legend control-panel__legend--row">
      <span id="panneau-decor-titre">{{ t('decorSection.title') }}</span>
      <button
        type="button"
        class="control-panel__edit"
        appSetting="editDecor"
        data-decor-edit
        [attr.aria-disabled]="!decorEditable()"
        [attr.aria-label]="decorEditable() ? t('decorSection.edit') : disabledLabel()"
        [attr.title]="decorEditable() ? null : disabledLabel()"
        (click)="onEdit()"
      >
        {{ t('decorSection.edit') }}
      </button>
    </legend>
    <!-- Granulés (#117) : sur la même ligne, le panneau tient sans défiler à 1280 × 720 (#101). -->
    <div class="control-panel__row">
      <label class="control-panel__check" appSetting="showDecor">
        <input type="checkbox" [checked]="decorVisible()" (change)="onDecor($event)" />
        {{ t('decorSection.show') }}
      </label>
      <button
        type="button"
        class="control-panel__button control-panel__button--compact"
        appSetting="pellets"
        data-food-style
        [attr.aria-label]="t('decorSection.pellets.label', { style: foodStyle() })"
        (click)="foodStyleToggled.emit()"
      >
        {{ t('decorSection.pellets', { style: foodStyle() }) }}
      </button>
    </div>
  `,
})
export class DecorSection {
  /** Vrai si le décor est affiché. */
  readonly decorVisible = input(true);
  /** Vrai si le décor de l'environnement est modifiable (#167). */
  readonly decorEditable = input(false);
  /** Rendu des granulés, `points` ou `voxels` (#117). */
  readonly foodStyle = input<FoodStyle>(DEFAULT_FOOD_STYLE);

  /** Case « Afficher le décor ». */
  readonly decorVisibleChanged = output<boolean>();
  /** Bouton « Éditer le décor » (#167), seulement si le décor est modifiable. */
  readonly editRequested = output<void>();
  /** Bouton « Granulés » : passer à l'autre rendu (#117). */
  readonly foodStyleToggled = output<void>();

  private readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  protected readonly disabledLabel = computed(() =>
    decorEditDisabledLabel(this.t, this.i18n.locale()),
  );

  protected onEdit(): void {
    if (this.decorEditable()) {
      this.editRequested.emit();
    }
  }

  protected onDecor(event: Event): void {
    this.decorVisibleChanged.emit((event.target as HTMLInputElement).checked);
  }
}
