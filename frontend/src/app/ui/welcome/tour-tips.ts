import type { MessageKey } from '../i18n/catalog-fr';

/** Une bulle de la prise en main (#917) : un geste, dit simplement (clés du catalogue, #1009). */
export interface TourTip {
  readonly id: 'camera' | 'animal' | 'reglages';
  readonly title: MessageKey;
  readonly text: MessageKey;
}

/**
 * Les trois bulles de la prise en main (`docs/EDITION-GRAND-PUBLIC.md` § 3), pour quelqu'un
 * qui n'a jamais eu d'aquarium : tourner la caméra, toucher un animal, ouvrir les réglages.
 * Les gestes sont ceux de l'aide-mémoire « Commandes » (`core/commands`) ; les textes sont dans
 * le catalogue (`ui/i18n/catalog-fr.ts`).
 */
export const TOUR_TIPS: readonly TourTip[] = [
  { id: 'camera', title: 'tour.camera.title', text: 'tour.camera.text' },
  { id: 'animal', title: 'tour.animal.title', text: 'tour.animal.text' },
  { id: 'reglages', title: 'tour.reglages.title', text: 'tour.reglages.text' },
] as const;
