import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';

import { SPECIES, type SpeciesId } from '../../sim/species';
import { I18n } from '../i18n/i18n';
import { AnimalSpotStore } from './animal-spot-store';

/** Décalage du cartel par rapport au pointeur, en pixels CSS : il ne masque pas l'animal. */
export const CARTEL_OFFSET_PX = 14;
/** Place réservée au cartel pour le garder dans la fenêtre, en pixels CSS. */
export const CARTEL_BOX_PX = { width: 240, height: 96 } as const;
/** Marge entre le cartel et le bord de la fenêtre, en pixels CSS. */
export const CARTEL_MARGIN_PX = 8;

/**
 * Coin haut gauche du cartel montré pour un pointeur en (`x`, `y`) dans une fenêtre de
 * `width` × `height` pixels CSS : en bas à droite du pointeur, ramené dans la fenêtre.
 */
export function cartelPosition(
  x: number,
  y: number,
  width: number,
  height: number,
): { readonly left: number; readonly top: number } {
  const maxLeft = width - CARTEL_BOX_PX.width - CARTEL_MARGIN_PX;
  const maxTop = height - CARTEL_BOX_PX.height - CARTEL_MARGIN_PX;
  return {
    left: Math.max(CARTEL_MARGIN_PX, Math.min(x + CARTEL_OFFSET_PX, maxLeft)),
    top: Math.max(CARTEL_MARGIN_PX, Math.min(y + CARTEL_OFFSET_PX, maxTop)),
  };
}

/**
 * Cartel de l'animal sous le pointeur (issue #919, `docs/EDITION-GRAND-PUBLIC.md` § 4) : nom
 * courant en gras, nom scientifique en italique et lien « Fiche » vers le wiki
 * (`docs/INTERFACE.md`, « Le cartel »). Au survol à la souris ou au toucher ; il ne bouge
 * pas et ne s'anime pas (« Réduire les mouvements » n'a rien à retirer).
 */
@Component({
  selector: 'app-animal-cartel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (shown(); as cartel) {
      <div
        class="animal-cartel"
        data-animal-cartel
        [attr.data-animal-id]="cartel.id"
        [attr.data-species]="cartel.species"
        [style.left.px]="cartel.left"
        [style.top.px]="cartel.top"
        (pointerenter)="store.hold(true)"
        (pointerleave)="store.hold(false)"
      >
        <p class="animal-cartel__name">{{ cartel.name }}</p>
        <p class="animal-cartel__latin">{{ cartel.scientificName }}</p>
        <button
          type="button"
          class="animal-cartel__sheet"
          data-action="fiche-animal"
          [attr.aria-label]="t('cartel.sheetLabel', { name: cartel.name })"
          (click)="openSheet(cartel.species)"
        >
          {{ t('cartel.sheet') }}
        </button>
      </div>
    }
  `,
  styleUrl: './animal-cartel.scss',
})
export class AnimalCartel {
  protected readonly store = inject(AnimalSpotStore);
  protected readonly t = inject(I18n).t;
  private readonly window = inject(DOCUMENT).defaultView;
  /** Fiche du wiki demandée pour l'espèce de l'animal montré. */
  readonly sheetRequested = output<SpeciesId>();

  /** Contenu et place du cartel, `null` sans animal désigné. */
  protected readonly shown = computed(() => {
    const spot = this.store.spot();
    if (spot === null) {
      return null;
    }
    const { name, scientificName } = SPECIES[spot.species];
    const width = this.window?.innerWidth ?? Number.POSITIVE_INFINITY;
    const height = this.window?.innerHeight ?? Number.POSITIVE_INFINITY;
    const place = cartelPosition(spot.clientX, spot.clientY, width, height);
    return { id: spot.id, species: spot.species, name, scientificName, ...place };
  });

  protected openSheet(species: SpeciesId): void {
    this.store.clear();
    this.sheetRequested.emit(species);
  }
}
