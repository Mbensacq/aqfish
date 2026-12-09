import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';

import type { CameraPreset } from '../../core/capture/capture-params';
import { VIEW_COMMAND_PRESETS, commandKey, keyCommand } from '../../core/commands/commands';
import { isTypingContext } from '../../core/keyboard/keyboard';
import { MIDNIGHT_HOUR, NOON_HOUR } from '../../sim/daylight';
import { KEY_COMMAND_KEYS } from '../commands-help/command-texts';
import { FoodKindPicker } from '../food-kind-picker/food-kind-picker';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n } from '../i18n/i18n';
import { PixelIcon } from '../pixel-icon/pixel-icon';
import { TOOLBAR_ICON_PIXELS } from './toolbar-icons';

/** Bouton de la barre : préréglage, libellé visible, nom accessible et touche associée. */
export interface ViewPresetButton {
  readonly preset: CameraPreset;
  /** Clé du libellé visible (catalogue, ADR 0212). */
  readonly label: MessageKey;
  /** Clé du nom accessible : l'effet de la touche (`core/commands`, #1092). */
  readonly ariaLabel: MessageKey;
  readonly key: string;
}

/** Bouton d'une vue, construit d'après sa déclaration (`core/commands`, source unique, #74). */
function viewButton(id: keyof typeof VIEW_COMMAND_PRESETS, label: MessageKey): ViewPresetButton {
  const command = keyCommand(id);
  return {
    preset: VIEW_COMMAND_PRESETS[id],
    label,
    ariaLabel: KEY_COMMAND_KEYS[id],
    key: command.display,
  };
}

/** Les 5 vues, dans l'ordre des touches `1` à `5`. */
export const VIEW_PRESET_BUTTONS: readonly ViewPresetButton[] = [
  viewButton('vue-dessus', 'toolbar.view.top'),
  viewButton('vue-dessous', 'toolbar.view.bottom'),
  viewButton('vue-face', 'toolbar.view.front'),
  viewButton('vue-cote', 'toolbar.view.side'),
  viewButton('vue-trois-quarts', 'toolbar.view.threeQuarter'),
];

/** Touche de bascule du filtre pixel art (insensible à la casse). */
export const PIXEL_ART_KEY = commandKey('pixel-art');

/** Vrai pour la touche de bascule du filtre pixel art (`p` ou `P`). */
export function isPixelArtKey(key: string): boolean {
  return key.toLowerCase() === PIXEL_ART_KEY;
}

/** Touche de la pluie dans le bassin (insensible à la casse, issue #106). */
export const RAIN_KEY = commandKey('pluie');

/** Vrai pour la touche de la pluie (`r` ou `R`). */
export function isRainKey(key: string): boolean {
  return key.toLowerCase() === RAIN_KEY;
}

/** Touche qui fige ou remet en marche l'heure de la journée (insensible à la casse). */
export const CLOCK_KEY = commandKey('horloge');

/** Vrai pour la touche qui fige ou remet en marche l'heure (`h` ou `H`, issue #51). */
export function isClockKey(key: string): boolean {
  return key.toLowerCase() === CLOCK_KEY;
}

/** Touche qui fige l'heure en plein jour, à midi (insensible à la casse, issue #75). */
export const DAY_KEY = commandKey('plein-jour');

/** Touche qui fige l'heure en pleine nuit, à minuit (insensible à la casse, issue #75). */
export const NIGHT_KEY = commandKey('nuit');

/**
 * Heure à laquelle figer l'horloge pour une touche : midi pour `j`/`J`, minuit pour
 * `n`/`N`, `null` pour toute autre touche.
 */
export function fixedHourForKey(key: string): number | null {
  switch (key.toLowerCase()) {
    case DAY_KEY:
      return NOON_HOUR;
    case NIGHT_KEY:
      return MIDNIGHT_HOUR;
    default:
      return null;
  }
}

/** Touche de nourrissage : granulés au centre du bac (insensible à la casse, issue #67). */
export const FEED_KEY = commandKey('nourrir');

/** Vrai pour la touche de nourrissage (`g` ou `G`). */
export function isFeedKey(key: string): boolean {
  return key.toLowerCase() === FEED_KEY;
}

/** Touche de la caméra libre dans la pièce (insensible à la casse, issue #343). */
export const FREE_CAMERA_KEY = commandKey('camera-libre');

/** Vrai pour la touche de la caméra libre (`l` ou `L`). */
export function isFreeCameraKey(key: string): boolean {
  return key.toLowerCase() === FREE_CAMERA_KEY;
}

