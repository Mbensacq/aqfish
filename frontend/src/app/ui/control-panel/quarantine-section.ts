import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import type { CareMode } from '../../sim/care-mode';
import { DEFAULT_ENVIRONMENT_ID, type EnvironmentId } from '../../sim/environment';
import { EMPTY_QUARANTINE, type QuarantineEntry, type QuarantineView } from '../../sim/quarantine';
import type { SpeciesId } from '../../sim/species';
import { TREATMENT_KINDS, type TreatmentKind } from '../../sim/treatment';
import { I18n } from '../i18n/i18n';
import { quarantineTextIn, tankNameIn } from '../arrival-texts/arrival-texts';
import { quarantineText } from '../../sim/quarantine-text';
import { treatmentAriaKey, treatmentButtonKey } from '../treatment-texts/treatment-texts';
import { panelCatalog, treatmentTitle } from './panel-views';

/**
 * Groupe « Quarantaine » de la section « Bacs » (#547, #553 ; sorti de la section au #697) :
 * choix du bac de quarantaine posé, ses trois gestes de soin, l'amorce de bactéries de son
 * filtre neuf, le retour d'un animal au bac affiché et la durée conseillée.
 *
 * L'hôte est le `div` du groupe, posé par la section « Bacs » avec ses attributs (`role`,
 * `aria-label`, `data-quarantine`) : le DOM ne change pas (ADR 0161).
 */
@Component({
  // Sélecteur d'attribut : le groupe reste l'enfant direct de la section (ADR 0161).
  selector: 'div[app-quarantine-section]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './quarantine-section.scss',
  template: `
    @if (quarantineChoice(); as chosen) {
      <label class="control-panel__field">
        <span class="control-panel__label">{{ t('quarantine.tank') }}</span>
        <select
          class="control-panel__select"
          data-quarantine-tank
          (change)="quarantineTarget.set(+$any($event.target).value)"
        >
          @for (tank of quarantine().tanks; track tank.id) {
            <option [value]="tank.id" [selected]="tank.id === chosen.id">
              {{ tankOption(tank) }}
            </option>
          }
        </select>
      </label>
      <div class="control-panel__row" role="group" [attr.aria-label]="t('quarantine.treat')">
        @for (kind of treatmentKinds; track kind) {
          <button
            type="button"
            class="control-panel__button control-panel__button--compact"
            [attr.data-quarantine-treatment]="kind"
            [attr.aria-label]="t('quarantine.treatment.label', { action: t(ariaKey(kind)) })"
            [attr.title]="treatmentTitle(t, kind)"
            (click)="quarantineTreated.emit({ id: chosen.id, kind })"
          >
            {{ t(buttonKey(kind)) }}
          </button>
        }
      </div>
      @if (chosen.filter !== null) {
        <!-- Filtre neuf du bac posé (#553, #538) : l'amorce de bactéries s'y verse
             d'ici, le bac posé n'étant pas sélectionnable (ADR 0075). Une ligne, tant
             que le filtre n'est pas mûr. -->
        <div class="control-panel__row" role="group" [attr.aria-label]="t('quarantine.filter')">
          <button
            type="button"
            class="control-panel__button control-panel__button--compact"
            data-quarantine-starter
            [attr.aria-label]="t('quarantine.starter.label', { name: tankName(chosen.name) })"
            [attr.title]="t('quarantine.starter.title')"
            (click)="quarantineStarter.emit(chosen.id)"
          >
            {{ t('quarantine.starter') }}
          </button>
          <span class="control-panel__note" data-quarantine-filter>
            {{ t('quarantine.filter.value', { percent: chosen.filter }) }}
          </span>
        </div>
      }
      @if (chosen.species.length > 0) {
        <label class="control-panel__field">
          <span class="control-panel__label">{{ t('quarantine.species') }}</span>
          <select
            class="control-panel__select"
            data-quarantine-species
            (change)="quarantineSpecies.set($any($event.target).value)"
          >
            @for (id of chosen.species; track id) {
              <option [value]="id" [selected]="id === quarantineSpeciesChoice()">
                {{ speciesName(id) }}
              </option>
            }
          </select>
        </label>
        <button
          type="button"
          class="control-panel__button"
          data-quarantine-return
          (click)="onQuarantineReturn(chosen.id)"
        >
          {{ t('quarantine.return') }}
        </button>
      }
    }
    <p class="control-panel__note" data-quarantine-duration>{{ quarantineDuration() }}</p>
  `,
})
export class QuarantineSection {
  /** Environnement du bac affiché : noms des espèces à ramener. */
  readonly environment = input<EnvironmentId>(DEFAULT_ENVIRONMENT_ID);
  /** Mode du bac affiché (#278) : catalogue des noms. */
  readonly careMode = input<CareMode>('soins');
  /** Bacs de quarantaine posés, leurs espèces et leurs malades (#547). */
  readonly quarantine = input<QuarantineView>(EMPTY_QUARANTINE);

