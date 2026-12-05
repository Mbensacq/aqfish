import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  Injector,
} from '@angular/core';

import { I18n } from '../i18n/i18n';
import { trapTab } from '../settings-window/focus-trap';
import { ABOUT_SECTIONS, aboutHref, type AboutLink } from './about-content';
import { AboutState } from './about-state';

/** Identifiant du titre du dialogue (cible de `aria-labelledby`). */
export const ABOUT_TITLE_ID = 'a-propos-titre';

/**
 * Page « À propos » (#922, `docs/EDITION-GRAND-PUBLIC.md` § 9) : dialogue modal, centré,
 * au-dessus des réglages, avec ce qu'est aqfish, comment il est fait, ses sources, sa licence,
 * sa confidentialité et sa déclaration d'accessibilité (`about-content.ts`).
 *
 * Clavier : le focus entre sur le dialogue, Tab et Maj+Tab y tournent, Échap ferme ; le focus
 * revient à l'élément qui l'avait ouvert (`AboutState`). Les touches frappées dans le dialogue
 * ne vont ni aux raccourcis de l'application ni à la fenêtre des réglages. Un clic sur le voile
 * ferme aussi.
 */
@Component({
  selector: 'app-about-page',
  template: `@if (state.open()) {
    <div class="about__backdrop" data-about-backdrop aria-hidden="true"></div>
    <div
      class="about"
      role="dialog"
      aria-modal="true"
      [attr.aria-labelledby]="titleId"
      tabindex="-1"
      data-about-page
      (keydown)="onKeydown($event)"
    >
      <div class="about__header">
        <h2 class="about__title" [id]="titleId">{{ t('about.title') }}</h2>
        <button type="button" class="about__button" data-about-close (click)="state.hide()">
          {{ t('about.close') }}
        </button>
      </div>
      @for (section of sections; track section.id) {
        <section class="about__section" [attr.data-about-section]="section.id">
          <h3 class="about__heading">{{ t(section.title) }}</h3>
          @for (paragraph of section.paragraphs; track $index) {
            <p>{{ t(paragraph) }}</p>
          }
          @for (link of section.links; track link.href) {
            <p>
              <a
                class="about__link"
                [href]="href(link)"
                target="_blank"
                rel="noopener noreferrer"
                >{{ t(link.label) }}</a
              >
            </p>
          }
        </section>
      }
    </div>
  }`,
  styleUrl: './about-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(click)': 'onClick($event)' },
})
export class AboutPage {
  protected readonly state = inject(AboutState);
  private readonly i18n = inject(I18n);
  /** Textes de la page (#1018, ADR 0212). */
  protected readonly t = this.i18n.t;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly titleId = ABOUT_TITLE_ID;
  protected readonly sections = ABOUT_SECTIONS;

  /** Adresse d'un lien dans la langue de l'interface. */
  protected href(link: AboutLink): string {
    return aboutHref(link, this.i18n.locale());
  }

  constructor() {
    effect(() => {
      if (this.state.open()) {
        afterNextRender(() => this.dialog()?.focus({ preventScroll: true }), {
          injector: this.injector,
        });
      }
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Dialogue modal : aucune touche ne va aux raccourcis de l'application ni aux réglages.
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.state.hide();
      return;
    }
    const dialog = this.dialog();
    if (dialog !== null) {
      trapTab(event, dialog);
    }
  }

  /** Clic sur le voile (hors du dialogue) : ferme la page. */
  protected onClick(event: Event): void {
    if (event.target instanceof HTMLElement && event.target.hasAttribute('data-about-backdrop')) {
      this.state.hide();
    }
  }

  private dialog(): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-about-page]');
  }
}
