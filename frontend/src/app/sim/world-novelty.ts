import { decorSpheres } from './decor';
import { noticeNovelty, noveltyActive } from './novelty';
import type { MutableWorld } from './world-types';

/**
 * Curiosité pour un décor nouvellement posé (issue #908, `sim/novelty.ts`), côté monde :
 * pose de l'état par l'éditeur du décor et retrait de l'état fini.
 */

/**
 * L'élément `index` du décor de `world` vient d'être posé, au temps courant du monde
 * (**modifie** `world`) : les curieux viendront l'inspecter. Renvoie vrai si l'état est posé ;
 * faux, sans effet, pour un indice hors du décor.
 */
export function noticeDecorInPlace(world: MutableWorld, index: number): boolean {
  const item = Number.isInteger(index) ? world.decor[index] : undefined;
  const state = item === undefined ? undefined : noticeNovelty(decorSpheres(item), world.time);
  if (state === undefined) {
    return false;
  }
  world.novelty = state;
  return true;
}

/**
 * Retire la curiosité de `world` quand elle n'agit plus (`noveltyActive`), pour que le monde
 * redevienne celui d'un bac sans pose récente.
 */
export function forgetNoveltyInPlace(world: MutableWorld): void {
  if (world.novelty !== undefined && !noveltyActive(world.novelty, world.time)) {
    delete world.novelty;
  }
}