  /** Un geste de soin dans le bac de quarantaine `id` seul (#547). */
  readonly quarantineTreated = output<{ readonly id: number; readonly kind: TreatmentKind }>();
  /** Dose d'amorce de bactéries dans le bac posé choisi (#553). */
  readonly quarantineStarter = output<number>();
  /** « Ramener au bac affiché » (#547) : bac de quarantaine et espèce. */
  readonly quarantineReturned = output<{ readonly fromId: number; readonly species: SpeciesId }>();

  protected readonly t = inject(I18n).t;
  protected readonly treatmentKinds = TREATMENT_KINDS;
  protected readonly buttonKey = treatmentButtonKey;
  protected readonly ariaKey = treatmentAriaKey;
  protected readonly treatmentTitle = treatmentTitle;
  protected readonly quarantineDuration = computed(() =>
    quarantineTextIn(this.t, quarantineText('duration')),
  );

  /** Catalogue des espèces du bac affiché : noms de la liste « Animal à ramener ». */
  private readonly catalog = computed(() => panelCatalog(this.environment(), this.careMode()));
  protected readonly quarantineTarget = signal<number | null>(null);
  protected readonly quarantineSpecies = signal<string | null>(null);
  /** Bac de quarantaine choisi : le dernier choix s'il existe encore, sinon le dernier posé. */
  protected readonly quarantineChoice = computed(() => {
    const tanks = this.quarantine().tanks;
    const wanted = this.quarantineTarget();
    return tanks.find((tank) => tank.id === wanted) ?? tanks[tanks.length - 1] ?? null;
  });
  protected readonly quarantineSpeciesChoice = computed(() => {
    const list = this.quarantineChoice()?.species ?? [];
    const wanted = this.quarantineSpecies();
    return list.find((id) => id === wanted) ?? list[0] ?? null;
  });

  protected onQuarantineReturn(fromId: number): void {
    const species = this.quarantineSpeciesChoice();
    if (species !== null) {
      this.quarantineReturned.emit({ fromId, species });
    }
  }

  /** Option d'un bac de quarantaine : son nom, puis ses malades (« Bac B (2 malades) »). */
  protected tankOption(tank: QuarantineEntry): string {
    const name = this.tankName(tank.name);
    if (tank.sick <= 0) {
      return name;
    }
    const key = tank.sick > 1 ? 'quarantine.tank.sick.many' : 'quarantine.tank.sick.one';
    return this.t(key, { name, count: tank.sick });
  }

  /** Nom affiché d'un bac : un nom par défaut suit la langue (#1123). */
  protected tankName(name: string): string {
    return tankNameIn(this.t, name);
  }

  /** Nom d'espèce du catalogue de l'environnement affiché. */
  protected speciesName(id: SpeciesId): string {
    return this.catalog().find((entry) => entry.species === id)?.name ?? id;
  }
}
