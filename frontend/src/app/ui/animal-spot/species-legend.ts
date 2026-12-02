import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';

import { NO_FISH, SPECIES_IDS, type PopulationCounts } from '../../sim/population';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { SPECIES_LABELS } from '../../sim/species-catalog';

/** Ligne de la légende : une espèce présente dans le bac et son effectif. */
export interface LegendEntry {
  readonly species: SpeciesId;
  readonly name: string;
  readonly scientificName: string;
  readonly count: number;
  /** Nom accessible du bouton : « Montrer les 12 néons ». */
  readonly showLabel: string;
}

/** Nom accessible du bouton d'une espèce : « Montrer le néon », « Montrer les 12 néons ». */
export function showSpeciesLabel(species: SpeciesId, count: number): string {
  const { singular, plural, feminine } = SPECIES_LABELS[species];
  if (count === 1) {
    return `Montrer ${feminine ? 'la' : 'le'} ${singular}`;
  }
  return `Montrer les ${count} ${plural}`;
}

/**
 * Espèces présentes dans le bac (effectif > 0), dans l'ordre du catalogue (`SPECIES`), avec
 * leur effectif : la légende (#919). Vide pour un bac sans animal.
 */
export function legendEntries(population: PopulationCounts): readonly LegendEntry[] {
  return SPECIES_IDS.filter((species) => population[species] > 0).map((species) => ({
    species,
    name: SPECIES[species].name,
    scientificName: SPECIES[species].scientificName,
    count: population[species],
    showLabel: showSpeciesLabel(species, population[species]),
  }));
}

/**
 * Légende des espèces présentes (issue #919, `docs/EDITION-GRAND-PUBLIC.md` § 4) : repliée par
 * défaut ; dépliée, une ligne par espèce avec son effectif, qui suit les ajouts et retraits. Un
 * clic sur une espèce met ses individus en évidence quelques secondes (repère fixe, sans
 * mouvement : « Réduire les mouvements » n'a rien à retirer).
 */
@Component({
  selector: 'app-species-legend',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="species-legend" data-species-legend aria-label="Légende des espèces">
      <button
        type="button"
        class="species-legend__toggle"
        data-legend-toggle
        [attr.aria-expanded]="open()"
        aria-controls="legende-especes"
        (click)="open.set(!open())"
      >
        Légende
      </button>
      @if (open()) {
        <div id="legende-especes" class="species-legend__panel">
          @if (entries().length === 0) {
            <p class="species-legend__empty">Aucun animal dans le bac.</p>
          } @else {
            <p class="species-legend__hint">
              Cliquer sur une espèce pour voir où sont ses individus.
            </p>
            <ul class="species-legend__list">
              @for (entry of entries(); track entry.species) {
                <li>
                  <button
                    type="button"
                    class="species-legend__entry"
                    [attr.data-legend-species]="entry.species"
                    [attr.aria-label]="entry.showLabel"
                    (click)="highlightRequested.emit(entry.species)"
                  >
                    <span class="species-legend__name">{{ entry.name }}</span>
                    <span class="species-legend__latin">{{ entry.scientificName }}</span>
                    <span class="species-legend__count" data-legend-count>{{ entry.count }}</span>
                  </button>
                </li>
              }
            </ul>
          }
        </div>
      }
    </section>
  `,
  styleUrl: './species-legend.scss',
})
export class SpeciesLegend {
  /** Effectifs du bac affiché. */
  readonly population = input<PopulationCounts>(NO_FISH);
  /** Mise en évidence des individus d'une espèce demandée. */
  readonly highlightRequested = output<SpeciesId>();
  /** Légende dépliée. */
  readonly open = signal(false);
  protected readonly entries = computed(() => legendEntries(this.population()));
}
