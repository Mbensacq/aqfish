import { ALGAE_VISIBLE_COVERAGE } from './algae';
import type { World } from './world-types';

/**
 * Comptes de l'instantané d'un scénario guidé (`scenarioFacts`, `sim/classroom-scenario.ts`) :
 * plantes du décor, plaques d'algues visibles, animaux aux points blancs. À part de
 * `sim/classroom-scenario.ts`, qui atteint la limite de taille des fichiers (#1192).
 */

/** Plantes du décor de `world`, sans tableau intermédiaire (appelé à chaque relevé). */
export function countPlants(world: World): number {
  let count = 0;
  for (const item of world.decor) {
    if (item.kind === 'plant') {
      count++;
    }
  }
  return count;
}

/** Plaques d'algues visibles, sans tableau intermédiaire (appelé à chaque relevé). */
export function countAlgaeVisible(algae: readonly number[] | undefined): number {
  let count = 0;
  for (const cover of algae ?? []) {
    if (cover >= ALGAE_VISIBLE_COVERAGE) {
      count++;
    }
  }
  return count;
}

/**
 * Animaux dont l'âge des points blancs vérifie `test` : visibles (`isIchContagious`) ou atteints,
 * incubation comprise (`isIchAge`). Sans tableau intermédiaire (appelé à chaque relevé).
 */
export function countIch(world: World, test: (ich: number | undefined) => boolean): number {
  let count = 0;
  for (const entity of world.entities) {
    if (test(entity.ich)) {
      count++;
    }
  }
  return count;
}
