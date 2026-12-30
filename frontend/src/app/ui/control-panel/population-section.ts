import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';

import { NO_AGES, type AgeReadout } from '../../sim/aging-text';
import type { CareMode } from '../../sim/care-mode';
import { unsuitableAnimals } from '../../sim/care-return';
import { mixWarnings } from '../../sim/compatibility';
import { DEFAULT_ENVIRONMENT_ID, type EnvironmentId } from '../../sim/environment';
import { NO_FISH, type PopulationCounts } from '../../sim/population';
import { possibleReasonText } from '../../sim/possible-species-text';
import type { SpeciesId } from '../../sim/species';
import type { CatalogEntry, SpeciesLabels } from '../../sim/species-catalog';
import { mixWarningTextIn, speciesLabelsIn } from '../catalog-texts/catalog-texts';
import { addWarnings } from '../../sim/add-warnings';
import { addWarningTextIn, unsuitableLineIn } from '../arrival-texts/arrival-texts';
import { NO_CAPACITY, type CapacityShown } from '../../sim/capacity-shown';
import type { CapacityText } from '../../sim/capacity-text';
import { DEFAULT_WATER_READOUT, type WaterReadout } from '../../sim/water-quality';
import { panelCatalog } from './panel-views';
import {
  POPULATION_FILTERS,
  POPULATION_SORTS,
  allowedSliderShare,
  populationSummary,
  populationTiles,
  speciesCountText,
  type PopulationFilter,
  type PopulationSort,
} from './population-view';
import { PossibleSpeciesList } from './possible-species-list';
import { SpeciesSheet } from './species-sheet';
import { followLabel } from '../follow/follow-label';
import { FollowStore } from '../follow/follow-store';
import { I18n, type Translate } from '../i18n/i18n';
import { catalogIn } from '../species-texts/species-texts';
import { capacityTextIn } from '../tank-texts/tank-texts';
import { treatedWaterText } from '../treatment-texts/treatment-texts';
import { SectionLegend, SettingMark } from '../settings-window/settings-search-filter';

/** Nombre lu dans une valeur de formulaire ; une chaîne vide donne `NaN` (et non 0). */
function toNumber(value: string | number): number {
  return typeof value === 'string' && value.trim() === '' ? Number.NaN : Number(value);
}

/**
 * Effectif lu dans le champ numérique d'une espèce (une chaîne) : arrondi à l'entier le plus
 * proche et ramené dans [0, max] ; `null` pour une valeur vide ou non numérique.
 */
export function populationInput(value: string | number, max: number): number | null {
  const count = toNumber(value);
  if (!Number.isFinite(count)) {
    return null;
  }
  return Math.min(Math.max(Math.round(count), 0), Math.max(0, max));
}

/** Demande de réglage d'effectif émise par le panneau (#69). */
export interface PopulationRequest {
  readonly species: SpeciesId;
  readonly count: number;
}

/**
 * Nom accessible des boutons « − » et « + » : « Retirer un néon », « Ajouter une raie » (genre
 * porté par le catalogue, #95 ; `labels` n'est donné que par les tests, pour exercer le
 * féminin qu'aucune espèce ne porte plus, #284), dans la langue de `t`.
 */
export function speciesStepLabel(
  species: SpeciesId,
  delta: -1 | 1,
  t: Translate,
  labels?: Readonly<Record<SpeciesId, SpeciesLabels>>,
): string {
  const { singular: name, feminine } = labels?.[species] ?? speciesLabelsIn(t, species);
  if (delta < 0) {
    return feminine ? t('population.remove.feminine', { name }) : t('population.remove', { name });
  }
  return feminine ? t('population.add.feminine', { name }) : t('population.add', { name });
}

/** Vrai si le pluriel commence par une voyelle : « d’axolotls » plutôt que « de axolotls ». */
function elided(plural: string): boolean {
  return /^[aeiouyàâéèêëîïôûù]/.test(plural);
}

/**
 * Nom accessible du champ d'effectif : « Nombre de néons », « Nombre d’axolotls » (élision
 * devant une voyelle, #130), dans la langue de `t`.
 */
