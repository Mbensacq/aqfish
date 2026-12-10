import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import { GUIDE_PAGE_TITLES, type GuidePage } from '../../sim/care-guide';
import type { TreatmentNotice as Notice } from '../../sim/treatment-text';
import { I18n } from '../i18n/i18n';
import { treatmentGestureTextIn } from '../treatment-texts/treatment-texts';

/**
 * Titre de la page du wiki que citent, en français, les messages sans description, affichés tels
 * que `sim/` les compose : celui du guide de `sim/`. Depuis #1102, tous les gestes du panneau
 * « Soins » sont décrits ; le repli reste pour un message qui ne le serait pas.
 */
const FRENCH_PRODUCTS_TITLE = GUIDE_PAGE_TITLES.produits;

/**
 * Message du dernier geste de soin (#361), dans la section « Soins » du panneau : le texte,
 * puis la mise en garde éventuelle.
 *
 * Composant à part (#490) : il était une bulle à droite du panneau en deux colonnes ; dans la
 * fenêtre des réglages (#722), c'est une ligne de la section. L'hôte porte les classes et
 * attributs d'avant (`control-panel__message`, `data-treatment-message`).
 *
 * Le renvoi « voir la page « Produits et traitements » du wiki » (amorce de bactéries,
 * conditionneur, traitements) est un lien (#554) : il ouvre cette page du wiki, comme le
 * bouton de la pharmacie. Le texte lu reste le même.
 */
@Component({
  selector: 'app-treatment-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'status' },
  template: `
    @if (parts(); as part) {
      {{ part.before
      }}<button
        type="button"
        class="treatment-notice__link"
        data-products-link
        (click)="wikiPageRequested.emit('produits')"
      >
        {{ part.title }}</button
      >{{ part.after }}
    } @else {
      {{ text() }}
    }
    @if (warning(); as warning) {
      <span class="treatment-notice__warning" data-treatment-warning>{{ warning }}</span>
    }
  `,
  styleUrl: './treatment-notice.scss',
})
export class TreatmentNotice {
  /** Message à afficher (accepté ou refusé, mise en garde éventuelle). */
  readonly notice = input.required<Notice>();
  /** Lien « Produits et traitements » du message (#554) : l'application ouvre cette page. */
  readonly wikiPageRequested = output<GuidePage>();

  private readonly t = inject(I18n).t;

  /** Texte du message dans la langue de l'interface s'il est décrit (#1082), sinon tel quel. */
  protected readonly text = computed(() => {
    const { texts, text } = this.notice();
    return texts === undefined ? text : treatmentGestureTextIn(this.t, texts);
  });

  /** Mise en garde dans la langue de l'interface si elle est décrite, sinon telle quelle. */
  protected readonly warning = computed(() => {
    const { warningTexts, warning } = this.notice();
    return warningTexts === undefined ? warning : treatmentGestureTextIn(this.t, warningTexts);
  });

  /**
   * Texte avant et après le titre cité entre guillemets, et ce titre, ou `null` si le message ne
   * renvoie pas au wiki. Le titre est cherché dans la langue de l'interface, puis en français
   * (message sans description), entre guillemets français ou anglais.
   */
  protected readonly parts = computed(() => {
    const text = this.text();
    for (const title of [this.t('guides.title.produits'), FRENCH_PRODUCTS_TITLE]) {
      for (const quote of [`« ${title} »`, `“${title}”`]) {
        const at = text.indexOf(quote);
        if (at >= 0) {
          // Les guillemets restent du texte : seul le titre est le lien.
          const start = at + quote.indexOf(title);
          const end = start + title.length;
          return { before: text.slice(0, start), title, after: text.slice(end) };
        }
      }
    }
    return null;
  });
}
