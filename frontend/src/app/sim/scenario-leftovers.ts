import { environmentWater } from './environment';
import { FOOD_PER_DROP, landingAge, type FoodPellet } from './food';
import { feedInPlace } from './world';
import type { MutableWorld } from './world-types';

/**
 * Restes de nourriture du bac de départ d'un scénario guidé (#1178, ADR 0214) : des granulés
 * déjà posés sur le sol, comme après plusieurs repas trop copieux. Aucun tirage propre : les
 * points de dépôt sont fixes, la dispersion autour de chacun est celle du nourrissage
 * (`dropFoodInPlace`, hachage de la graine du monde et de l'identifiant du granulé).
 */

/** Rangées de dépôts, d'avant en arrière, en part de la profondeur de l'eau. */
const LEFTOVER_ROWS = [0.3, 0.7] as const;

/**
 * Pose `count` granulés sur le sol de `world`, **en le modifiant** : des dépôts de
 * `FOOD_PER_DROP` granulés répartis sur deux rangées, de gauche à droite, puis chaque granulé
 * posé à sa hauteur de repos, juste arrivé au sol (il pourrit après la durée de son type, comme
 * un granulé tombé). Le compteur de granulés (`nextFoodId`) avance comme au nourrissage. Un
 * nombre nul ou négatif ne change rien ; au plus `MAX_FOOD` granulés tiennent dans le bac.
 */
export function scatterLeftoversInPlace(world: MutableWorld, count: number): void {
  if (!(count > 0)) {
    return;
  }
  const water = environmentWater(world);
  const drops = Math.ceil(count / FOOD_PER_DROP);
  const first = world.food.length;
  for (let n = 0; n < drops; n++) {
    const across = (n + 0.5) / drops;
    const depth = LEFTOVER_ROWS[n % LEFTOVER_ROWS.length];
    feedInPlace(
      world,
      water.minX + (water.maxX - water.minX) * across,
      water.minZ + (water.maxZ - water.minZ) * depth,
    );
  }
  const food = world.food as FoodPellet[];
  food.length = Math.min(food.length, first + count);
  for (let i = first; i < food.length; i++) {
    const pellet = food[i];
    food[i] = { ...pellet, age: landingAge(pellet), y: pellet.restY, vy: 0 };
  }
}
