import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { ENVIRONMENT_IDS, isEnvironmentId, type EnvironmentId } from '../../sim/environment';
import { PLANT_SPECIES, type PlantSpeciesId } from '../../sim/plant-species';
import { purchaseVerdict, type PurchaseLine, type PurchasePlan } from '../../sim/purchase-verdict';
import { speciesCatalog } from '../../sim/species-catalog';
import type { SpeciesId } from '../../sim/species';
import { plantNameIn } from '../catalog-texts/catalog-texts';
import { I18n } from '../i18n/i18n';
import { purchaseLevelLabel } from '../purchase-texts/purchase-texts';
import { catalogIn } from '../species-texts/species-texts';
import { PurchaseForecastPanel } from './purchase-forecast';
import { PurchaseLines } from './purchase-lines';

/** Volume proposé à l'ouverture, en litres. */
export const PURCHASE_DEFAULT_LITERS = 60;
/** Bornes du champ de volume, en litres. */
export const PURCHASE_MIN_LITERS = 1;
export const PURCHASE_MAX_LITERS = 2000;
/** Effectif maximal saisi par espèce. */
export const PURCHASE_MAX_COUNT = 99;

/** Entier de `text` borné à `[min, max]` ; texte vide ou illisible : `min`. */
export function boundedInteger(text: string, min: number, max: number): number {
  const value = Math.floor(Number(text));
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
}

/**
 * Verdict « avant d'acheter » (issue #981, ADR 0206), ouvert depuis le parcours « Mon premier
 * aquarium » : volume, milieu, animaux et plantes envisagés, puis le verdict en lignes de
 * cartel (`sim/purchase-verdict.ts`), chacune avec sa source. Panneau non modal, entièrement au
 * clavier : le focus va au titre à l'ouverture, Échap ou « Fermer » le referment. Sous le
 * verdict : trois mois en accéléré et « Voir ce bac » (#996, ADR 0209).
 */
@Component({
  selector: 'app-purchase-verdict',
  template: `<section
    class="buy"
    data-purchase-verdict
    [attr.data-level]="verdict().level"
    aria-labelledby="avant-acheter-titre"
  >
    <header class="buy__header">
      <h2 class="buy__title" id="avant-acheter-titre" tabindex="-1" #title>
        {{ t('buy.title') }}
      </h2>
      @if (!embedded()) {
        <button type="button" class="buy__close" data-purchase-close (click)="closed.emit()">
          {{ t('buy.close') }}
        </button>
      }
    </header>
    <p class="buy__intro">{{ t('buy.intro') }}</p>
    <div class="buy__columns">
      <div class="buy__form">
        <label class="buy__row">
          <span>{{ t('buy.liters') }}</span>
          <input
            type="number"
            data-purchase-liters
            [min]="minLiters"
            [max]="maxLiters"
            [value]="liters()"
            (change)="setLiters($any($event.target).value)"
          />
        </label>
        <label class="buy__row">
          <span>{{ t('buy.environment') }}</span>
          <select data-purchase-milieu (change)="setEnvironment($any($event.target).value)">
            @for (id of environmentIds; track id) {
              <option [value]="id" [selected]="id === environment()">
                {{ environmentName(id) }}
              </option>
            }
          </select>
        </label>
        <fieldset class="buy__group">
          <legend>{{ t('buy.animals') }}</legend>
          @for (entry of catalog(); track entry.species) {
            <label class="buy__row buy__row--animal">
              <span
                ><b>{{ entry.name }}</b> · <i>{{ entry.scientificName }}</i></span
              >
              <input
                type="number"
                min="0"
                [max]="maxCount"
                [attr.data-purchase-count]="entry.species"
                [value]="countOf(entry.species)"
                (change)="setCount(entry.species, $any($event.target).value)"
              />
            </label>
          }
        </fieldset>
        <fieldset class="buy__group">
          <legend>{{ t('buy.plants') }}</legend>
          @for (plant of plants(); track plant.id) {
            <label class="buy__check">
              <input
                type="checkbox"
                [attr.data-purchase-plant]="plant.id"
                [checked]="chosenPlants().includes(plant.id)"
                (change)="togglePlant(plant.id)"
              />
              <span
                ><b>{{ plantName(plant.id) }}</b> · <i>{{ plant.scientificName }}</i></span
              >
            </label>
          }
        </fieldset>
      </div>
      <div class="buy__result">
        <h3 class="buy__summary" data-purchase-summary aria-live="polite">
          {{ t('buy.summary', { level: levelLabel(verdict().level) }) }}
        </h3>
        @if (verdict().lines.length === 0) {
          <p class="buy__empty">{{ t('buy.empty') }}</p>
        } @else {
          <app-purchase-lines [lines]="verdict().lines" [label]="t('buy.linesLabel')" />
          <app-purchase-forecast [plan]="plan()" [canView]="!embedded()" (viewed)="closed.emit()" />
        }
      </div>
    </div>
  </section>`,
  styleUrl: './purchase-verdict.scss',
  imports: [PurchaseLines, PurchaseForecastPanel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'closed.emit()', '[class.buy-host--embedded]': 'embedded()' },
})
export class PurchaseVerdict {
  private readonly injector = inject(Injector);
  /** Textes de l'interface (#1009, ADR 0212). */
  protected readonly t = inject(I18n).t;
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  /**
   * Affiché dans le module intégrable (#918, ADR 0211) : en flux dans la page, sans « Fermer »
   * ni « Voir ce bac », et sans prendre le focus à l'ouverture (dans une `iframe`, le focus
   * ferait défiler la page de l'association jusqu'au module).
   */
  readonly embedded = input(false);