/** Clé du nom accessible du bouton « Photo » (#479). */
export const PHOTO_BUTTON_LABEL: MessageKey = 'toolbar.photoLabel';

/** Préréglage associé à une touche (`1` à `5`), `null` sinon. */
export function presetForKey(key: string): CameraPreset | null {
  return VIEW_PRESET_BUTTONS.find((button) => button.key === key)?.preset ?? null;
}

/**
 * Barre flottante des préréglages de vue (docs/DA.md, « Interface ») : 5 boutons et les
 * raccourcis clavier `1` à `5`. Elle émet le préréglage choisi ; l'hôte l'applique à la vue
 * et lui renvoie le préréglage actif (`activePreset`).
 * À part, après un séparateur : la bascule « Pixel art » (touche `P`, issue #33). La barre
 * émet la demande de bascule ; l'état affiché (`pixelArt`) vient de l'hôte.
 * Touche `H` (issue #51) : demande à l'hôte de figer ou de remettre en marche l'heure (sans
 * bouton ici : le réglage à la souris est dans le panneau de contrôle, #52). Touches `J` et `N`
 * (issue #75) : demandent de figer l'heure à midi (plein jour) ou à minuit (nuit).
 * Bouton « Nourrir » et touche `G` (issue #67) : demandent de déposer des granulés au centre
 * du bac (le clic sur l'eau, lui, est géré par la vue).
 * Touche `R` (issue #106) : demande à l'hôte de faire pleuvoir ou d'arrêter la pluie (sans
 * bouton ici : la case est dans le panneau de contrôle ; sans effet hors du bassin).
 * Bouton « Libre » (pièce affichée seulement, `freeCameraAvailable`) et touche `L` (issue
 * #343) : demandent d'entrer en caméra libre ou de revenir à l'orbite (sans pièce, l'hôte
 * refuse) ; l'état affiché (`freeCamera`) vient de l'hôte.
 * Boutons « Raclette » et « Sécateur » (#476, #477 ; sortis des réglages au #722, sans
 * touche) : demandent de prendre ou de poser l'outil ; l'état affiché vient de l'hôte.
 * Bouton « Photo » (issue #479, sans touche) : demande à l'hôte de télécharger une image PNG
 * du bac dans la vue courante ; un échec est dit au-dessus de la barre (`photoNotice`, #503).
 * Bouton « Album » (issue #860, sans touche) : demande d'ouvrir ou de fermer l'album photo ;
 * l'état affiché (`albumOpen`) vient de l'application.
 * Absente en mode capture (c'est l'application qui ne l'affiche pas).
 */
