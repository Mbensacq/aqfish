import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';

import { PurchaseVerdict } from '../purchase-verdict/purchase-verdict';
import { postHostHeightToParent } from './embed-height';
import { fullTankUrl } from './embed-mode';
import { EMBED_TEXTS } from './embed-texts';

/**
 * Module « avant d'acheter » intégrable (#918, ADR 0211), ouvert par `#integrer` à la place du
 * simulateur : le verdict du bac envisagé (`ui/purchase-verdict`, ADR 0206 et 0209) seul, sans
 * scène 3D, réglages ni décor, pour une `iframe` sur le site d'une association. Aucun stockage,
 * aucun cookie, aucune requête hors des fichiers du site ; la hauteur est envoyée au site
 * parent (`embed-height.ts`). « Ouvrir dans aqfish » mène au bac complet dans un nouvel onglet.
 */
@Component({
  selector: 'app-embed',
  template: `<header class="embed__bar">
      <p class="embed__brand">
        <b>{{ texts.brand }}</b> · <span>{{ texts.tagline }}</span>
      </p>
      <a class="embed__open" data-embed-open [href]="fullTankUrl" target="_blank" rel="noopener"
        >{{ texts.openFull }} <span class="embed__hint">{{ texts.openFullHint }}</span></a
      >
    </header>
    <main data-embed>
      <app-purchase-verdict [embedded]="true" />
    </main>
    <footer class="embed__footer">
      <p data-embed-privacy>{{ texts.privacy }}</p>
      <p>{{ texts.licence }}</p>
    </footer>`,
  styleUrl: './embed-page.scss',
  imports: [PurchaseVerdict],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmbedPage {
  protected readonly texts = EMBED_TEXTS;
  protected readonly fullTankUrl: string;

  constructor() {
    const document = inject(DOCUMENT);
    document.title = EMBED_TEXTS.documentTitle;
    this.fullTankUrl = document.defaultView ? fullTankUrl(document.defaultView.location) : './';
    postHostHeightToParent();
  }
}
