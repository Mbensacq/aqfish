import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { ACTIVE_LOCALES, isLocale, LOCALE_NAMES } from '../../core/i18n/i18n';
import { DEFAULT_ENVIRONMENT_ID, environmentById, type EnvironmentId } from '../../sim/environment';
import { HiddenInterfaceState } from '../hidden-interface/hidden-interface-state';
import { I18n } from '../i18n/i18n';
import { MoonOptionState } from '../moon-option/moon-option-state';
import { RenderQualityState } from '../render-quality/render-quality-state';
import { SectionLegend, SettingMark } from '../settings-window/settings-search-filter';

/**
 * Section « Affichage » du panneau « Réglages » (#762, catégorie « Affichage » de la fenêtre,
 * `docs/INTERFACE.md` section 2) : la pluie sur le bassin (#106), sortie de la section
 * « Journée ». Ailleurs qu'au bassin, une note dit qu'il n'y pleut pas. Puis « Lune » (#856 :
 * cycle lunaire des nuits), « Masquer l'interface » (#725, à la place du mode immersif) :
 * tout disparaît sauf le bac, « Mode faible capacité » (ADR 0194) : graphismes simples, et
 * « Langue » (#1009, #1010, ADR 0212) : les langues proposées, chacune par son autonyme.
 *
 * L'hôte est le `fieldset` de la section, posé par le panneau (ADR 0161).
 */
@Component({
  imports: [SectionLegend, SettingMark],
  // Sélecteur d'attribut : le `fieldset` reste l'enfant direct du panneau (ADR 0161).
  selector: 'fieldset[app-display-section]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './display-section.scss',
  template: `
    <legend class="control-panel__legend" appSectionLegend>{{ i18n.t('display.title') }}</legend>
    @if (rainAvailable()) {
      <label class="control-panel__check" data-rain>
        <input type="checkbox" [checked]="rain()" (change)="onRain($event)" />
        {{ i18n.t('display.rain') }}
      </label>
    } @else {
      <p class="control-panel__note" data-rain-note>{{ i18n.t('display.rainNote') }}</p>
    }
    <label class="control-panel__check" appSetting="moon" data-moon>
      <input type="checkbox" [checked]="moonOption.enabled()" (change)="onMoon($event)" />
      {{ i18n.t('display.moon') }}
    </label>
    <label class="control-panel__check" appSetting="hideInterface" data-hide-interface>
      <input
        type="checkbox"
        [checked]="hiddenInterface.hidden()"
        (change)="onHideInterface($event)"
      />
      {{ i18n.t('display.hideInterface') }}
    </label>
    <label class="control-panel__check" appSetting="lowCapacity" data-low-capacity>
      <input type="checkbox" [checked]="quality.lowCapacity()" (change)="onLowCapacity($event)" />
      {{ i18n.t('display.lowCapacity') }}
    </label>
    <p class="control-panel__note">{{ i18n.t('display.lowCapacity.note') }}</p>
    <label class="control-panel__label" appSetting="language" data-language>
      {{ i18n.t('settings.language') }}
      <select class="control-panel__select" data-language-select (change)="onLocale($event)">
        @for (locale of locales; track locale) {
          <option [value]="locale" [selected]="locale === i18n.locale()">
            {{ localeNames[locale] }}
          </option>
        }
      </select>
    </label>
  `,
})
export class DisplaySection {
  /** Environnement affiché : la pluie n'est proposée que là où il peut pleuvoir. */
  readonly environment = input<EnvironmentId>(DEFAULT_ENVIRONMENT_ID);
  /** Vrai s'il pleut (#106). */
  readonly rain = input(false);

  /** Case « Pluie » (#106). */
  readonly rainChanged = output<boolean>();

  /** Case « Pluie » proposée seulement là où il peut pleuvoir (le bassin, #106). */
  protected readonly rainAvailable = computed(() => environmentById(this.environment()).rain);

  /** « Masquer l'interface » (#725), état partagé avec la racine et la touche `I`. */
  protected readonly hiddenInterface = inject(HiddenInterfaceState);

  /** « Lune » (#856) : le cycle lunaire fait varier la clarté des nuits ; choix mémorisé. */
  protected readonly moonOption = inject(MoonOptionState);

  /** « Mode faible capacité » (ADR 0194) : choix mémorisé, appliqué en rechargeant la page. */
  protected readonly quality = inject(RenderQualityState);

  /** Langue de l'interface (#1009, ADR 0212), choix mémorisé. */
  protected readonly i18n = inject(I18n);
  protected readonly locales = ACTIVE_LOCALES;
  /** Autonyme de chaque langue : il ne se traduit pas. */
  protected readonly localeNames = LOCALE_NAMES;

  protected onLocale(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (isLocale(value)) {
      this.i18n.setLocale(value);
    }
  }

  protected onLowCapacity(event: Event): void {
    this.quality.setLowCapacity((event.target as HTMLInputElement).checked);
  }

  protected onMoon(event: Event): void {
    this.moonOption.setEnabled((event.target as HTMLInputElement).checked);
  }

  protected onHideInterface(event: Event): void {
    this.hiddenInterface.setHidden((event.target as HTMLInputElement).checked);
  }

  protected onRain(event: Event): void {
    this.rainChanged.emit((event.target as HTMLInputElement).checked);
  }
}