@Component({
  selector: 'app-view-presets-bar',
  template: `<div class="view-presets-bar">
    <div class="view-presets-bar__group" role="toolbar" [attr.aria-label]="t('toolbar.views')">
      @for (button of buttons; track button.preset) {
        <button
          type="button"
          class="view-presets-bar__button"
          [class.view-presets-bar__button--active]="activePreset() === button.preset"
          [attr.aria-label]="t('toolbar.keyHint', { label: t(button.ariaLabel), key: button.key })"
          [attr.aria-keyshortcuts]="button.key"
          [attr.aria-pressed]="activePreset() === button.preset"
          [attr.data-preset]="button.preset"
          (click)="choose(button.preset)"
        >
          <kbd class="view-presets-bar__key" aria-hidden="true">{{ button.key }}</kbd>
          {{ t(button.label) }}
        </button>
      }
      @if (freeCameraAvailable()) {
        <button
          type="button"
          class="view-presets-bar__button"
          [class.view-presets-bar__button--active]="freeCamera()"
          [attr.aria-label]="
            t('toolbar.keyHint', { label: t(freeCameraDescription), key: freeCameraKey })
          "
          [attr.aria-keyshortcuts]="freeCameraKey"
          [attr.aria-pressed]="freeCamera()"
          data-action="camera-libre"
          (click)="toggleFreeCamera()"
        >
          <kbd class="view-presets-bar__key" aria-hidden="true">{{ freeCameraKey }}</kbd>
          {{ t('toolbar.free') }}
        </button>
      }
    </div>
    <span class="view-presets-bar__separator" aria-hidden="true"></span>
    <button
      type="button"
      class="view-presets-bar__button"
      [class.view-presets-bar__button--active]="pixelArt()"
      [attr.aria-label]="t('toolbar.pixelArtLabel', { key: pixelArtKey })"
      [attr.aria-keyshortcuts]="pixelArtKey"
      [attr.aria-pressed]="pixelArt()"
      (click)="togglePixelArt()"
    >
      <kbd class="view-presets-bar__key" aria-hidden="true">{{ pixelArtKey }}</kbd>
      {{ t('toolbar.pixelArt') }}
    </button>
    <button
      type="button"
      class="view-presets-bar__button"
      [attr.aria-label]="t('toolbar.keyHint', { label: t(feedDescription), key: feedKey })"
      [attr.aria-keyshortcuts]="feedKey"
      data-action="nourrir"
      (click)="feed()"
    >
      <kbd class="view-presets-bar__key" aria-hidden="true">{{ feedKey }}</kbd>
      <app-pixel-icon class="view-presets-bar__icon" [pixels]="icons.nourrir" />
      {{ t('toolbar.feed') }}
    </button>
    <!-- Panneau de nourrissage (#892) : type de nourriture des dépôts suivants. -->
    <app-food-kind-picker />
    <!-- Outils d'entretien (#722, venus de la fenêtre des réglages) : raclette (#476), un clic
         sur une vitre retire la plaque d'algues visée ; sécateur (#477), un clic sur une plante
         à tige la taille. État affiché fourni par l'hôte. -->
    <div class="view-presets-bar__group" role="group" [attr.aria-label]="t('toolbar.tools')">
      <button
        type="button"
        class="view-presets-bar__button"
        [class.view-presets-bar__button--active]="scraping()"
        data-scraper
        [attr.aria-pressed]="scraping()"
        [attr.aria-label]="t(scraping() ? 'toolbar.scraperPut' : 'toolbar.scraperLabel')"
        (click)="scraperToggled.emit()"
      >
        <app-pixel-icon class="view-presets-bar__icon" [pixels]="icons.raclette" />
        {{ t(scraping() ? 'toolbar.scraperPut' : 'toolbar.scraper') }}
      </button>
      <button
        type="button"
        class="view-presets-bar__button"
        [class.view-presets-bar__button--active]="pruning()"
        data-pruner
        [attr.aria-pressed]="pruning()"
        [attr.aria-label]="t(pruning() ? 'toolbar.prunerPut' : 'toolbar.prunerLabel')"
        (click)="prunerToggled.emit()"
      >
        <app-pixel-icon class="view-presets-bar__icon" [pixels]="icons.secateur" />
        {{ t(pruning() ? 'toolbar.prunerPut' : 'toolbar.pruner') }}
      </button>
    </div>
    <button
      type="button"
      class="view-presets-bar__button"
      [attr.aria-label]="t(photoDescription)"
      data-action="photo"
      (click)="photo()"
    >
      <app-pixel-icon class="view-presets-bar__icon" [pixels]="icons.photo" />
      {{ t('toolbar.photo') }}
    </button>
    <button
      type="button"
      class="view-presets-bar__button"
      [class.view-presets-bar__button--active]="albumOpen()"
      [attr.aria-expanded]="albumOpen()"
      aria-haspopup="dialog"
      [attr.aria-label]="t('toolbar.albumLabel')"
      data-album-toggle
      (click)="albumToggled.emit()"
    >
      {{ t('toolbar.album') }}
    </button>
    <!-- Message bref de la photo (#503) : région toujours présente, annoncée quand elle change. -->
    <p
      class="view-presets-bar__notice"
      [class.view-presets-bar__notice--shown]="photoNotice() !== null"
      role="status"
      data-photo-notice
    >
      {{ photoNotice() ?? '' }}
    </p>
  </div>`,
  imports: [PixelIcon, FoodKindPicker],
  styleUrl: './view-presets-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onKeydown($event)' },
})
export class ViewPresetsBar {
  /** Préréglage choisi (clic ou touche). */
  readonly presetSelected = output<CameraPreset>();

  /**
   * Préréglage que la caméra suit réellement (`null` après un déplacement à la souris), fourni
   * par l'hôte : la barre ne le mémorise pas elle-même (bug #23).
   */
  readonly activePreset = input<CameraPreset | null>(null);

  /** Filtre pixel art actif (fourni par l'hôte : la barre ne le mémorise pas). */
  readonly pixelArt = input(true);

  /** Demande de bascule du filtre pixel art (clic ou touche `P`). */
  readonly pixelArtToggled = output<void>();

  /** Demande de figer ou de remettre en marche l'heure de la journée (touche `H`). */
  readonly clockToggled = output<void>();

