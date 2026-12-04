import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  Injector,
  output,
  signal,
} from '@angular/core';

import { ENVIRONMENT_IDS, type EnvironmentId } from '../../sim/environment';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n } from '../i18n/i18n';
import { PurchaseVerdict } from '../purchase-verdict/purchase-verdict';
import { trapTab } from '../settings-window/focus-trap';
import { WelcomeState } from './welcome-state';

/** Identifiant du titre de l'accueil (cible de `aria-labelledby`). */
export const WELCOME_TITLE_ID = 'accueil-titre';

/** Une ligne par milieu, pour choisir sans rien connaître à l'aquariophilie (clé du catalogue). */
export const MILIEU_HINTS: Readonly<Record<EnvironmentId, MessageKey>> = {
  tropical: 'welcome.hint.tropical',
  bassin: 'welcome.hint.bassin',
  paludarium: 'welcome.hint.paludarium',
  recif: 'welcome.hint.recif',
  eaufroide: 'welcome.hint.eaufroide',
};

/** Nom de chaque milieu (clé du catalogue ; en français, celui de `sim/environment.ts`). */
export const MILIEU_NAMES: Readonly<Record<EnvironmentId, MessageKey>> = {
  tropical: 'environment.tropical',
  bassin: 'environment.bassin',
  paludarium: 'environment.paludarium',
  recif: 'environment.recif',
  eaufroide: 'environment.eaufroide',
};

/** Étape de l'accueil : les deux portes, le choix du milieu, ou le verdict « avant d'acheter ». */
type WelcomeStep = 'portes' | 'milieu' | 'acheter';

/**
 * Accueil à deux portes (#917, `docs/EDITION-GRAND-PUBLIC.md` § 3, ADR 0210) : « Préparer mon
 * futur bac » ouvre le verdict « avant d'acheter » existant (#981, réutilisé, pas dupliqué) ;
 * « Explorer un bac » propose les milieux, chacun avec son bac de départ stable (#914).
 * Dialogue modal ouvert à la première visite et depuis « Commandes » ; Échap explore le bac
 * affiché. Le focus entre sur le dialogue, Tab y tourne. Le verdict garde son propre panneau :
 * le refermer quitte l'accueil sur le bac affiché.
 */
@Component({
  selector: 'app-welcome',
  template: `@if (state.open()) {
    @if (step() === 'acheter') {
      <app-purchase-verdict data-welcome-verdict (closed)="state.leave()" />
    } @else {
      <div class="welcome__backdrop" aria-hidden="true"></div>
      <div
        class="welcome"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="titleId"
        tabindex="-1"
        data-welcome
        [attr.data-welcome-step]="step()"
        (keydown)="onKeydown($event)"
      >
        <h2 class="welcome__title" [id]="titleId">{{ t('welcome.title') }}</h2>
        @if (step() === 'portes') {
          <p class="welcome__intro">{{ t('welcome.intro') }}</p>
          <div class="welcome__doors">
            <button
              type="button"
              class="welcome__door"
              data-welcome-door="acheter"
              (click)="go('acheter')"
            >
              <b>{{ t('welcome.buyTitle') }}</b>
              <span>{{ t('welcome.buyText') }}</span>
            </button>
            <button
              type="button"
              class="welcome__door"
              data-welcome-door="explorer"
              (click)="go('milieu')"
            >
              <b>{{ t('welcome.exploreTitle') }}</b>
              <span>{{ t('welcome.exploreText') }}</span>
            </button>
          </div>
        } @else {
          <p class="welcome__intro">{{ t('welcome.environmentQuestion') }}</p>
          <ul class="welcome__milieux">
            @for (id of environmentIds; track id) {
              <li>
                <button
                  type="button"
                  class="welcome__milieu"
                  [attr.data-welcome-milieu]="id"
                  (click)="explore(id)"
                >
                  <b>{{ t(names[id]) }}</b>
                  <span>{{ t(hints[id]) }}</span>
                </button>
              </li>
            }
          </ul>
          <button type="button" class="welcome__back" data-welcome-back (click)="go('portes')">
            {{ t('welcome.back') }}
          </button>
        }
      </div>
    }
  }`,
  imports: [PurchaseVerdict],
  styleUrl: './welcome.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Welcome {
  protected readonly state = inject(WelcomeState);
  /** Textes de l'interface (#1009, ADR 0212). */
  protected readonly t = inject(I18n).t;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly titleId = WELCOME_TITLE_ID;
  protected readonly environmentIds = ENVIRONMENT_IDS;
  protected readonly hints = MILIEU_HINTS;
  protected readonly names = MILIEU_NAMES;
  protected readonly step = signal<WelcomeStep>('portes');

  /** Milieu choisi par « Explorer un bac » : l'application y affiche son bac de départ. */
  readonly environmentChosen = output<EnvironmentId>();

  constructor() {
    // Chaque ouverture repart des deux portes, focus sur le dialogue.
    effect(() => {
      if (this.state.open()) {
        this.go('portes');
      }
    });
  }

  protected go(step: WelcomeStep): void {
    this.step.set(step);
    if (step !== 'acheter') {
      afterNextRender(() => this.focusDialog(), { injector: this.injector });
    }
  }

  protected explore(id: EnvironmentId): void {
    this.environmentChosen.emit(id);
    this.state.leave();
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Dialogue modal : aucune touche ne va aux raccourcis de l'application.
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.state.leave();
      return;
    }
    const dialog = this.host.nativeElement.querySelector<HTMLElement>('[data-welcome]');
    if (dialog !== null) {
      trapTab(event, dialog);
    }
  }

  private focusDialog(): void {
    this.host.nativeElement
      .querySelector<HTMLElement>('[data-welcome]')
      ?.focus({ preventScroll: true });
  }
}
