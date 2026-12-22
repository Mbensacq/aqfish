import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';

import { FEEDER_DEFAULT_HOURS, type FeederReadout } from '../../sim/auto-feeder';
import { formatHour } from '../../sim/daylight';
import { I18n } from '../i18n/i18n';

/**
 * Distributeur automatique (#583), dans le calendrier d'entretien déplié : réserve, nombre et
 * heures des rations, remplissage, pose et retrait. Sorti de `DashboardStatus` (#597), qui
 * garde sur l'hôte la classe de mise en page et les attributs de l'ancien groupe.
 */
@Component({
  selector: 'app-feeder-panel',
  template: `@if (feeder(); as f) {
      <span data-feeder [attr.data-feeder-empty]="f.empty"
        >{{ t('feeder.label') }}
        <b>{{ t('feeder.stock', { stock: f.stock, capacity: f.capacity }) }}</b
        >{{ f.empty ? ' ' + t('feeder.empty') : '' }}</span
      >
      <label class="feeder__field"
        >{{ t('feeder.perDay') }}
        <select class="feeder__select" data-feeder-count (change)="onCount($event)">
          @for (n of counts; track n) {
            <option [value]="n" [selected]="n === f.hours.length">{{ n }}</option>
          }
        </select>
      </label>
      @for (hour of f.hours; track $index) {
        <select
          class="feeder__select"
          [attr.data-feeder-hour]="$index"
          [attr.aria-label]="t('feeder.hour', { index: $index + 1 })"
          (change)="onHour($index, $event)"
        >
          @for (h of dayHours; track h) {
            <option [value]="h" [selected]="h === hour">{{ hourText(h) }}</option>
          }
        </select>
      }
      <button
        type="button"
        class="feeder__button"
        data-feeder-refill
        [attr.aria-label]="t('feeder.refillLabel')"
        (click)="refilled.emit()"
      >
        {{ t('feeder.refill') }}
      </button>
      <button
        type="button"
        class="feeder__button"
        data-feeder-remove
        [attr.aria-label]="t('feeder.removeLabel')"
        (click)="changed.emit(null)"
      >
        {{ t('feeder.remove') }}
      </button>
    } @else {
      <span data-feeder>{{ t('feeder.none') }}</span>
      <button
        type="button"
        class="feeder__button"
        data-feeder-install
        (click)="changed.emit(defaultHours)"
      >
        {{ t('feeder.install') }}
      </button>
    }
    @if (idle()) {
      <span class="feeder__idle" data-feeder-idle>{{ t('feeder.idle') }}</span>
    }`,
  styleUrl: './feeder-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeederPanel {
  /** Distributeur du bac ; `null` : aucun posé. */
  readonly feeder = input<FeederReadout | null>(null);
  /**
   * Vrai si aucun animal du bac ne mange la ration (`hasFeederEaters`, #1333) : axolotl seul au
   * bac d'eau froide. Le distributeur ne lâche alors rien ; le panneau le dit.
   */
  readonly idle = input(false);
  /** Pose (heures), change les heures ou retire (`null`) le distributeur. */
  readonly changed = output<readonly number[] | null>();
  /** Bouton « Remplir ». */
  readonly refilled = output<void>();

  protected readonly t = inject(I18n).t;
  /** Choix du nombre de rations par jour. */
  protected readonly counts = [1, 2, 3, 4] as const;
  /** Heures proposées pour une ration. */
  protected readonly dayHours = Array.from({ length: 24 }, (_, h) => h);
  protected readonly defaultHours = FEEDER_DEFAULT_HOURS[1];
  protected readonly hourText = formatHour;

  /** Nombre de rations par jour changé : heures proposées pour ce nombre. */
  protected onCount(event: Event): void {
    const n = Number((event.target as HTMLSelectElement).value);
    if (n === 1 || n === 2 || n === 3 || n === 4) {
      this.changed.emit(FEEDER_DEFAULT_HOURS[n]);
    }
  }

  /** Heure d'une ration changée : deux rations à la même heure n'en font qu'une. */
  protected onHour(index: number, event: Event): void {
    const feeder = this.feeder();
    const hour = Number((event.target as HTMLSelectElement).value);
    if (feeder === null || !Number.isInteger(hour)) {
      return;
    }
    this.changed.emit(feeder.hours.map((h, i) => (i === index ? hour : h)));
  }
}
