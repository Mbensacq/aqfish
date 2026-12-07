import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

import type { PurchaseLine } from '../../sim/purchase-verdict';
import type { MessageParams } from '../../core/i18n/i18n';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n } from '../i18n/i18n';
import {
  purchaseLevelLabel,
  purchaseLineView,
  type PurchaseLineView,
} from '../purchase-texts/purchase-texts';

/** Texte de la source d'une ligne, tel qu'affiché, traduit par `t` (#1009, #1053). */
export function purchaseSourceText(
  line: PurchaseLine,
  t: (key: MessageKey, params?: MessageParams) => string,
): string {
  return purchaseLineView(t, line).source;
}

/**
 * Lignes de cartel du verdict « avant d'acheter » (#981, ADR 0206) et du résumé des trois mois
 * en accéléré (#996, ADR 0209) : niveau en toutes lettres, sujet et raison, source.
 */
@Component({
  selector: 'app-purchase-lines',
  template: `<ul class="buy__lines" [attr.aria-label]="label()">
    @for (line of lines(); track $index) {
      @let view = viewOf(line);
      <li
        [class]="'buy__line buy__line--' + line.level"
        [attr.data-topic]="line.topic"
        [attr.data-level]="line.level"
      >
        <span class="buy__level">{{ levelLabel(line.level) }}</span>
        <span class="buy__text"
          ><b>{{ view.subject }}</b
          >{{ colon() }}{{ view.text }}</span
        >
        <span class="buy__source">{{ view.source }}</span>
      </li>
    }
  </ul>`,
  styleUrl: './purchase-lines.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PurchaseLines {
  private readonly i18n = inject(I18n);
  private readonly t = this.i18n.t;
  /** Deux-points de la langue : précédé d'une espace en français, collé en anglais. */
  protected readonly colon = computed(() => (this.i18n.locale() === 'fr' ? ' : ' : ': '));

  /** Lignes à afficher, dans l'ordre. */
  readonly lines = input.required<readonly PurchaseLine[]>();
  /** Nom accessible de la liste. */
  readonly label = input.required<string>();

  protected levelLabel(level: PurchaseLine['level']): string {
    return purchaseLevelLabel(this.t, level);
  }

  protected viewOf(line: PurchaseLine): PurchaseLineView {
    return purchaseLineView(this.t, line);
  }
}
