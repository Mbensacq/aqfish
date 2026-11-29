import { Injectable, signal } from '@angular/core';

import { DEFAULT_FOOD_KIND, type FoodKind } from '../../sim/food-kind';

/**
 * Type de nourriture choisi (issue #892) : réglé par le panneau de nourrissage
 * (`FoodKindPicker`), lu par l'hôte de l'aquarium à chaque dépôt (bouton « Nourrir », touche
 * `G`, clic sur l'eau). Non sauvegardé : chaque visite repart des paillettes.
 */
@Injectable({ providedIn: 'root' })
export class FoodKindStore {
  readonly kind = signal<FoodKind>(DEFAULT_FOOD_KIND);
}
