import { diesOfOldAge } from './aging';
import { deadBody, splitDeaths, toxicWater, type DeadAnimal } from './mortality';
import type { Entity, MutableWorld } from './world-types';

/**
 * Décès du pas si la mortalité est activée (#582, #857), **en modifiant** `world` : décès de
 * faiblesse (`splitDeaths`), puis morts de vieillesse des survivants (`stepOldAgeInPlace`).
 */
export function stepDeathsInPlace(world: MutableWorld, dt: number): void {
  stepMortalityInPlace(world, dt);
  stepOldAgeInPlace(world, dt);
}

/**
 * Décès du pas (`splitDeaths`, `sim/mortality.ts`), **en modifiant** `world` : chaque animal
 * qui meurt passe de `entities` à `dead` (`deadBody`), un seul tirage par animal. Aucune
 * allocation si personne ne meurt. Déplacé de `sim/world.ts` (#857).
 */
function stepMortalityInPlace(world: MutableWorld, dt: number): void {
  const split = splitDeaths(world.entities, toxicWater(world.water), dt, world.seed, world.tick);
  if (split === null) {
    return;
  }
  world.entities = split.living;
  world.dead = [...(world.dead ?? []), ...split.dying.map(deadBody)];
}

/**
 * Morts de vieillesse du pas (issue #857, `sim/aging.ts`), **en modifiant** `world` : chaque
 * animal qui meurt passe de `entities` à `dead`, son corps marqué `cause: 'vieillesse'` (le
 * journal en tire une ligne neutre, sans alerte). Appelé seulement si la mortalité est
 * activée, après les décès de faiblesse. Aucune allocation si personne ne meurt, ce qui est
 * le cas de tout animal avant sa durée de vie moyenne.
 */
function stepOldAgeInPlace(world: MutableWorld, dt: number): void {
  let dying: Entity[] | null = null;
  for (const animal of world.entities) {
    if (diesOfOldAge(animal, world, dt)) {
      (dying ??= []).push(animal);
    }
  }
  if (dying === null) {
    return;
  }
  const gone = new Set(dying);
  world.entities = world.entities.filter((animal) => !gone.has(animal));
  const bodies: DeadAnimal[] = dying.map((animal) => ({
    ...deadBody(animal),
    cause: 'vieillesse',
  }));
  world.dead = [...(world.dead ?? []), ...bodies];
}

/**
 * Active ou coupe la mortalité (issue #582), **en modifiant** `world`. Coupée, les corps déjà
 * présents restent jusqu'à leur retrait.
 */
export function setWorldMortalityInPlace(world: MutableWorld, enabled: boolean): void {
  if (enabled) {
    world.mortality = true;
  } else {
    delete world.mortality;
  }
}

/**
 * Fait mourir sur-le-champ l'animal d'identifiant `id` (paramètre de capture `mort=1`, tests),
 * **en modifiant** `world` ; renvoie faux si aucun animal vivant ne porte cet identifiant.
 */
export function killWorldAnimalInPlace(world: MutableWorld, id: number): boolean {
  const index = world.entities.findIndex((fish) => fish.id === id);
  if (index < 0) {
    return false;
  }
  const fish = world.entities[index];
  world.entities = world.entities.filter((_, i) => i !== index);
  world.dead = [...(world.dead ?? []), deadBody(fish)];
  return true;
}

/**
 * Retire à l'épuisette le corps d'identifiant `id` (issue #582), **en modifiant** `world` :
 * sa pollution cesse aussitôt. Renvoie faux si aucun corps ne porte cet identifiant. Le champ
 * `dead` disparaît avec le dernier corps.
 */
export function removeDeadInPlace(world: MutableWorld, id: number): boolean {
  const dead = world.dead;
  if (dead === undefined || !dead.some((body) => body.id === id)) {
    return false;
  }
  const rest = dead.filter((body) => body.id !== id);
  if (rest.length === 0) {
    delete world.dead;
  } else {
    world.dead = rest;
  }
  return true;
}
