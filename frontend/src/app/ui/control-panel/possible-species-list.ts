import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';

import type { CareMode } from '../../sim/care-mode';
import type { PossibleSpecies } from '../../sim/possible-species';
import { possibleSpeciesCartel } from '../../sim/possible-species-text';
import { I18n } from '../i18n/i18n';

/** Numéro de la dernière instance, pour un `id` de liste unique dans la page (#820). */
let lastListNumber = 0;

/**
 * Liste des espèces encore possibles pour le bac courant (issue #818, tranche 2 de #730,
 * `docs/ECOSYSTEME.md` § 3.2), dans la section « Population » : un bouton « Espèces encore
 * possibles » (disclosure, `aria-expanded`, fermé au départ) ouvre la liste triée
 * (compatibles, précautions, incompatibles), chaque espèce en cartel (`docs/INTERFACE.md`) :
 * nom en gras, nom scientifique en italique, verdict et nombre restant, puis chaque raison avec
 * sa source ou « approximation de jeu ». Masquée en mode décor (aucune contrainte).
 *
 * Le calcul est fait par l'hôte au relevé des effectifs (`possibleSpecies`) ; le composant ne
 * fait que mettre en texte (`computed`), jamais dans la boucle d'affichage.
 */
@Component({
  selector: 'app-possible-species-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './possible-species-list.scss',
  template: `
    @if (careMode() !== 'decor' && cartels().length > 0) {
      <button
        type="button"
        class="possible__toggle"
        [attr.aria-controls]="listId"
        [attr.aria-expanded]="open()"
        data-possible-toggle
        (click)="open.set(!open())"
      >
        {{ t('possible.toggle', { possible: possibleCount(), total: cartels().length }) }}
      </button>
      @if (open()) {
        <ul class="possible__list" [id]="listId" data-possible-list>
          @for (cartel of cartels(); track cartel.species) {
            <li
              class="possible__item"
              [attr.data-possible-species]="cartel.species"
              [attr.data-possible-level]="cartel.level"
            >
              <p class="possible__head">
                <b>{{ cartel.name }}</b> · <i>{{ cartel.scientificName }}</i> —
                <span class="possible__summary">{{ cartel.summary }}</span>
              </p>
              @for (reason of cartel.reasons; track $index) {
                <p class="possible__reason" data-possible-reason>{{ reason }}</p>
              }
            </li>
          }
        </ul>
      }
    }
  `,
})
export class PossibleSpeciesList {
  /** Espèces du milieu, triées par verdict (fournies par l'hôte). */
  readonly entries = input<readonly PossibleSpecies[]>([]);
  /** Mode du bac : rien à afficher en décor. */
  readonly careMode = input<CareMode>('soins');

  /** `id` de la liste, unique par instance (fiche, pièce…), visé par `aria-controls`. */
  protected readonly listId = `especes-possibles-${++lastListNumber}`;
  /** Liste ouverte (fermée au départ). */
  protected readonly open = signal(false);
  /** Cartels de la liste, recalculés seulement quand les espèces changent. */
  protected readonly cartels = computed(() => this.entries().map(possibleSpeciesCartel));
  /** Espèces qu'on peut encore ajouter : non incompatibles, avec de la place. */
  protected readonly t = inject(I18n).t;
  protected readonly possibleCount = computed(
    () => this.entries().filter((e) => e.level !== 'incompatible' && e.remaining > 0).length,
  );
}
