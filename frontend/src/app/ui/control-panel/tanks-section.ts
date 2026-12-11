import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
} from '@angular/core';

import { CARE_MODE_LABELS, type CareMode } from '../../sim/care-mode';
import { unsuitableAnimals, type UnsuitableAnimal } from '../../sim/care-return';
import type { AlertSeverity } from '../../sim/dashboard-alerts';
import { severityLabel } from '../dashboard-texts/dashboard-texts';
import { DEFAULT_ENVIRONMENT_ID, environmentById, type EnvironmentId } from '../../sim/environment';
import { NO_FISH, type PopulationCounts } from '../../sim/population';
import { EMPTY_QUARANTINE, type QuarantineView } from '../../sim/quarantine';
import { MAX_TANK_NAME_LENGTH } from '../../sim/room-state';
import type { SpeciesId } from '../../sim/species';
import type { TankListEntry } from '../../sim/tank-list';
import { tankListDetailIn, tankListHintIn } from '../tank-list-texts/tank-list-texts';
import type { TreatmentKind } from '../../sim/treatment';
import { DEFAULT_WATER_READOUT, type WaterReadout } from '../../sim/water-quality';
import type { TankNotice } from '../aquarium-host/tank-room-controller';
import { environmentName, isQuarantineShown, panelCatalog } from './panel-views';
import { I18n } from '../i18n/i18n';
import {
  quarantineTextIn,
  tankNameIn,
  unsuitableReasonTextIn,
  unsuitableTitleIn,
} from '../arrival-texts/arrival-texts';
import { quarantineText } from '../../sim/quarantine-text';
import type { MessageKey } from '../i18n/catalog-fr';
import { SettingMark } from '../settings-window/settings-search-filter';
import { QuarantineSection } from './quarantine-section';

/**
 * Section « Bacs » du panneau « Réglages » (#306, sortie du panneau au #697) : liste des bacs
 * de la pièce et sélection, mode du bac affiché et sa confirmation (#278), transfert d'un
 * animal à l'épuisette, quarantaine (#547, #553), renommage (#316) et message du dernier geste.
 *
 * L'hôte est le `fieldset` de la section, posé par le panneau avec ses attributs
 * (`data-section`, `aria-labelledby`) : le DOM, les sélecteurs des tests et la mise en page en
 * colonnes ne changent pas (ADR 0161). Les demandes remontent au panneau, qui les relaie.
 */
