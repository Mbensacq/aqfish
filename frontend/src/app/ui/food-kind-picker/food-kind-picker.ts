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
  FOOD_KIND_INFO,
  FOOD_KINDS,
  type FoodFamily,
  type FoodKind,
} from '../../sim/food-kind';
import { foodFamilyLabel, foodKindCartel, foodKindLabel } from '../content-texts/content-texts';
import type { MessageKey } from '../i18n/catalog-fr';
import { I18n, type Translate } from '../i18n/i18n';
import { FoodKindStore } from './food-kind-store';

/**
 * Régimes servis par chaque type, pour le nom accessible des choix (issues #892, #943) : clés
 * du catalogue (#1030).
 */
export const FOOD_KIND_HINTS: Readonly<Record<FoodKind, MessageKey>> = Object.freeze({
  paillettes: 'food.hint.flakes',
  'granules-flottants': 'food.hint.floatingPellets',
  pastilles: 'food.hint.wafers',
  'granules-coulants': 'food.hint.sinkingPellets',
  spiruline: 'food.hint.spirulina',
  legumes: 'food.hint.vegetables',
  artemias: 'food.hint.brineShrimp',
  daphnies: 'food.hint.daphnia',
  proies: 'food.hint.prey',
  crevettes: 'food.hint.shrimp',
  calcium: 'food.hint.calcium',
});

/** Choix du panneau : type, libellé, cartel et régime servi (nom accessible). */
interface FoodKindChoice {
  readonly kind: FoodKind;
  readonly label: string;
  readonly cartel: string;
  readonly hint: MessageKey;
}

/** Groupe du panneau : une famille et ses types, dans l'ordre du catalogue. */
interface FoodFamilyGroup {
  readonly family: FoodFamily;
  readonly title: string;
  readonly choices: readonly FoodKindChoice[];
}

/** Groupes du panneau dans la langue de `t` (#1055). */
export function foodGroups(t: Translate): readonly FoodFamilyGroup[] {
  return FOOD_FAMILIES.map((family) => ({
    family,
    title: foodFamilyLabel(t, family),
    choices: FOOD_KINDS.filter((kind) => FOOD_KIND_INFO[kind].family === family).map((kind) => ({
      kind,
      label: foodKindLabel(t, kind),
      cartel: foodKindCartel(t, kind),
      hint: FOOD_KIND_HINTS[kind],
    })),
  }));
}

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
      [attr.aria-label]="t('food.toggleLabel', { kind: currentLabel() })"
      (click)="toggleOpen()"
    >
      <span class="food-kind-picker__swatch" [attr.data-kind]="store.kind()"></span>
    </button>
    @if (open()) {
      <div
        id="food-kind-panel"
        class="food-kind-picker__panel"
        role="group"
        [attr.aria-label]="t('food.panelLabel')"
        (keydown.escape)="close()"
      >
        @for (group of groups(); track group.family) {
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
                [attr.aria-label]="
                  t('food.choiceLabel', { kind: choice.label, hint: t(choice.hint) })
                "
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
  protected readonly t = inject(I18n).t;
  protected readonly groups = computed(() => foodGroups(this.t));
  protected readonly open = signal(false);
  protected readonly currentLabel = computed(() => foodKindLabel(this.t, this.store.kind()));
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
