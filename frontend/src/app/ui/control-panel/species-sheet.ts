import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

import type { AgeSpan } from '../../sim/aging-text';
import { ageRowsIn } from '../advice-texts/advice-texts';
import type { CatalogEntry } from '../../sim/species-catalog';
import { followLabel } from '../follow/follow-label';
import { I18n } from '../i18n/i18n';
import { sheetNotesIn, sheetRowsIn } from '../sheet-texts/sheet-texts';
import { FollowStore } from '../follow/follow-store';
import { SourceText } from '../source-text/source-text';

/**
 * Fiche d'une espèce (#237), ouverte sous sa ligne dans la section « Population » du panneau
 * de réglages : une région titrée, les notes (#269 ; mise en garde ou information, #1440), puis chaque valeur avec son
 * statut (source ou approximation de jeu) en petit dessous, ses adresses et la documentation
 * du projet en liens comme dans le wiki (#995), et « Fermer la fiche ».
 *
 * Sortie du panneau (#255, #216) : le panneau garde l'état (une seule fiche ouverte) et le
 * retour du focus au bouton « Fiche » ; la fiche signale seulement sa fermeture (Échap dans
 * la fiche, avec l'évènement pour l'arrêter, ou le bouton, sans évènement). L'hôte est la
 * région elle-même : mêmes attributs qu'avant l'extraction (`data-species-sheet`…).
 */
@Component({
  selector: 'app-species-sheet',
  imports: [SourceText],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'region',
    '[id]': "'fiche-' + entry().species",
    '[attr.aria-labelledby]': "'fiche-titre-' + entry().species",
    '[attr.data-species-sheet]': 'entry().species',
    '(keydown.escape)': 'closed.emit($event)',
  },
  template: `
    <h3 class="species-sheet__title" [id]="'fiche-titre-' + entry().species">
      {{ t('sheet.title', { name: entry().name }) }}
      <span class="species-sheet__latin">{{ entry().scientificName }}</span>
    </h3>
    <!-- Notes de la fiche (#269) ; une mise en garde l'annonce en toutes lettres (#1440). -->
    @for (item of notes(); track item.text) {
      <p class="species-sheet__note" [attr.data-sheet-note]="item.kind">
        @if (item.kind === 'caution') {
          <strong class="species-sheet__caution">{{ t('sheet.caution') }}</strong>
        }
        {{ item.text }}
        <small class="species-sheet__status"
          ><app-source-text [text]="item.status" [documents]="item.documents"
        /></small>
      </p>
    }
    <dl class="species-sheet__list">
      @for (row of rows(); track row.field) {
        <div class="species-sheet__row" [attr.data-sheet-field]="row.field">
          <dt>{{ row.label }}</dt>
          <dd>
            {{ row.value }}
            <small class="species-sheet__status" data-sheet-status
              ><app-source-text [text]="row.status" [documents]="row.documents"
            /></small>
          </dd>
        </div>
      }
    </dl>
    <!-- Suivi par la caméra (#893) : seulement s'il y a un animal de l'espèce dans le bac. -->
    @if (ages() !== undefined) {
      <button
        type="button"
        class="species-sheet__close"
        data-sheet-follow
        (click)="follow.follow(entry().species)"
      >
        {{ followName() }}
      </button>
    }
    <button
      type="button"
      class="species-sheet__close"
      data-sheet-close
      (click)="closed.emit(undefined)"
    >
      {{ t('sheet.close') }}
    </button>
  `,
  styleUrl: './species-sheet.scss',
})
export class SpeciesSheet {
  /** Espèce de la fiche, telle que le catalogue de l'environnement la décrit. */
  readonly entry = input.required<CatalogEntry>();
  /** Âges extrêmes de l'espèce dans le bac (#857) ; absents : aucun animal de l'espèce. */
  readonly ages = input<AgeSpan | undefined>(undefined);
  /** Demande de fermeture : l'évènement Échap à arrêter, ou `undefined` (bouton). */
  readonly closed = output<Event | undefined>();

  protected readonly t = inject(I18n).t;
  protected readonly follow = inject(FollowStore);
  protected readonly followName = computed(() => followLabel(this.entry().species, this.t));
  protected readonly notes = computed(() => sheetNotesIn(this.t, this.entry().species));
  /** Lignes de la fiche, puis l'âge dans le bac et la durée de vie moyenne (#857, #1093). */
  protected readonly rows = computed(() => [
    ...sheetRowsIn(this.t, this.entry().species),
    ...ageRowsIn(this.t, this.entry().species, this.ages()),
  ]);
}