export function speciesCountLabel(species: SpeciesId, t: Translate): string {
  const plural = speciesLabelsIn(t, species).plural;
  return elided(plural)
    ? t('population.count.elided', { plural })
    : t('population.count', { plural });
}

/**
 * Nom accessible du curseur d'effectif (#189), distinct de celui du champ : « Curseur du
 * nombre de néons », « Curseur du nombre d’axolotls », dans la langue de `t`.
 */
export function speciesSliderLabel(species: SpeciesId, t: Translate): string {
  const plural = speciesLabelsIn(t, species).plural;
  return elided(plural)
    ? t('population.slider.elided', { plural })
    : t('population.slider', { plural });
}

/**
 * Section « Population » du panneau « Réglages » (#69, #189 ; sortie du panneau au #697).
 *
 * Par espèce, le nom sur sa ligne, puis « − », un curseur (échelle de 0 au maximum de
 * l'espèce, valeur ramenée au maximum fourni par l'hôte et réécrite), un champ numérique
 * (entier de 0 à ce maximum, validé à Entrée ou en quittant le champ, réglable aux flèches) et
 * « + ». À une borne, le bouton reste focalisable (`aria-disabled`) et sans effet.
 *
 * Fiches (#237) : à côté du nom, un bouton « Fiche » (disclosure, `aria-expanded`) ouvre sous
 * la ligne la fiche de l'espèce (`species-sheet.ts`). Une seule fiche ouverte à la fois ;
 * Échap ou « Fermer la fiche » la referme et rend le focus au bouton. Après un ajout, des
 * lignes d'avertissement sous la ligne de l'espèce si le bac ne lui convient pas.
 *
 * Tuiles (#723, `docs/INTERFACE.md` section 2) : une tuile par espèce du milieu (nom, nom
 * scientifique en italique, compteur, « Fiche »), filtres « Toutes », « Dans le bac »,
 * « Poissons », « Invertébrés » (boutons accolés, `aria-pressed`), tri (ordre du milieu, nom,
 * nombre, taille adulte : `population-view.ts`) et résumé « N animaux, M espèces ». Pendant une
 * recherche de la fenêtre, seules les espèces trouvées restent (`onlySpecies`) ; filtres, tri et
 * résumé ne restent que pour « Nombre par espèce » (marque `appSetting`, #768).
 *
 * L'hôte est le `fieldset` de la section, posé par le panneau (ADR 0161).
 */