  /** Fermeture demandée (Échap ou « Fermer »). */
  readonly closed = output<void>();

  protected readonly environmentIds = ENVIRONMENT_IDS;
  protected readonly minLiters = PURCHASE_MIN_LITERS;
  protected readonly maxLiters = PURCHASE_MAX_LITERS;
  protected readonly maxCount = PURCHASE_MAX_COUNT;

  protected readonly liters = signal(PURCHASE_DEFAULT_LITERS);
  protected readonly environment = signal<EnvironmentId>('tropical');
  private readonly counts = signal<ReadonlyMap<SpeciesId, number>>(new Map());
  protected readonly chosenPlants = signal<readonly PlantSpeciesId[]>([]);

  /** Espèces du milieu, noms dans la langue de l'interface (#1071). */
  protected readonly catalog = computed(() =>
    catalogIn(this.t, speciesCatalog(this.environment())),
  );
  protected readonly plants = computed(() =>
    PLANT_SPECIES.filter((plant) => plant.habitats.includes(this.environment())),
  );
  /** Bac envisagé saisi : animaux du milieu, plantes du milieu cochées. */
  protected readonly plan = computed<PurchasePlan>(() => {
    const counts = this.counts();
    return {
      liters: this.liters(),
      environment: this.environment(),
      animals: this.catalog()
        .map(({ species }) => ({ species, count: counts.get(species) ?? 0 }))
        .filter(({ count }) => count > 0),
      plants: this.chosenPlants().filter((id) => this.plants().some((plant) => plant.id === id)),
    };
  });
  protected readonly verdict = computed(() => purchaseVerdict(this.plan()));

  constructor() {
    afterNextRender(
      () => {
        if (!this.embedded()) {
          this.title().nativeElement.focus();
        }
      },
      { injector: this.injector },
    );
  }

  /** Nom du milieu `id` dans la langue de l'interface (#1101). */
  protected environmentName(id: EnvironmentId): string {
    return this.t(`environment.${id}`);
  }

  /** Nom courant de la plante `id` dans la langue de l'interface (#1071). */
  protected plantName(id: PlantSpeciesId): string {
    return plantNameIn(this.t, id);
  }

  protected levelLabel(level: PurchaseLine['level']): string {
    return purchaseLevelLabel(this.t, level);
  }

  protected countOf(species: SpeciesId): number {
    return this.counts().get(species) ?? 0;
  }

  protected setLiters(text: string): void {
    this.liters.set(boundedInteger(text, PURCHASE_MIN_LITERS, PURCHASE_MAX_LITERS));
  }

  protected setEnvironment(value: string): void {
    if (isEnvironmentId(value)) {
      this.environment.set(value);
    }
  }

  protected setCount(species: SpeciesId, text: string): void {
    const next = new Map(this.counts());
    next.set(species, boundedInteger(text, 0, PURCHASE_MAX_COUNT));
    this.counts.set(next);
  }

  protected togglePlant(id: PlantSpeciesId): void {
    const chosen = this.chosenPlants();
    this.chosenPlants.set(chosen.includes(id) ? chosen.filter((p) => p !== id) : [...chosen, id]);
  }
}
