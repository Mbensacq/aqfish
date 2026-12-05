import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import type { ShareOffer as ShareOfferData } from '../aquarium-host/aquarium-host';
import { DASHBOARD_COLORS } from '../dashboard-frame/dashboard-frame';
import { I18n, type Translate } from '../i18n/i18n';

/**
 * Texte de la proposition d'import d'un aquarium partagé (#426). La traduction `t` vient de
 * l'appelant (`I18n.t`, #1030).
 */
export function shareOfferText(
  offer: Extract<ShareOfferData, { kind: 'offre' }>,
  t: Translate,
): string {
  const animals =
    offer.animals === 1
      ? t('share.animals.one')
      : t('share.animals.many', { count: offer.animals });
  const tanks =
    offer.tanks === 1 ? t('share.tanks.one') : t('share.tanks.many', { count: offer.tanks });
  return t('share.offer', { environment: offer.environment, animals, tanks });
}

/**
 * Bandeau d'un lien partagé (#426, ADR 0105) : propose « Importer cet aquarium » ou
 * « Ignorer » (rien n'est remplacé sans confirmation), ou affiche la raison du refus d'un lien
 * invalide. Couleurs de l'interface (`DASHBOARD_COLORS`, docs/DA.md « Interface »).
 */
@Component({
  selector: 'app-share-offer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (offer(); as current) {
      @if (current.kind === 'offre') {
        <section
          class="share-offer"
          role="alertdialog"
          aria-labelledby="share-offer-text"
          data-share-offer
        >
          <p id="share-offer-text" class="share-offer__text">{{ text() }}</p>
          <div class="share-offer__buttons">
            <button
              type="button"
              class="share-offer__button share-offer__button--primary"
              (click)="accepted.emit()"
            >
              {{ t('share.import') }}
            </button>
            <button type="button" class="share-offer__button" (click)="dismissed.emit()">
              {{ t('share.ignore') }}
            </button>
          </div>
        </section>
      } @else {
        <section class="share-offer" role="alert" data-share-error>
          <p class="share-offer__text share-offer__text--error">{{ current.text }}</p>
          <div class="share-offer__buttons">
            <button type="button" class="share-offer__button" (click)="dismissed.emit()">
              {{ t('share.close') }}
            </button>
          </div>
        </section>
      }
    }
  `,
  styleUrl: './share-offer.scss',
  host: {
    '[style.--dashboard-background]': 'colors.background',
    '[style.--dashboard-ink]': 'colors.ink',
    '[style.--dashboard-error]': 'colors.rouge',
  },
})
export class ShareOffer {
  /** Lien reçu (fourni par l'hôte) ; `null` : rien à afficher. */
  readonly offer = input<ShareOfferData | null>(null);
  /** « Importer cet aquarium ». */
  readonly accepted = output<void>();
  /** « Ignorer » ou « Fermer ». */
  readonly dismissed = output<void>();

  protected readonly colors = DASHBOARD_COLORS;
  protected readonly t = inject(I18n).t;
  protected readonly text = computed(() => {
    const offer = this.offer();
    return offer?.kind === 'offre' ? shareOfferText(offer, this.t) : '';
  });
}