  /** Demande de figer l'heure à une heure donnée (touches `J` : midi, `N` : minuit). */
  readonly clockFrozenAt = output<number>();

  /** Demande de faire pleuvoir ou d'arrêter la pluie (touche `R`, issue #106). */
  readonly rainToggled = output<void>();
  /** Demande de nourrissage au centre du bac (bouton « Nourrir » ou touche `G`). */
  readonly fed = output<void>();

  /** Caméra libre possible : pièce affichée (fourni par l'hôte, issue #343). */
  readonly freeCameraAvailable = input(false);

  /** Caméra libre en cours (fourni par l'hôte : la barre ne le mémorise pas). */
  readonly freeCamera = input(false);

  /** Demande d'entrer en caméra libre ou de revenir à l'orbite (bouton ou touche `L`). */
  readonly freeCameraToggled = output<void>();

  /** Textes de l'interface (#1017, ADR 0212). */
  protected readonly t = inject(I18n).t;
  /** Icônes pixel des outils (grille de 12, #724). */
  protected readonly icons = TOOLBAR_ICON_PIXELS;
  /** Touche de la caméra libre telle qu'affichée (`L`) et sa description (nom accessible). */
  protected readonly freeCameraKey = keyCommand('camera-libre').display;
  protected readonly freeCameraDescription = KEY_COMMAND_KEYS['camera-libre'];

  protected toggleFreeCamera(): void {
    this.freeCameraToggled.emit();
  }

  protected readonly buttons = VIEW_PRESET_BUTTONS;

  /** Touche de nourrissage telle qu'affichée (`G`) et sa description (nom accessible). */
  protected readonly feedKey = keyCommand('nourrir').display;
  protected readonly feedDescription = KEY_COMMAND_KEYS.nourrir;

  protected feed(): void {
    this.fed.emit();
  }

  /** Raclette en main (fournie par l'hôte, #476). */
  readonly scraping = input(false);
  /** Sécateur en main (fourni par l'hôte, #477). */
  readonly pruning = input(false);
  /** Bouton « Raclette » (#476, dans la barre depuis #722) : prendre ou poser la raclette. */
  readonly scraperToggled = output<void>();
  /** Bouton « Sécateur » (#477, dans la barre depuis #722) : prendre ou poser le sécateur. */
  readonly prunerToggled = output<void>();

  /** Demande de photo du bac (bouton « Photo », issue #479). */
  readonly photoRequested = output<void>();

  /** Bouton « Album » (#860) : ouvrir ou fermer l'album photo du bac. */
  readonly albumToggled = output<void>();

  /** Album photo ouvert (fourni par l'application, #860). */
  readonly albumOpen = input(false);

  /** Message bref de la photo (échec, #503), fourni par l'hôte ; `null` : rien à dire. */
  readonly photoNotice = input<string | null>(null);

  /** Nom accessible du bouton « Photo ». */
  protected readonly photoDescription = PHOTO_BUTTON_LABEL;

  protected photo(): void {
    this.photoRequested.emit();
  }

  /** Touche du filtre pixel art telle qu'affichée (`P`). */
  protected readonly pixelArtKey = keyCommand('pixel-art').display;

  protected togglePixelArt(): void {
    this.pixelArtToggled.emit();
  }

  protected choose(preset: CameraPreset): void {
    this.presetSelected.emit(preset);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || isTypingContext(event)) {
      return;
    }
    if (isPixelArtKey(event.key)) {
      event.preventDefault();
      this.togglePixelArt();
      return;
    }
    if (isFeedKey(event.key)) {
      event.preventDefault();
      this.feed();
      return;
    }
    if (isFreeCameraKey(event.key)) {
      // Toujours consommée, comme les autres raccourcis déclarés : sans pièce, l'hôte refuse.
      event.preventDefault();
      this.toggleFreeCamera();
      return;
    }
    if (isRainKey(event.key)) {
      event.preventDefault();
      this.rainToggled.emit();
      return;
    }
    if (isClockKey(event.key)) {
      event.preventDefault();
      this.clockToggled.emit();
      return;
    }
    const fixedHour = fixedHourForKey(event.key);
    if (fixedHour !== null) {
      event.preventDefault();
      this.clockFrozenAt.emit(fixedHour);
      return;
    }
    const preset = presetForKey(event.key);
    if (preset !== null) {
      event.preventDefault();
      this.choose(preset);
    }
  }
}
