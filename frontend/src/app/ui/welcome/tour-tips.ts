/** Une bulle de la prise en main (#917) : un geste, dit simplement. */
export interface TourTip {
  readonly id: 'camera' | 'animal' | 'reglages';
  readonly title: string;
  readonly text: string;
}

/**
 * Les trois bulles de la prise en main (`docs/EDITION-GRAND-PUBLIC.md` § 3), pour quelqu'un
 * qui n'a jamais eu d'aquarium : tourner la caméra, toucher un animal, ouvrir les réglages.
 * Les gestes sont ceux de l'aide-mémoire « Commandes » (`core/commands`).
 */
export const TOUR_TIPS: readonly TourTip[] = [
  {
    id: 'camera',
    title: 'Tourner autour du bac',
    text:
      'Glissez sur le bac avec la souris, ou un doigt, pour en faire le tour. La molette, ou ' +
      'deux doigts qui pincent, rapproche ou éloigne. Les touches 1 à 5 donnent des vues toutes faites.',
  },
  {
    id: 'animal',
    title: 'Faire connaissance avec un animal',
    text:
      'Survolez un animal, ou touchez-le du doigt : son cartel donne son nom courant et son nom ' +
      'scientifique. « Fiche » ouvre tout ce qu’il faut savoir sur lui.',
  },
  {
    id: 'reglages',
    title: 'Ouvrir les réglages',
    text:
      'Le bouton « Réglages » réunit l’eau, les animaux, le décor et la sauvegarde. Rien ne ' +
      'presse : le bac vit tout seul pendant que vous regardez.',
  },
] as const;