@Component({
  // Sélecteur d'attribut : le `fieldset` reste l'enfant direct du panneau (ADR 0161).
  selector: 'fieldset[app-population-section]',
  imports: [PossibleSpeciesList, SpeciesSheet, SectionLegend, SettingMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './population-section.scss',
  template: `
    <legend class="control-panel__legend" appSectionLegend>{{ t('population.title') }}</legend>
    <!-- Plafond d'animaux de la pièce (#392, ADR 0096) : pourquoi « + » ne fait plus rien. -->
    @if (populationNotice(); as notice) {
      <p class="control-panel__note control-panel__warning" role="status" data-room-cap>
        {{ notice }}
      </p>
    }
    <!-- Capacité du bac (#809, ADR 0172) : occupation et volume d'eau réel, alerte d'un bac
         trop plein (sauvegarde chargée), jamais d'animal retiré. -->
    @if (capacity().texts.text; as line) {
      <p class="control-panel__note" data-capacity>{{ capacityText(line) }}</p>
    }
    @if (capacity().texts.alert; as alert) {
      <p class="control-panel__note control-panel__warning" role="status" data-capacity-alert>
        {{ capacityText(alert) }}
      </p>
    }
    <!-- Filtres, tri et résumé : parcourir les effectifs ; une recherche d’espèce ou de fiche
         ne garde que les tuiles (#768). -->
    <div class="population__toolbar" appSetting="speciesCount">
      <div class="population__filters" role="group" [attr.aria-label]="t('population.filters')">
        @for (choice of filters; track choice.id) {
          <button
            type="button"
            class="population__filter"
            [attr.aria-pressed]="filter() === choice.id"
            [attr.data-population-filter]="choice.id"
            (click)="filter.set(choice.id)"
          >
            {{ t(choice.label) }}
          </button>
        }
      </div>
      <label class="population__sort">
        {{ t('population.sort') }}
        <select
          class="population__sort-select"
          data-population-sort
          [value]="sort()"
          (change)="onSort($event)"
        >
          @for (choice of sorts; track choice.id) {
            <option [value]="choice.id" [selected]="sort() === choice.id">
              {{ t(choice.label) }}
            </option>
          }
        </select>
      </label>
    </div>
    <p class="population__summary" data-population-summary appSetting="speciesCount">
      {{ summary() }}
    </p>
    <div class="population__tiles">
      @for (entry of tiles(); track entry.species) {
        @let id = entry.species;
        <div class="control-panel__count population__tile" [attr.data-species]="id">
          <div class="control-panel__count-head">
            <label
              class="control-panel__count-label"
              [for]="'panneau-population-' + id"
              [attr.title]="entry.scientificName"
            >
              {{ entry.name }}
            </label>
            <button
              type="button"
              class="control-panel__tile-button"
              [attr.aria-label]="t('population.sheet.label', { name: entry.name })"
              [attr.aria-expanded]="openSheet() === id"
              [attr.aria-controls]="'fiche-' + id"
              [attr.data-sheet-toggle]="id"
              (click)="toggleSheet(id)"
              (keydown.escape)="closeSheet(id, $event)"
            >
              {{ t('population.sheet') }}
            </button>
            <!-- Suivi par la caméra (#893) : le premier animal vivant de l'espèce. -->
            <button
              type="button"
              class="control-panel__tile-button"
              [attr.aria-label]="followName(id)"
              [attr.aria-pressed]="followed() === id"
              [attr.aria-disabled]="population()[id] <= 0"
              [attr.data-follow-species]="id"
              (click)="followSpecies(id)"
            >
              {{ t('population.follow') }}
            </button>
          </div>
          <i class="population__scientific">{{ entry.scientificName }}</i>
          <button
            type="button"
            class="control-panel__step"
            [attr.aria-label]="stepLabel(id, -1)"
            [attr.aria-disabled]="population()[id] <= 0"
            (click)="step(id, -1)"
          >
            −
          </button>
          <!-- Curseur d'effectif (#189), entre « − » et le champ : échelle fixe de 0 au
             maximum de l'espèce ; la valeur est ramenée à la place restante (maximum
             fourni par l'hôte), et la portion au-delà est hachurée (#204). -->
          @let allowed = allowedShare(entry);
          <span
            class="population__slider"
            [class.population__slider--limited]="allowed !== null"
            [style.--allowed-share]="allowed"
          >
            <input
              class="control-panel__range control-panel__count-range"
              type="range"
              min="0"
              step="1"
              [attr.max]="entry.maxCount"
              [value]="population()[id]"
              [attr.aria-label]="slideLabel(id)"
              [attr.aria-valuetext]="slideValue(entry)"
              [attr.data-count-slider]="id"
              (input)="onCount(id, $event)"
            />
          </span>
          <input
            class="control-panel__number"
            type="number"
            inputmode="numeric"
            min="0"
            step="1"
            [id]="'panneau-population-' + id"
            [attr.aria-label]="countLabel(id)"
            [attr.max]="populationMax()[id]"
            [value]="population()[id]"
            (change)="onCount(id, $event)"
          />
          <button
            type="button"
            class="control-panel__step"
            [attr.aria-label]="stepLabel(id, 1)"
            [attr.aria-disabled]="population()[id] >= populationMax()[id]"
            (click)="step(id, 1)"
          >
            +
          </button>
        </div>
        <!-- Refus de capacité (#809) : pourquoi « + » ne fait plus rien pour cette espèce. -->
        @if ((lastAdded() === id || refused() === id) && capacity().texts.reasons[id]; as reason) {
          <p
            class="control-panel__note control-panel__warning population__wide"
            [attr.data-capacity-refusal]="id"
          >
            {{ capacityText(reason) }}
          </p>
        }
        <!-- Avertissements d'ajout (#237) : bac qui ne convient pas à l'espèce ajoutée. -->
        @if (lastAdded() === id) {
          @for (text of addTexts(); track text) {
            <p class="control-panel__note control-panel__warning population__wide" data-add-warning>
              {{ text }}
            </p>
          }
          <!-- Verdict sourcé de l'espèce ajoutée face aux présentes (#818, ADR 0174). -->
          @for (text of addVerdictTexts(); track text) {
            <p class="control-panel__note control-panel__warning population__wide" data-add-verdict>
              {{ text }}
            </p>
          }
        }
        <!-- Fiche de l'espèce (#237), composant à part (#255). -->
        @if (openSheet() === id) {
          <app-species-sheet
            class="population__wide"
            [entry]="entry"
            [ages]="ages()[id]"
            (closed)="closeSheet(id, $event)"
          />
        }
      } @empty {
        @if (catalog().length === 0) {
          <p class="control-panel__note population__wide" data-population-empty>
            {{ t('population.empty') }}
          </p>
        } @else {
          <p class="control-panel__note population__wide" role="status" data-population-none>
            {{ t('population.none') }}
          </p>
        }
      }
    </div>
    <!-- Mélanges déconseillés (#209) : couples d'espèces présentes incompatibles. -->
    @for (text of mixTexts(); track text) {
      <p class="control-panel__note control-panel__warning" data-mix-warning>{{ text }}</p>
    }
    <!-- Espèces encore possibles (#818) : verdict face aux présentes et place restante, après
         les tuiles : l'ordre de Tab des filtres et des compteurs ne change pas. -->
    <app-possible-species-list
      appSetting="speciesCount"
      [entries]="capacity().possible"
      [careMode]="careMode()"
    />
    <!-- Animaux d'un autre milieu gardés au retour en soins (#278, lot 2). -->
    @for (text of milieuTexts(); track text) {
      <p class="control-panel__note control-panel__warning" data-milieu-warning>
        {{ text }}
      </p>
    }
  `,
})
export class PopulationSection {
  /** Environnement du bac affiché. */
  readonly environment = input<EnvironmentId>(DEFAULT_ENVIRONMENT_ID);
  /** Mode du bac affiché (#278) : catalogue complet et aucun avertissement en décor. */
  readonly careMode = input<CareMode>('soins');
  /** Effectif de chaque espèce. */
  readonly population = input<PopulationCounts>(NO_FISH);
  /** Effectif maximal de chaque espèce, compte tenu des autres. */
  readonly populationMax = input<PopulationCounts>(NO_FISH);
  /** Âges extrêmes de chaque espèce du bac (#857), donnés à la fiche ouverte. */
  readonly ages = input<AgeReadout>(NO_AGES);
  /** Plafond d'animaux de la pièce atteint (#392) : message de l'hôte, sinon `null`. */
  readonly populationNotice = input<string | null>(null);
  /** Capacité du bac (#809) : occupation, alerte d'un bac trop plein, raisons des refus. */
  readonly capacity = input<CapacityShown>(NO_CAPACITY);
  /** Litres d'eau du bac (#237) ; `null` : inconnus. */
  readonly tankLiters = input<number | null>(null);
  /** Relevé de l'eau (produits de traitement, température). */
  readonly water = input<WaterReadout>(DEFAULT_WATER_READOUT);

  /** Espèces gardées par une recherche de la fenêtre (#723) ; `null` : toutes. */
  readonly onlySpecies = input<readonly SpeciesId[] | null>(null);

  /** Effectif demandé pour une espèce (déjà borné à [0, maximum]). */
  readonly populationChanged = output<PopulationRequest>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly i18n = inject(I18n);
  protected readonly t = this.i18n.t;
  /** Texte de la capacité (ligne, alerte, refus) dans la langue de l'interface (#1054). */
  protected capacityText(text: CapacityText): string {
    return capacityTextIn(this.t, text);
  }
  /** Animal suivi par la caméra (#893), état de vue partagé avec la boucle d'images. */
  private readonly follow = inject(FollowStore);
  /** Espèce suivie par la caméra (#893), `null` sans suivi. */
  protected readonly followed = computed(() => this.follow.request()?.species ?? null);

  /** Catalogue des espèces de l'environnement affiché (#88, #189), noms dans la langue (#1069). */
  protected readonly catalog = computed(() =>
    catalogIn(this.t, panelCatalog(this.environment(), this.careMode())),
  );
  protected readonly filters = POPULATION_FILTERS;
  protected readonly sorts = POPULATION_SORTS;
  /** Filtre choisi (#723) : « Toutes » au départ. */
  protected readonly filter = signal<PopulationFilter>('toutes');
  /** Tri choisi (#723) : l'ordre du milieu au départ. */
  protected readonly sort = signal<PopulationSort>('milieu');
  /** Tuiles affichées : filtre, tri, puis la recherche de la fenêtre s'il y en a une. */
  protected readonly tiles = computed(() => {
    const only = this.onlySpecies();
    // Recherche : les espèces trouvées, quel que soit le filtre choisi.
    const filter = only === null ? this.filter() : 'toutes';
    const tiles = populationTiles(this.catalog(), this.population(), filter, this.sort());
    return only === null ? tiles : tiles.filter((entry) => only.includes(entry.species));
  });
  /** « N animaux, M espèces » du milieu affiché (#723). */
  protected readonly summary = computed(() =>
    populationSummary(this.catalog(), this.population(), this.t),
  );
  /**
   * Libellés des mélanges déconseillés de la population affichée (#209), dans l'ordre du
   * catalogue (`mixWarnings`, `sim/compatibility.ts`).
   */
  protected readonly mixTexts = computed(() =>
    // Mode décor (#278) : aucun avertissement.
    (this.careMode() === 'decor'
      ? []
      : mixWarnings(
          this.catalog().map((entry) => entry.species),
          this.population(),
        )
    ).map((warning) => mixWarningTextIn(this.t, warning)),
  );
  /** Espèce dont la fiche est ouverte (#237), refermée au changement d'environnement. */
  protected readonly openSheet = linkedSignal<EnvironmentId, SpeciesId | null>({
    source: this.environment,
    computation: () => null,
  });
  /** Dernière espèce ajoutée depuis le panneau (#237), oubliée au changement d'environnement. */
  protected readonly lastAdded = linkedSignal<EnvironmentId, SpeciesId | null>({
    source: this.environment,
    computation: () => null,
  });
  /**
   * Dernière espèce dont « + » a été refusé à sa borne (#809) : sa raison de capacité reste
   * affichée, oubliée au changement d'environnement.
   */
  protected readonly refused = linkedSignal<EnvironmentId, SpeciesId | null>({
    source: this.environment,
    computation: () => null,
  });
  /**
   * Avertissements de la dernière espèce ajoutée (#237), recalculés sur la population, le
   * volume et l'eau courants : ils disparaissent quand le bac convient de nouveau (produit de
   * traitement toxique pour l'espèce, #374, compris).
   */
  protected readonly addTexts = computed(() => {
    const id = this.lastAdded();
    if (id === null || this.careMode() === 'decor') {
      return [];
    }
    const population = this.population();
    const texts = addWarnings(
      id,
      population[id],
      this.tankLiters() ?? Number.NaN,
      population,
      this.catalog().map((entry) => entry.species),
    ).map((warning) => addWarningTextIn(this.t, warning));
    // Amphibien ajouté dans une eau déjà traitée (#374) : le produit lui est toxique.
    const treated = treatedWaterText(this.t, id, this.water().products);
    return treated === null ? texts : [...texts, treated];
  });
  /**
   * Raisons du verdict de la dernière espèce ajoutée face aux espèces présentes (#818), avec
   * leur source : le relevé des effectifs les recalcule, elles suivent la population.
   */
  protected readonly addVerdictTexts = computed(() => {
    const id = this.lastAdded();
    const entry = this.capacity().possible.find((possible) => possible.species === id);
    return entry === undefined || this.careMode() === 'decor'
      ? []
      : entry.reasons.filter((reason) => reason.kind === 'verdict').map(possibleReasonText);
  });
  /**
   * Avertissements en mode soins des animaux d'un autre milieu gardés (#278, lot 2) : les
   * autres raisons ont déjà les leurs (mélanges, ajout, tableau de bord). Volume inconnu : pas
   * de contrôle de volume.
   */
  protected readonly milieuTexts = computed(() =>
    this.careMode() === 'decor'
      ? []
      : unsuitableAnimals({
          environment: this.environment(),
          counts: this.population(),
          liters: this.tankLiters() ?? Number.NaN,
          temperature: this.water().temperature,
        })
          .filter((animal) => animal.reason.kind === 'milieu')
          .map((animal) => unsuitableLineIn(this.t, animal)),
  );

  protected countLabel(id: SpeciesId): string {
    return speciesCountLabel(id, this.t);
  }

  protected stepLabel(id: SpeciesId, delta: -1 | 1): string {
    return speciesStepLabel(id, delta, this.t);
  }

  protected slideLabel(id: SpeciesId): string {
    return speciesSliderLabel(id, this.t);
  }

  /** Part permise de l'échelle du curseur (#204), `null` si toute l'échelle est permise. */
  protected allowedShare(entry: CatalogEntry): number | null {
    return allowedSliderShare(this.populationMax()[entry.species], entry.maxCount);
  }

  /** Valeur lue du curseur : « 8 néons », suivie du maximum permis s'il est réduit (#204). */
  protected slideValue(entry: CatalogEntry): string {
    const count = this.population()[entry.species];
    const value = speciesCountText(count, entry.labels, this.i18n.locale());
    return this.allowedShare(entry) === null
      ? value
      : this.t('population.slider.limited', { value, max: this.populationMax()[entry.species] });
  }

  protected followName(id: SpeciesId): string {
    return followLabel(id, this.t);
  }

  /** « Suivre » (#893) : la caméra suit un animal de l'espèce ; sans effet sans animal. */
  protected followSpecies(id: SpeciesId): void {
    if (this.population()[id] > 0) {
      this.follow.follow(id);
    }
  }

  /** Liste « Trier par » : tri choisi (valeur inconnue ignorée). */
  protected onSort(event: Event): void {
    const select = event.target;
    const choice =
      select instanceof HTMLSelectElement
        ? POPULATION_SORTS.find((entry) => entry.id === select.value)
        : undefined;
    if (choice !== undefined) {
      this.sort.set(choice.id);
    }
  }

  /** Bouton « Fiche » : ouvre la fiche de l'espèce, ou la referme si elle est ouverte. */
  protected toggleSheet(id: SpeciesId): void {
    this.openSheet.update((open) => (open === id ? null : id));
  }

  /**
   * Referme la fiche de `id` (« Fermer la fiche », ou Échap dans la fiche ou sur son bouton)
   * et rend le focus à son bouton « Fiche ». Échap qui ferme la fiche ne remonte pas plus haut.
   */
  protected closeSheet(id: SpeciesId, event?: Event): void {
    if (this.openSheet() !== id) {
      return;
    }
    event?.stopPropagation();
    this.openSheet.set(null);
    const toggle = this.host.nativeElement.querySelector<HTMLButtonElement>(
      `[data-sheet-toggle="${id}"]`,
    );
    toggle?.focus();
  }

  /** Demande l'effectif `count` ; une hausse retient l'espèce pour ses avertissements (#237). */
  private request(id: SpeciesId, count: number): void {
    if (count > this.population()[id]) {
      this.lastAdded.set(id);
    } else if (this.lastAdded() === id) {
      this.lastAdded.set(null);
    }
    this.populationChanged.emit({ species: id, count });
  }

  /**
   * Bouton « − » ou « + » : sans effet à la borne, où « + » retient l'espèce pour afficher la
   * raison d'un refus de capacité (#809).
   */
  protected step(id: SpeciesId, delta: -1 | 1): void {
    const count = this.population()[id] + delta;
    if (count >= 0 && count <= this.populationMax()[id]) {
      this.refused.set(null);
      this.request(id, count);
    } else if (delta > 0) {
      this.refused.set(id);
    }
  }

  /**
   * Champ numérique validé : l'effectif lu (borné) est réécrit dans le champ, pour qu'une
   * saisie hors bornes ou invalide n'y reste pas si l'effectif ne change pas.
   */
  protected onCount(id: SpeciesId, event: Event): void {
    const field = event.target as HTMLInputElement;
    const count = populationInput(field.value, this.populationMax()[id]);
    const current = this.population()[id];
    field.value = String(count ?? current);
    if (count !== null && count !== current) {
      this.request(id, count);
    }
  }
}
