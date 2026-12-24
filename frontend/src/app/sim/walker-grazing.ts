import type { SpeciesId } from './species';

/**
 * Broutage sur place des marcheurs du fond (crevette cerise, issue #1365) : au début de chaque
 * créneau de marche (`walkerPhaseAt`, `sim/axolotl.ts`), l'animal s'arrête presque (vitesse
 * minimale) pour grignoter le dépôt là où il se trouve ; le rendu montre ses pattes avant
 * (`sim/shrimp-grazing.ts`). Les autres marcheurs marchent comme avant, au bit près.
 */

/** Phase d'un marcheur lue par le broutage (`WalkerPhase`). */
export interface GrazingPhase {
  readonly mode: string;
  /** Avancement dans le créneau, dans [0, 1[. */
  readonly progress: number;
}

/**
 * Part du début de chaque créneau de marche passée à brouter, dans ]0, 1[, par espèce ; absente :
 * jamais. Crevette cerise : 3,6 s sur 9 (approximation de jeu ; elle passe l'essentiel de son
 * temps à picorer le dépôt des surfaces).
 */
export const GRAZE_PAUSE: Readonly<Partial<Record<SpeciesId, number>>> = Object.freeze({
  cerise: 0.4,
});

/** Vrai si un marcheur de l'espèce `species` broute sur place dans la phase `phase`. */
export function walkerGrazesAt(species: SpeciesId, phase: GrazingPhase): boolean {
  const pause = GRAZE_PAUSE[species];
  return pause !== undefined && phase.mode === 'marche' && phase.progress < pause;
}
