import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Injector,
  output,
  signal,
} from '@angular/core';

import { keyCommand, keyCommandFor } from '../../core/commands/commands';
import { isTypingContext } from '../../core/keyboard/keyboard';
import { I18n } from '../i18n/i18n';
import { WelcomeState } from '../welcome/welcome-state';
import { helpBlocks } from './command-texts';
import { COMMANDS_HELP_DEFAULT_OPEN, COMMANDS_HELP_STORE } from './commands-help-store';

/** Clé de stockage de l'état de l'aide-mémoire. */
export const COMMANDS_HELP_STORAGE_KEY = 'aqfish.aide-commandes';

/** Valeurs stockées : `ouvert` ou `replie` (toute autre valeur : état par défaut). */
export const COMMANDS_HELP_FOLDED = 'replie';
export const COMMANDS_HELP_OPEN = 'ouvert';

/** État initial : celui mémorisé s'il est valide, sinon `defaultOpen`. */
export function initialOpen(stored: string | null, defaultOpen: boolean): boolean {
  switch (stored) {
    case COMMANDS_HELP_OPEN:
      return true;
    case COMMANDS_HELP_FOLDED:
      return false;
    default:
      return defaultOpen;
  }
}

/**
 * Aide-mémoire des commandes (issue #74) : panneau sombre translucide en haut à droite
 * (docs/DA.md, « Interface »), généré à partir de la déclaration unique des commandes
 * (`core/commands`, ADR 0020) : touches, gestes de la souris et de l'écran tactile.
 * Repliable par son bouton ou la touche `?` ; l'état est conservé au rechargement
 * (`localStorage`, repli en mémoire). Ouvert par défaut, pour qu'on le découvre, sauf sur
 * un écran étroit où il masquerait le bac (`COMMANDS_HELP_DEFAULT_OPEN`). Sur un tel écran,
 * l'application le replie quand « Réglages » s'ouvre, et inversement (`opened`, `fold`, #136).
 * Échap, le focus dans le panneau, le replie et rend le focus au bouton « Commandes » (#407).
 * Dans l'en-tête : « Prise en main », qui réaffiche les trois bulles (#917).
 * Absent en mode capture (c'est l'application qui ne l'affiche pas).
 */
@Component({
  selector: 'app-commands-help',
  template: `@if (open()) {
      <section class="commands-help" id="aide-commandes" aria-labelledby="aide-commandes-titre">
        <div class="commands-help__header">
          <h2 class="commands-help__title" id="aide-commandes-titre">{{ t('help.title') }}</h2>
          <!-- Prise en main (#917) : dans l'en-tête, pour ne pas ajouter de ligne au panneau, qui
               doit tenir sans défiler à 1280 × 720. -->
          <button
            type="button"
            class="commands-help__link"
            [attr.aria-label]="t('help.tourLabel')"
            data-help-tour
            (click)="welcome.replayTour()"
          >
            {{ t('help.tour') }}
          </button>
          <button
            type="button"
            class="commands-help__toggle"
            [attr.aria-label]="t('help.foldLabel', { key: helpKey })"
            [attr.aria-keyshortcuts]="helpKey"
            aria-expanded="true"
            aria-controls="aide-commandes"
            (click)="toggle()"
          >
            <kbd class="commands-help__key" aria-hidden="true">{{ helpKey }}</kbd>
            {{ t('help.fold') }}
          </button>
        </div>
        @for (section of sections; track section.id) {
          <h3 class="commands-help__group">{{ t(section.title) }}</h3>
          <dl class="commands-help__list" [attr.data-group]="section.id">
            @for (row of section.rows; track row.id) {
              <div class="commands-help__row" [attr.data-command]="row.id">
                <dt>
                  @if (row.kind === 'touche') {
                    <kbd class="commands-help__key">{{ row.label }}</kbd>
                  } @else {
                    <span class="commands-help__gesture">{{ t(row.gesture) }}</span>
                  }
                </dt>
                <dd>{{ t(row.text) }}</dd>
              </div>
            }
          </dl>
        }
      </section>
    } @else {
      <button
        type="button"
        class="commands-help__toggle commands-help__toggle--folded"
        [attr.aria-label]="t('help.unfoldLabel', { key: helpKey })"
        [attr.aria-keyshortcuts]="helpKey"
        aria-expanded="false"
        (click)="toggle()"
      >
        <kbd class="commands-help__key" aria-hidden="true">{{ helpKey }}</kbd>
        {{ t('help.unfold') }}
      </button>
    }`,
  styleUrl: './commands-help.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'onKeydown($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class CommandsHelp {
  private readonly store = inject(COMMANDS_HELP_STORE);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  /** Prise en main (#917), réaffichée depuis l'aide-mémoire. */
  protected readonly welcome = inject(WelcomeState);
  /** Textes de l'interface (#1017, ADR 0212). */
  protected readonly t = inject(I18n).t;

  /** Aide-mémoire déplié. */
  readonly open = signal(
    initialOpen(this.store.read(COMMANDS_HELP_STORAGE_KEY), inject(COMMANDS_HELP_DEFAULT_OPEN)),
  );

  /** Groupes et lignes, en clés du catalogue (#1092) : traduits dans le gabarit. */
  protected readonly sections = helpBlocks();

  /** Touche de l'aide telle qu'affichée (`?`). */
  protected readonly helpKey = keyCommand('aide').display;

  /** Déplié par l'utilisateur (bouton ou touche `?`), pour replier un panneau voisin (#136). */
  readonly opened = output<void>();

  /** Replie ou déplie l'aide-mémoire, et mémorise l'état. */
  toggle(): void {
    const open = !this.open();
    this.open.set(open);
    this.store.write(COMMANDS_HELP_STORAGE_KEY, open ? COMMANDS_HELP_OPEN : COMMANDS_HELP_FOLDED);
    if (open) {
      this.opened.emit();
    }
  }

  /**
   * Replie l'aide-mémoire pour laisser la place à un autre panneau (#136), sans mémoriser
   * l'état : ce n'est pas un choix de l'utilisateur, qui la retrouve au rechargement.
   */
  fold(): void {
    this.open.set(false);
  }

  /**
   * Redéplie l'aide-mémoire replié par `fold` (fenêtre des réglages refermée, #722), sans
   * mémoriser l'état ni signaler d'ouverture : on retrouve l'écran d'avant.
   */
  unfold(): void {
    this.open.set(true);
  }

  /**
   * Échap dans le panneau déplié (#407) : le replie (choix de l'utilisateur, mémorisé) et
   * rend le focus au bouton « Commandes » qui le remplace, une fois la vue à jour.
   */
  protected onEscape(event: Event): void {
    if (!this.open() || event.defaultPrevented) {
      return;
    }
    event.preventDefault();
    this.toggle();
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector<HTMLElement>('.commands-help__toggle--folded')
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || isTypingContext(event)) {
      return;
    }
    if (keyCommandFor(event.key)?.id === 'aide') {
      event.preventDefault();
      this.toggle();
    }
  }
}
