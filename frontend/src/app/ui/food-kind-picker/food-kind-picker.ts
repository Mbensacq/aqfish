import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { FOOD_KIND_LABELS, FOOD_KINDS, type FoodKind } from '../../sim/food-kind';
import { FoodKindStore } from './food-kind-store';

/** Régimes servis par chaque type, pour le nom accessible des choix (issue #892). */
export const FOOD_KIND_HINTS: Readonly<Record<FoodKind, string>> = Object.freeze({
  paillettes: 'pour les omnivores',
  pastilles: 'pour les herbivores et les brouteurs',
  proies: 'pour les carnivores',
});

/** Choix du panneau : type, libellé et nom accessible. */
interface FoodKindChoice {
  readonly kind: FoodKind;
  readonly label: string;
  readonly ariaLabel: string;
}

const CHOICES: readonly FoodKindChoice[] = FOOD_KINDS.map((kind) => ({
  kind,
  label: FOOD_KIND_LABELS[kind],
  ariaLabel: `${FOOD_KIND_LABELS[kind]}, ${FOOD_KIND_HINTS[kind]}`,
}));

/**
 * Panneau de nourrissage (issue #892) : un bouton à côté de « Nourrir » ouvre les trois types
 * de nourriture (paillettes, pastilles végétales, proies congelées) ; le choix vaut pour les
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
        @for (choice of choices; track choice.kind) {
          <button
            type="button"
            class="view-presets-bar__button food-kind-picker__choice"
            [class.view-presets-bar__button--active]="store.kind() === choice.kind"
            [attr.data-food-kind]="choice.kind"
            [attr.aria-pressed]="store.kind() === choice.kind"
            [attr.aria-label]="choice.ariaLabel"
            (click)="choose(choice.kind)"
          >
            <span class="food-kind-picker__swatch" [attr.data-kind]="choice.kind"></span>
            {{ choice.label }}
          </button>
        }
      </div>
    }
  `,
  styleUrl: './food-kind-picker.scss',
})
export class FoodKindPicker {
  protected readonly store = inject(FoodKindStore);
  protected readonly choices = CHOICES;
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
