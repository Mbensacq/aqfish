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

import { ENVIRONMENT_IDS, ENVIRONMENTS, type EnvironmentId } from '../../sim/environment';
import { PurchaseVerdict } from '../purchase-verdict/purchase-verdict';
import { trapTab } from '../settings-window/focus-trap';
import { WelcomeState } from './welcome-state';

/** Identifiant du titre de l'accueil (cible de `aria-labelledby`). */
export const WELCOME_TITLE_ID = 'accueil-titre';

/** Une ligne par milieu, pour choisir sans rien connaître à l'aquariophilie. */
export const MILIEU_HINTS: Readonly<Record<EnvironmentId, string>> = {
  tropical: 'Eau douce et chaude, des plantes et de petits poissons en banc.',
  bassin: 'Un bassin de jardin, à ciel ouvert, avec ses nénuphars.',
  paludarium: 'Moitié terre, moitié eau, pour les amphibiens.',
  recif: 'Eau de mer, coraux et poissons de récif.',
  eaufroide: 'Eau douce sans chauffage, des poissons qui aiment le frais.',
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
        <h2 class="welcome__title" [id]="titleId">Bienvenue dans aqfish</h2>
        @if (step() === 'portes') {
          <p class="welcome__intro">
            Un aquarium vivant, à regarder et à soigner. Par où commencer ?
          </p>
          <div class="welcome__doors">
            <button
              type="button"
              class="welcome__door"
              data-welcome-door="acheter"
              (click)="go('acheter')"
            >
              <b>Préparer mon futur bac</b>
              <span
                >Vous pensez acheter un aquarium : décrivez-le, aqfish dit s’il tiendra, et
                pourquoi.</span
              >
            </button>
            <button
              type="button"
              class="welcome__door"
              data-welcome-door="explorer"
              (click)="go('milieu')"
            >
              <b>Explorer un bac</b>
              <span>Un bac déjà en équilibre, à observer et à manipuler librement.</span>
            </button>
          </div>
        } @else {
          <p class="welcome__intro">Quel milieu voulez-vous explorer ?</p>
          <ul class="welcome__milieux">
            @for (id of environmentIds; track id) {
              <li>
                <button
                  type="button"
                  class="welcome__milieu"
                  [attr.data-welcome-milieu]="id"
                  (click)="explore(id)"
                >
                  <b>{{ name(id) }}</b>
                  <span>{{ hints[id] }}</span>
                </button>
              </li>
            }
          </ul>
          <button type="button" class="welcome__back" data-welcome-back (click)="go('portes')">
            Retour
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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly titleId = WELCOME_TITLE_ID;
  protected readonly environmentIds = ENVIRONMENT_IDS;
  protected readonly hints = MILIEU_HINTS;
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

  protected name(id: EnvironmentId): string {
    return ENVIRONMENTS[id].name;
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
