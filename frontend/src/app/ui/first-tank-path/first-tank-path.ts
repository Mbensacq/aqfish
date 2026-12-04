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
  viewChild,
} from '@angular/core';

import type { GuidePage } from '../../sim/care-guide';
import type { FirstTankLink, FirstTankPathView } from '../../sim/first-tank-path';
import { AboutState } from '../about-page/about-state';
import { BeginnerGuideState } from '../beginner-guide/beginner-guide-state';
import { CHEVRON_ICON_PIXELS, LEVEL_ICON_GRID } from '../dashboard-frame/level-icons';
import { PixelIcon } from '../pixel-icon/pixel-icon';
import { PurchaseVerdict } from '../purchase-verdict/purchase-verdict';
import { I18n } from '../i18n/i18n';
import { FirstTankPathPrefs } from './first-tank-path-prefs';
import { FIRST_TANK_STEP_KEYS } from './step-texts';

/**
 * Panneau d'étape du parcours « Mon premier aquarium » (#512, ADR 0119), en bordure gauche :
 * une languette repliable, sans voile ni focus imposé, donc jamais bloquante. L'étape en cours
 * vient de `sim/first-tank-path.ts` ; chaque étape renvoie au wiki ou au guide du débutant.
 * « Masquer » désactive le parcours ; on le reprend depuis le guide du débutant.
 * « Avant d'acheter » ouvre le verdict du bac envisagé (#981, ADR 0206), refermé au clavier
 * avec le focus rendu au bouton. « À propos d'aqfish » ouvre la page « À propos » (#922).
 */
@Component({
  selector: 'app-first-tank-path',
  template: `@if (shown(); as path) {
    <aside
      class="path"
      data-first-tank-path
      [attr.data-step]="path.current?.id ?? 'fin'"
      [attr.data-done]="path.doneCount"
      [attr.aria-label]="t('path.region')"
    >
      <button
        type="button"
        class="path__toggle"
        data-first-tank-toggle
        [attr.aria-expanded]="expanded()"
        (click)="toggle()"
      >
        <app-pixel-icon
          class="path__chevron"
          [class.path__chevron--open]="expanded()"
          [pixels]="chevron"
          [grid]="chevronGrid"
        />
        {{ t('path.toggle') }}
        <span class="path__count">{{ path.doneCount }}/{{ path.total }}</span>
      </button>
      @if (expanded()) {
        <div class="path__body" data-first-tank-body aria-live="polite">
          @if (path.current; as step) {
            <h2 class="path__title">{{ path.currentNumber }}. {{ t(keys[step.id].title) }}</h2>
            <p>{{ t(keys[step.id].action) }}</p>
            <p class="path__why">
              <b>{{ t('path.why') }}</b> {{ t(keys[step.id].why) }}
            </p>
            <button
              type="button"
              class="path__link"
              data-first-tank-link
              (click)="follow(step.link)"
            >
              {{ t(keys[step.id].link) }}
            </button>
          } @else {
            <h2 class="path__title">{{ t('path.doneTitle') }}</h2>
            <p>{{ t('path.doneText') }}</p>
          }
          <button
            type="button"
            class="path__buy"
            data-first-tank-buy
            [attr.aria-expanded]="buyOpen()"
            (click)="openBuy()"
            #buyButton
          >
            {{ t('path.buy') }}
          </button>
          <button type="button" class="path__hide" data-first-tank-hide (click)="hide()">
            {{ t('path.hide') }}
          </button>
          <button
            type="button"
            class="path__hide"
            data-first-tank-about
            aria-haspopup="dialog"
            (click)="about.show()"
          >
            {{ t('path.about') }}
          </button>
        </div>
      }
    </aside>
    @if (buyOpen()) {
      <app-purchase-verdict (closed)="closeBuy()" />
    }
  }`,
  imports: [PixelIcon, PurchaseVerdict],
  styleUrl: './first-tank-path.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.path-host--buy-open]': 'buyOpen()' },
})
export class FirstTankPath {
  /** Chevron dessiné (#724), à la place des flèches de texte ▸ ▾. */
  protected readonly chevron = CHEVRON_ICON_PIXELS;
  protected readonly chevronGrid = LEVEL_ICON_GRID;

  /** Textes de l'interface (#1009, ADR 0212). */
  protected readonly t = inject(I18n).t;
  /** Textes de chaque étape, par clé du catalogue (#1010). */
  protected readonly keys = FIRST_TANK_STEP_KEYS;
  private readonly prefs = inject(FirstTankPathPrefs);
  private readonly guide = inject(BeginnerGuideState);
  /** Page « À propos » (#922), ouverte depuis l'accueil du parcours. */
  protected readonly about = inject(AboutState);
  private readonly injector = inject(Injector);
  private readonly buyButton = viewChild<ElementRef<HTMLElement>>('buyButton');

  /** Verdict « avant d'acheter » ouvert (#981). */
  protected readonly buyOpen = signal(false);

  /** Parcours du bac affiché (`null` : non proposé pour ce bac). */
  readonly view = input<FirstTankPathView | null>(null);
  /** Renvoi vers une page du wiki. */
  readonly wikiPageRequested = output<GuidePage>();

  /** Parcours à afficher : rien s'il n'est pas proposé ou s'il a été masqué. */
  protected readonly shown = computed(() => (this.prefs.mode() === 'masque' ? null : this.view()));
  protected readonly expanded = computed(() => this.prefs.mode() === 'ouvert');

  protected toggle(): void {
    this.prefs.setMode(this.expanded() ? 'replie' : 'ouvert');
  }

  protected hide(): void {
    this.prefs.setMode('masque');
  }

  protected openBuy(): void {
    this.buyOpen.set(true);
  }

  /** Referme le verdict et rend le focus au bouton qui l'a ouvert. */
  protected closeBuy(): void {
    this.buyOpen.set(false);
    afterNextRender(() => this.buyButton()?.nativeElement.focus(), { injector: this.injector });
  }

  protected follow(link: FirstTankLink): void {
    if (link.kind === 'wiki') {
      this.wikiPageRequested.emit(link.page);
    } else {
      this.guide.show(link.topic);
    }
  }
}
