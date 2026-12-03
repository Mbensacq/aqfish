import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import {
  GAME_APPROXIMATION_LABEL,
  PURCHASE_LEVEL_LABELS,
  type PurchaseLine,
} from '../../sim/purchase-verdict';

/** Texte de la source d'une ligne, tel qu'affiché. */
export function purchaseSourceText(line: Pick<PurchaseLine, 'source'>): string {
  return line.source === GAME_APPROXIMATION_LABEL
    ? 'Approximation de jeu'
    : `Source : ${line.source}`;
}

/**
 * Lignes de cartel du verdict « avant d'acheter » (#981, ADR 0206) et du résumé des trois mois
 * en accéléré (#996, ADR 0209) : niveau en toutes lettres, sujet et raison, source.
 */
@Component({
  selector: 'app-purchase-lines',
  template: `<ul class="buy__lines" [attr.aria-label]="label()">
    @for (line of lines(); track $index) {
      <li
        [class]="'buy__line buy__line--' + line.level"
        [attr.data-topic]="line.topic"
        [attr.data-level]="line.level"
      >
        <span class="buy__level">{{ levelLabel(line.level) }}</span>
        <span class="buy__text"
          ><b>{{ capitalized(line.subject) }}</b> : {{ line.text }}</span
        >
        <span class="buy__source">{{ sourceText(line) }}</span>
      </li>
    }
  </ul>`,
  styleUrl: './purchase-lines.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PurchaseLines {
  /** Lignes à afficher, dans l'ordre. */
  readonly lines = input.required<readonly PurchaseLine[]>();
  /** Nom accessible de la liste. */
  readonly label = input.required<string>();

  protected levelLabel(level: PurchaseLine['level']): string {
    return PURCHASE_LEVEL_LABELS[level];
  }

  protected capitalized(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  protected sourceText(line: PurchaseLine): string {
    return purchaseSourceText(line);
  }
}
