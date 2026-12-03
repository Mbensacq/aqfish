import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { sourceSegments } from './source-segments';

/**
 * Texte d'un statut de sourçage (#922) : « Source : … » avec ses adresses et la documentation
 * du projet en liens (ouverts dans un nouvel onglet ; la documentation mène au document cité,
 * #993), ou « Approximation de jeu ». Le texte lu
 * reste celui de `text`, à l'identique.
 */
@Component({
  selector: 'app-source-text',
  // Sans blanc entre les morceaux : le texte lu est `text` à l'identique.
  // prettier-ignore
  template: `@for (segment of segments(); track $index) {@if (segment.href; as href) {<a class="source-text__link" [href]="href" target="_blank" rel="noopener noreferrer">{{ segment.text }}</a>} @else {<ng-container>{{ segment.text }}</ng-container>}}`,
  styles: `
    .source-text__link {
      color: inherit;
      overflow-wrap: anywhere;
      text-decoration: underline;
      text-underline-offset: 2px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SourceText {
  readonly text = input.required<string>();
  /** Documents du dépôt cités par le statut, dans l'ordre (#993) : cibles des liens. */
  readonly documents = input<readonly string[]>([]);
  protected readonly segments = computed(() => sourceSegments(this.text(), this.documents()));
}
