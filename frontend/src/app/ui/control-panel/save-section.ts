import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import type { SaveMessage, SaveStatus } from '../../core/save-storage/save-storage';
import { MAX_SAVE_LENGTH } from '../../sim/save';
import { I18n, type Translate } from '../i18n/i18n';
import { SettingMark } from '../settings-window/settings-search-filter';

/** Texte de l'état de la sauvegarde automatique (#70), dans la langue de `t` (#1036). */
export function saveStatusText(status: SaveStatus | null, t: Translate): string {
  switch (status) {
    case 'active':
      return t('save.status.active');
    case 'plein':
      return t('save.status.full');
    case 'indisponible':
      return t('save.status.unavailable');
    default:
      return t('save.status.off');
  }
}

/**
 * Section « Sauvegarde » du panneau « Réglages » (#70, #426 ; sortie du panneau au #697) :
 * état de la sauvegarde automatique, « Partager ce bac » et son lien, « Exporter »,
 * « Importer » (fichier refusé avant lecture s'il est trop gros), « Recommencer à zéro »
 * (confirmé dans la page) et message de l'hôte.
 *
 * L'hôte est le `fieldset` de la section, posé par le panneau (ADR 0161).
 */
@Component({
  imports: [SettingMark],
  // Sélecteur d'attribut : le `fieldset` reste l'enfant direct du panneau (ADR 0161).
  selector: 'fieldset[app-save-section]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './save-section.scss',
  template: `
    <legend class="control-panel__legend control-panel__legend--row">
      <span id="panneau-sauvegarde-titre">{{ t('save.title') }}</span>
      <button
        type="button"
        class="control-panel__edit"
        appSetting="share"
        (click)="shareRequested.emit()"
      >
        {{ t('save.share') }}
      </button>
    </legend>
    <p class="control-panel__note" data-save-status>{{ statusText() }}</p>
    <div class="control-panel__buttons">
      <button
        type="button"
        class="control-panel__button"
        appSetting="export"
        (click)="exportRequested.emit()"
      >
        {{ t('save.export') }}
      </button>
      <button
        type="button"
        class="control-panel__button"
        appSetting="import"
        (click)="fileInput.click()"
      >
        {{ t('save.import') }}
      </button>
      <input
        #fileInput
        class="control-panel__file"
        type="file"
        accept="application/json,.json"
        tabindex="-1"
        [attr.aria-label]="t('save.import.label')"
        (change)="onFile($event)"
      />
    </div>
    <!-- « Recommencer à zéro » : en deux temps, la confirmation dans la page (jamais de
       boîte de dialogue du navigateur). -->
    @if (confirmingRestart()) {
      <div class="save-section__confirm" role="group" aria-labelledby="sauvegarde-recommencer">
        <p class="control-panel__note" id="sauvegarde-recommencer">
          {{ t('save.restart.text') }}
        </p>
        <div class="control-panel__buttons">
          <button
            type="button"
            class="control-panel__button save-section__danger"
            data-restart-confirm
            (click)="confirmRestart()"
          >
            {{ t('save.restart.confirm') }}
          </button>
          <button type="button" class="control-panel__button" (click)="cancelRestart()">
            {{ t('save.restart.cancel') }}
          </button>
        </div>
      </div>
    } @else {
      <div class="control-panel__buttons">
        <button
          type="button"
          class="control-panel__button"
          appSetting="reset"
          data-restart
          (click)="confirmingRestart.set(true)"
        >
          {{ t('save.restart') }}
        </button>
      </div>
    }
    <!-- Lien de partage (#426) : celui du bac affiché seul, après « Partager ce bac ». -->
    @if (shareLink(); as link) {
      <input
        class="control-panel__share-link"
        type="text"
        readonly
        [attr.aria-label]="t('save.shareLink')"
        data-share-link
        [value]="link"
        (focus)="selectAll($event)"
      />
    }
    @if (saveMessage(); as message) {
      <p
        class="control-panel__message"
        [class.control-panel__message--error]="message.kind === 'erreur'"
        [attr.role]="message.kind === 'erreur' ? 'alert' : 'status'"
        data-save-message
      >
        {{ message.text }}
      </p>
    }
  `,
})
export class SaveSection {
  /** État de la sauvegarde automatique (#70). */
  readonly saveStatus = input<SaveStatus | null>(null);
  /** Dernier message de la sauvegarde : import refusé, import réussi… */
  readonly saveMessage = input<SaveMessage | null>(null);
  /** Dernier lien de partage (#426), `null` sinon. */
  readonly shareLink = input<string | null>(null);

  /** Bouton « Exporter » (#70). */
  readonly exportRequested = output<void>();
  /** Bouton « Partager ce bac » (#426). */
  readonly shareRequested = output<void>();
  /** Contenu du fichier choisi avec « Importer » (texte, pas encore validé ; #70). */
  readonly importRequested = output<string>();
  /** Fichier choisi refusé avant lecture (trop gros, illisible) : raison, dans la langue. */
  readonly importRejected = output<string>();
  /** « Effacer et recommencer » confirmé : aquarium neuf au rechargement. */
  readonly restartRequested = output<void>();

  /** Vrai pendant la confirmation de « Recommencer à zéro ». */
  protected readonly confirmingRestart = signal(false);

  protected readonly t = inject(I18n).t;
  protected readonly statusText = computed(() => saveStatusText(this.saveStatus(), this.t));

  /**
   * Fichier choisi avec « Importer » : refusé avant lecture s'il dépasse `MAX_SAVE_LENGTH`
   * octets, sinon lu en texte et transmis à l'hôte (qui le valide). Le champ est vidé pour
   * qu'un même fichier puisse être choisi de nouveau.
   */
  protected async onFile(event: Event): Promise<void> {
    const field = event.target as HTMLInputElement;
    const file = field.files?.[0];
    field.value = '';
    if (!file) {
      return;
    }
    if (file.size > MAX_SAVE_LENGTH) {
      this.importRejected.emit(
        this.t('save.import.tooLarge', {
          size: Math.ceil(file.size / 1024),
          max: MAX_SAVE_LENGTH / 1024,
        }),
      );
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      this.importRejected.emit(this.t('save.import.unreadable'));
      return;
    }
    this.importRequested.emit(text);
  }

  /** Confirme « Recommencer à zéro » : l'hôte efface la sauvegarde et recharge. */
  protected confirmRestart(): void {
    this.confirmingRestart.set(false);
    this.restartRequested.emit();
  }

  /** Abandonne « Recommencer à zéro » : rien n'est effacé. */
  protected cancelRestart(): void {
    this.confirmingRestart.set(false);
  }

  /** Champ du lien de partage (#426) : tout sélectionné au focus, prêt à copier. */
  protected selectAll(event: Event): void {
    (event.target as HTMLInputElement).select();
  }
}
