import { walkerPhaseAt, type WalkerPhase } from './axolotl';
import { SPECIES } from './species';
import type { Fish } from './swimmer';
import { GRAZE_PAUSE, walkerGrazesAt } from './walker-grazing';

/**
 * Geste du broutage de la crevette cerise (issue #1365) : pendant la pause de broutage du
 * marcheur (`walkerGrazesAt`, `sim/walker-grazing.ts`), la crevette, presque arrêtée,
 * gratte le dépôt de ses pattes avant puis les porte à la bouche, tour à tour. La pose se
 * lit du temps simulé et de la graine, comme la phase du marcheur : aucun état dans le monde,
 * rien de sauvegardé. Le rendu la dessine (`render/shrimp-graze-layer.ts`).
 *
 * Valeurs de jeu (approximations, pas des mesures).
 */

/** Alternances de pattes par seconde simulée (deux poses par période). */
export const GRAZE_PICK_HZ = 2.5;
/** Décalage de phase entre deux identifiants voisins, en secondes. */
const PHASE_STEP = 0.13;
/** Nombre de phases distinctes (décalage par `id % PHASE_COUNT`). */
const PHASE_COUNT = 5;

/** Pose des pattes avant : 0, posées (elles grattent) ; 1, portées à la bouche. */
export type GrazePose = 0 | 1;

/** Phase de travail (aucune allocation par appel ; non réentrant). */
const PHASE: WalkerPhase = { mode: 'marche', slot: 0, progress: 0, height: 0 };

/**
 * Pose des pattes avant de `fish` au temps simulé `time` (`seed` : graine du monde), ou `null`
 * hors broutage : espèce sans pause de broutage, nage, fin du créneau de marche, temps négatif
 * ou non fini.
 */
export function grazePose(
  fish: Pick<Fish, 'id' | 'species'>,
  seed: number,
  time: number,
): GrazePose | null {
  const walker = SPECIES[fish.species].walker;
  if (walker === undefined || GRAZE_PAUSE[fish.species] === undefined) {
    return null;
  }
  if (!(time >= 0) || !Number.isFinite(time)) {
    return null;
  }
  if (!walkerGrazesAt(fish.species, walkerPhaseAt(walker, seed, fish.id, time, PHASE))) {
    return null;
  }
  const shifted = time + (fish.id % PHASE_COUNT) * PHASE_STEP;
  return Math.floor(shifted * GRAZE_PICK_HZ * 2) % 2 === 0 ? 0 : 1;
}
