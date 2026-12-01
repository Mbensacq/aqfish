import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import {
  FOOD_FAMILIES,
  FOOD_FAMILY_LABELS,
  FOOD_KIND_INFO,
  FOOD_KIND_LABELS,
  FOOD_KINDS,
  type FoodFamily,
  type FoodKind,
} from '../../sim/food-kind';
import { FoodKindStore } from './food-kind-store';

/** Régimes servis par chaque type, pour le nom accessible des choix (issues #892, #943). */
export const FOOD_KIND_HINTS: Readonly<Record<FoodKind, string>> = Object.freeze({
  paillettes: 'pour les omnivores',
  'granules-flottants': 'pour les omnivores de surface',
  pastilles: 'pour les herbivores et les brouteurs',
  'granules-coulants': 'pour les poissons de fond',
  spiruline: 'pour les herbivores',
  legumes: 'pour les herbivores et les brouteurs',
  artemias: 'pour les carnivores',
  daphnies: 'pour les carnivores',
  proies: 'pour les carnivores',
  crevettes: 'pour les crevettes',
  calcium: 'pour les escargots',
});

/** Choix du panneau : type, libellé, cartel et nom accessible. */
interface FoodKindChoice {
  readonly kind: FoodKind;
  readonly label: string;
  readonly cartel: string;
  readonly ariaLabel: string;
}

/** Groupe du panneau : une famille et ses types, dans l'ordre du catalogue. */
interface FoodFamilyGroup {
  readonly family: FoodFamily;
  readonly title: string;
  readonly choices: readonly FoodKindChoice[];
}

const GROUPS: readonly FoodFamilyGroup[] = FOOD_FAMILIES.map((family) => ({
  family,
  title: FOOD_FAMILY_LABELS[family],
  choices: FOOD_KINDS.filter((kind) => FOOD_KIND_INFO[kind].family === family).map((kind) => ({
    kind,
    label: FOOD_KIND_LABELS[kind],
    cartel: FOOD_KIND_INFO[kind].cartel,
    ariaLabel: `${FOOD_KIND_LABELS[kind]}, ${FOOD_KIND_HINTS[kind]}`,
  })),
}));

/**
 * Panneau de nourrissage (issues #892, #943, #959) : un bouton à côté de « Nourrir » ouvre les types
 * de nourriture, groupés par famille (flottante ou coulante, végétale, congelée ou vivante, spéciale invertébrés),
 * chacun expliqué en une ligne (cartel, `docs/INTERFACE.md`) ; le choix vaut pour les
 * dépôts suivants. Clavier : Entrée ou Espace ouvre et choisit, Échap ferme et rend le focus
 * au bouton.
 */
@Component({
  selector: 'app-food-kind-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      #toggle
      type="button"
      class="view-presets-bar__button food-kind-picker__toggle"
      data-food-kind-toggle
      [attr.aria-expanded]="open()"
      aria-controls="food-kind-panel"
      [attr.aria-label]="'Type de nourriture : ' + currentLabel() + ' (changer)'"
      (click)="toggleOpen()"
    >
      <span class="food-kind-picker__swatch" [attr.data-kind]="store.kind()"></span>
    </button>
    @if (open()) {
      <div
        id="food-kind-panel"
        class="food-kind-picker__panel"
        role="group"
        aria-label="Type de nourriture"
        (keydown.escape)="close()"
      >
        @for (group of groups; track group.family) {
          <div
            class="food-kind-picker__family"
            role="group"
            [attr.data-food-family]="group.family"
            [attr.aria-labelledby]="'food-family-' + group.family"
          >
            <p class="food-kind-picker__family-title" [id]="'food-family-' + group.family">
              {{ group.title }}
            </p>
            @for (choice of group.choices; track choice.kind) {
              <button
                type="button"
                class="view-presets-bar__button food-kind-picker__choice"
                [class.view-presets-bar__button--active]="store.kind() === choice.kind"
                [attr.data-food-kind]="choice.kind"
                [attr.aria-pressed]="store.kind() === choice.kind"
                [attr.aria-label]="choice.ariaLabel"
                [attr.aria-description]="choice.cartel"
                (click)="choose(choice.kind)"
              >
                <span class="food-kind-picker__swatch" [attr.data-kind]="choice.kind"></span>
                <span class="food-kind-picker__text">
                  <span>{{ choice.label }}</span>
                  <span class="food-kind-picker__cartel">{{ choice.cartel }}</span>
                </span>
              </button>
            }
          </div>
        }
      </div>
    }
  `,
  styleUrl: './food-kind-picker.scss',
})
export class FoodKindPicker {
  protected readonly store = inject(FoodKindStore);
  protected readonly groups = GROUPS;
  protected readonly open = signal(false);
  protected readonly currentLabel = computed(() => FOOD_KIND_LABELS[this.store.kind()]);
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');

  protected toggleOpen(): void {
    this.open.update((open) => !open);
  }

  protected choose(kind: FoodKind): void {
    this.store.kind.set(kind);
    this.close();
  }

  protected close(): void {
    this.open.set(false);
    this.toggle().nativeElement.focus();
  }
}