@Component({
  // Sélecteur d'attribut : le `fieldset` reste l'enfant direct du panneau (ADR 0161).
  selector: 'fieldset[app-tanks-section]',
  imports: [QuarantineSection, SettingMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './tanks-section.scss',
  template: `
    <!-- Mode du bac affiché (#278) : sur la ligne du titre, sans ligne de plus (#316). -->
    <legend class="control-panel__legend control-panel__legend--row">
      <span id="panneau-bacs-titre">{{ t('tanks.title') }}</span>
      <button
        type="button"
        class="control-panel__edit"
        data-care-mode-toggle
        appSetting="careMode"
        [attr.data-mode]="careMode()"
        [attr.aria-label]="t('tanks.modeLabel', { mode: modeName() })"
        (click)="onToggleCareMode()"
      >
        {{ t('tanks.mode', { mode: modeName() }) }}
      </button>
    </legend>
    @if (confirmMode(); as mode) {
      <!-- Confirmation (#278) : posée au-dessus du panneau, sans en changer la mise en
           page (les colonnes à 1280 × 720 n'ont plus de place). -->
      <div
        class="control-panel__confirm"
        role="alertdialog"
        aria-labelledby="care-mode-title"
        aria-describedby="care-mode-text"
        data-care-mode-confirm
        (keydown.escape)="confirmMode.set(null); $event.stopPropagation()"
      >
        <p id="care-mode-title" class="control-panel__legend">
          {{ t(confirmTitleKey(mode)) }}
        </p>
        <p id="care-mode-text" class="control-panel__note">
          {{ t(confirmTextKey(mode), { name: shownTankName() }) }}
        </p>
        <!-- Animaux inadaptés au retour en soins (#278, lot 2) : espèce et raison. -->
        @if (mode === 'soins' && unsuitable().length > 0) {
          <ul class="control-panel__tanks" [attr.aria-label]="t('tanks.confirm.unsuitableLabel')">
            @for (animal of unsuitable(); track animal.species) {
              <li [attr.data-unsuitable]="animal.species">
                <strong>{{ unsuitableTitle(animal) }}</strong>
                <span class="control-panel__warning">{{ unsuitableReasonText(animal) }}</span>
              </li>
            }
          </ul>
        }
        <div class="control-panel__buttons">
          @if (mode === 'soins' && unsuitable().length > 0) {
            <button
              type="button"
              class="control-panel__button"
              data-care-mode-remove
              (click)="onRemoveUnsuitable()"
            >
              {{ t('tanks.confirm.removeAll') }}
            </button>
          }
          <button
            type="button"
            class="control-panel__button"
            data-care-mode-confirm-yes
            (click)="onConfirmCareMode()"
          >
            {{ t(confirmYesKey(mode)) }}
          </button>
          <button type="button" class="control-panel__button" (click)="confirmMode.set(null)">
            {{ t('tanks.confirm.cancel') }}
          </button>
        </div>
      </div>
    }
    <ul class="control-panel__tanks" [attr.aria-label]="t('tanks.list')" appSetting="tankList">
      @for (tank of tankList(); track tank.id) {
        <li
          [attr.data-tank]="tank.id"
          [attr.data-tank-alert]="tank.worst ?? 'aucune'"
          [attr.data-tank-hunger]="tank.hunger ?? 'aucune'"
        >
          <button
            type="button"
            class="control-panel__tank"
            [attr.aria-pressed]="tank.selected"
            [attr.aria-disabled]="!tank.selectable"
            [attr.aria-label]="tankLabel(tank)"
            [attr.title]="tankHint(tank)"
            (click)="tank.selectable && !tank.selected && tankSelected.emit(tank.id)"
          >
            <span class="control-panel__tank-name">{{ tankTitle(tank) }}</span>
            @if (tank.worst; as worst) {
              <span class="control-panel__tank-alert" [attr.data-level]="worst">{{
                severity(worst)
              }}</span>
            }
            <span class="control-panel__sheet-status">{{ tankDetail(tank) }}</span>
          </button>
        </li>
      }
    </ul>
    @if (transferTargets().length > 0 && transferSpecies().length > 0) {
      <div
        class="control-panel__row"
        role="group"
        [attr.aria-label]="t('tanks.transfer.group')"
        appSetting="transfer"
      >
        <label class="control-panel__field">
          <span class="control-panel__label">{{ t('tanks.transfer.animal') }}</span>
          <select
            class="control-panel__select"
            data-transfer-species
            (change)="transferChoice.set($any($event.target).value)"
          >
            @for (id of transferSpecies(); track id) {
              <option [value]="id" [selected]="id === transferSpeciesChoice()">
                {{ speciesName(id) }}
              </option>
            }
          </select>
        </label>
        <label class="control-panel__field">
          <span class="control-panel__label">{{ t('tanks.transfer.to') }}</span>
          <select
            class="control-panel__select"
            data-transfer-target
            (change)="transferTarget.set(+$any($event.target).value)"
          >
            @for (tank of transferTargets(); track tank.id) {
              <option [value]="tank.id" [selected]="tank.id === transferTargetChoice()">
                {{ tankName(tank.name) }}
              </option>
            }
          </select>
        </label>
      </div>
      <button
        type="button"
        class="control-panel__button"
        data-transfer
        appSetting="transfer"
        (click)="onTransfer()"
      >
        {{ t('tanks.transfer.button') }}
      </button>
    }
    @if (quarantineOffered()) {
      <!-- Quarantaine (#547) : proposée dès un malade dans le bac affiché ; la durée
           sourcée est la description du bouton. Libellé court : il ne passe pas à la
           ligne et doit tenir à 320 px avec DejaVu Sans (CI). -->
      <button
        type="button"
        class="control-panel__button"
        data-quarantine-install
        appSetting="quarantine"
        [attr.aria-label]="t('tanks.quarantine.installLabel')"
        [attr.title]="quarantineDuration()"
        (click)="onQuarantineInstall()"
      >
        {{ t('tanks.quarantine.install') }}
      </button>
    }
    @if (quarantineShown()) {
      <!-- Bac de quarantaine (#547) : un bac posé soigné à part, puis retour au bac affiché. -->
      <div
        class="control-panel__quarantine"
        role="group"
        [attr.aria-label]="t('tanks.quarantine.group')"
        data-quarantine
        appSetting="quarantine"
        app-quarantine-section
        [environment]="environment()"
        [careMode]="careMode()"
        [quarantine]="quarantine()"
        (quarantineTreated)="quarantineTreated.emit($event)"
        (quarantineStarter)="quarantineStarter.emit($event)"
        (quarantineReturned)="quarantineReturned.emit($event)"
      ></div>
    }
    @if (tankList().length > 1) {
      <!-- Renommer un bac (#316) : le bac sélectionné par défaut, nom borné. Dès deux
           bacs seulement : avec un seul, le panneau tient en deux colonnes à 1280 × 720
           (e2e/cadrage-panneaux.spec.ts). -->
      <div
        class="control-panel__row control-panel__row--halves"
        role="group"
        [attr.aria-label]="t('tanks.rename.group')"
        appSetting="rename"
      >
        <label class="control-panel__field">
          <span class="control-panel__label">{{ t('tanks.rename.tank') }}</span>
          <select
            class="control-panel__select"
            data-rename-tank
            (change)="renameTarget.set(+$any($event.target).value)"
          >
            @for (tank of tankList(); track tank.id) {
              <option [value]="tank.id" [selected]="tank.id === renameTargetChoice()">
                {{ tankName(tank.name) }}
              </option>
            }
          </select>
        </label>
        <label class="control-panel__field">
          <span class="control-panel__label">{{ t('tanks.rename.name') }}</span>
          <input
            #renameInput
            type="text"
            class="control-panel__select"
            data-rename-name
            autocomplete="off"
            [attr.maxlength]="maxTankName"
            [value]="renameTargetName()"
            (keydown.enter)="onRename(renameInput.value)"
          />
        </label>
      </div>
      <button
        type="button"
        class="control-panel__button"
        data-rename
        appSetting="rename"
        (click)="onRename(renameInput.value)"
      >
        {{ t('tanks.rename.button') }}
      </button>
    }
    @if (tankNotice(); as notice) {
      <p
        class="control-panel__message"
        [class.control-panel__message--error]="notice.kind === 'erreur'"
        role="status"
        data-transfer-notice
      >
        {{ notice.text }}
      </p>
    }
  `,
})
export class TanksSection {
  /** Environnement du bac affiché. */
  readonly environment = input<EnvironmentId>(DEFAULT_ENVIRONMENT_ID);
  /** Mode du bac affiché (#278). */
  readonly careMode = input<CareMode>('soins');
  /** Liste des bacs de la pièce (#306). */
  readonly tankList = input<readonly TankListEntry[]>([]);
  /** Litres d'eau du bac affiché ; `null` : inconnus. */
  readonly tankLiters = input<number | null>(null);
  /** Effectif de chaque espèce du bac affiché. */
  readonly population = input<PopulationCounts>(NO_FISH);
  /** Relevé de l'eau du bac affiché (température du retour en soins). */
  readonly water = input<WaterReadout>(DEFAULT_WATER_READOUT);
  /** Bacs de quarantaine possibles, leurs espèces et leurs malades (#547). */
  readonly quarantine = input<QuarantineView>(EMPTY_QUARANTINE);
  /** Message du dernier transfert d'animal (#306). */
  readonly tankNotice = input<TankNotice | null>(null);

  /** Bac à sélectionner (#306). */
  readonly tankSelected = output<number>();
  /** « Renommer » (#316) : bac et nom saisi. */
  readonly tankRenamed = output<{ readonly id: number; readonly name: string }>();
  /** Mode demandé pour le bac affiché (#278), après confirmation. */
  readonly careModeChanged = output<CareMode>();
  /** « Tout retirer » au retour en soins (#278, lot 2) : espèces inadaptées à retirer. */
  readonly careReturned = output<readonly SpeciesId[]>();
  /** « Transférer à l'épuisette » (#306) : espèce du bac sélectionné et bac d'arrivée. */
  readonly animalTransferred = output<{ readonly species: SpeciesId; readonly toId: number }>();
  /** « Installer un bac de quarantaine » (#547). */
  readonly quarantineInstalled = output<void>();
  /** Un geste de soin dans le bac de quarantaine `id` seul (#547). */
  readonly quarantineTreated = output<{ readonly id: number; readonly kind: TreatmentKind }>();
  /** Dose d'amorce de bactéries dans le bac posé choisi (#553). */
  readonly quarantineStarter = output<number>();
  /** « Ramener au bac affiché » (#547) : bac de quarantaine et espèce. */
  readonly quarantineReturned = output<{ readonly fromId: number; readonly species: SpeciesId }>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly t = inject(I18n).t;

  /** Libellé de la gravité d'un bac (#1051). */
  protected readonly severity = (level: AlertSeverity): string => severityLabel(this.t, level);
  protected unsuitableTitle(animal: UnsuitableAnimal): string {
    return unsuitableTitleIn(this.t, animal);
  }

  protected unsuitableReasonText(animal: UnsuitableAnimal): string {
    return unsuitableReasonTextIn(this.t, animal);
  }

  /** Nom affiché d'un bac : un nom par défaut suit la langue (#1123). */
  protected tankName(name: string): string {
    return tankNameIn(this.t, name);
  }
  /** Longueur maximale d'un nom de bac (#316), aussi bornée par l'hôte. */
  protected readonly maxTankName = MAX_TANK_NAME_LENGTH;
  protected readonly quarantineDuration = computed(() =>
    quarantineTextIn(this.t, quarantineText('duration')),
  );

  /** Catalogue des espèces du bac affiché : noms des listes « Animal ». */
  private readonly catalog = computed(() => panelCatalog(this.environment(), this.careMode()));
  /** Bac à renommer (#316) ; `null` : le bac sélectionné. */
  protected readonly renameTarget = signal<number | null>(null);
  protected readonly renameTargetChoice = computed(() => {
    const list = this.tankList();
    const wanted = this.renameTarget();
    return (
      list.find((tank) => tank.id === wanted) ??
      list.find((tank) => tank.selected) ??
      list[0]
    )?.id;
  });
  /** Nom actuel du bac à renommer : valeur de départ du champ. */
  protected readonly renameTargetName = computed(
    () => this.tankList().find((tank) => tank.id === this.renameTargetChoice())?.name ?? '',
  );
  /** Choix d'espèce et de bac d'arrivée du transfert (#306) ; `null` : premier de la liste. */
  protected readonly transferChoice = signal<string | null>(null);
  protected readonly transferTarget = signal<number | null>(null);
  /** Espèces présentes dans le bac sélectionné, dans l'ordre du catalogue. */
  protected readonly transferSpecies = computed(() =>
    environmentById(this.environment()).species.filter((id) => this.population()[id] > 0),
  );
  /** Bacs d'arrivée possibles : tous sauf le bac sélectionné. */
  protected readonly transferTargets = computed(() =>
    this.tankList().filter((tank) => !tank.selected),
  );
  protected readonly transferSpeciesChoice = computed(() => {
    const list = this.transferSpecies();
    const wanted = this.transferChoice();
    return list.find((id) => id === wanted) ?? list[0] ?? null;
  });
  protected readonly transferTargetChoice = computed(() => {
    const list = this.transferTargets();
    const wanted = this.transferTarget();
    return (list.find((tank) => tank.id === wanted) ?? list[0])?.id ?? null;
  });

  /** Groupe « Quarantaine » (#547) : dès qu'un bac posé existe. */
  protected readonly quarantineShown = computed(() =>
    isQuarantineShown(this.careMode(), this.quarantine()),
  );
  /** « Installer un bac de quarantaine » : un malade ici, et aucun bac posé (#547). */
  protected readonly quarantineOffered = computed(
    () =>
      this.careMode() !== 'decor' &&
      this.quarantine().sickHere > 0 &&
      this.quarantine().tanks.length === 0,
  );

  /** Confirmation du changement de mode en cours (#278) : mode demandé, ou `null`. */
  protected readonly confirmMode = signal<CareMode | null>(null);
  /** Nom du bac affiché, pour le texte de la confirmation. */
  protected readonly shownTankName = computed(() => {
    const shown = this.tankList().find((tank) => tank.selected);
    return shown === undefined ? this.t('tanks.confirm.thisTank') : this.tankName(shown.name);
  });
  /**
   * Animaux du bac affiché inadaptés au mode soins (#278, lot 2) : milieu, température,
   * volume, groupe, compatibilité (`unsuitableAnimals`). Volume inconnu : pas de contrôle de
   * volume.
   */
  protected readonly unsuitable = computed<readonly UnsuitableAnimal[]>(() =>
    unsuitableAnimals({
      environment: this.environment(),
      counts: this.population(),
      liters: this.tankLiters() ?? Number.NaN,
      temperature: this.water().temperature,
    }),
  );

  protected onRename(name: string): void {
    const id = this.renameTargetChoice();
    if (id !== undefined) {
      this.tankRenamed.emit({ id, name });
    }
  }

  /**
   * « Isoler en quarantaine » (#547) : le bouton disparaît une fois le bac posé ; le focus va
   * au choix du bac de quarantaine, ce qui l'amène à l'écran quand le panneau passe sur une
   * colonne qui défile (#571).
   */
  protected onQuarantineInstall(): void {
    this.quarantineInstalled.emit();
    afterNextRender(
      () =>
        this.host.nativeElement.querySelector<HTMLSelectElement>('[data-quarantine-tank]')?.focus(),
      { injector: this.injector },
    );
  }

  protected onTransfer(): void {
    const species = this.transferSpeciesChoice();
    const toId = this.transferTargetChoice();
    if (species !== null && toId !== null) {
      this.animalTransferred.emit({ species, toId });
    }
  }

  /** Nom d'espèce du catalogue de l'environnement affiché. */
  protected speciesName(id: SpeciesId): string {
    return this.catalog().find((entry) => entry.species === id)?.name ?? id;
  }

  /**
   * Nom affiché d'une ligne : le nom par défaut d'un bac (celui de son milieu, `defaultTankName`)
   * suit la langue de l'interface (#1110) ; un nom choisi par le joueur reste tel quel.
   */
  protected tankTitle(tank: TankListEntry): string {
    return tank.environmentName === tank.name
      ? environmentName(this.t, tank.environment)
      : this.tankName(tank.name);
  }

  /** Sous-titre d'une ligne : environnement (s'il diffère du nom), contenu, bac posé. */
  protected tankDetail(tank: TankListEntry): string {
    return [
      tank.environmentName === tank.name ? null : environmentName(this.t, tank.environment),
      tankListDetailIn(this.t, tank),
      tank.mode === 'decor' ? this.t('tanks.row.decor') : null,
      tank.selectable ? null : this.t('tanks.row.placed'),
    ]
      .filter((part) => part !== null)
      .join(' · ');
  }

  /** Infobulle d'une ligne (#492) : absence de faim ou faim partielle expliquée. */
  protected tankHint(tank: TankListEntry): string | null {
    return tankListHintIn(this.t, tank);
  }

  /** Nom accessible d'une ligne : nom, sélection, alerte, contenu. */
  protected tankLabel(tank: TankListEntry): string {
    return [
      this.tankTitle(tank),
      tank.selected ? this.t('tanks.row.selected') : null,
      tank.worst === null
        ? this.t('tanks.row.noAlert')
        : this.t('tanks.row.alert', { level: severityLabel(this.t, tank.worst).toLowerCase() }),
      `${environmentName(this.t, tank.environment)}, ${tankListDetailIn(this.t, tank)}`,
      tank.mode === 'decor' ? this.t('tanks.row.decorMode') : null,
      tank.selectable ? null : this.t('tanks.row.notSelectable'),
    ]
      .filter((part) => part !== null)
      .join(', ');
  }

  /** « Tout retirer » : retire les animaux listés et repasse en mode soins. */
  protected onRemoveUnsuitable(): void {
    const species = this.unsuitable().map((animal) => animal.species);
    this.confirmMode.set(null);
    this.careReturned.emit(species);
  }

  /** Mode du bac affiché en minuscules, pour le bouton « Mode » et son nom accessible. */
  protected modeName(): string {
    return CARE_MODE_LABELS[this.careMode()].toLowerCase();
  }

  /** Titre de la confirmation du passage au mode `mode` (#278). */
  protected confirmTitleKey(mode: CareMode): MessageKey {
    return mode === 'decor' ? 'tanks.confirm.toDecor' : 'tanks.confirm.toCare';
  }

  /** Texte de la confirmation : conséquence du passage, animaux inadaptés compris. */
  protected confirmTextKey(mode: CareMode): MessageKey {
    if (mode === 'decor') {
      return 'tanks.confirm.decorText';
    }
    return this.unsuitable().length === 0
      ? 'tanks.confirm.careText'
      : 'tanks.confirm.unsuitableText';
  }

  /** Bouton qui confirme : passer en décor, revenir en soins, ou tout garder. */
  protected confirmYesKey(mode: CareMode): MessageKey {
    if (mode === 'decor') {
      return 'tanks.confirm.yesDecor';
    }
    return this.unsuitable().length > 0 ? 'tanks.confirm.keepAll' : 'tanks.confirm.yesCare';
  }

  /** Demande le passage à l'autre mode : la confirmation explique la conséquence. */
  protected onToggleCareMode(): void {
    this.confirmMode.set(this.careMode() === 'decor' ? 'soins' : 'decor');
  }

  /** Confirme le changement de mode demandé. */
  protected onConfirmCareMode(): void {
    const mode = this.confirmMode();
    this.confirmMode.set(null);
    if (mode !== null) {
      this.careModeChanged.emit(mode);
    }
  }
}
