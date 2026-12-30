import { describe, expect, it } from 'vitest';

import { SIM_DT } from './constants';
import { EAT_DISTANCE } from './feeding';
import { FREE_SWIM } from './swim-steering';
import { createFish, stepFish, type Fish } from './swimmer';
import { createDefaultWorld } from './world';
import { worldAnemoneHomes } from './world-features';
import { boundsFor } from './world-place-tables';

type MutableFish = { -readonly [K in keyof Fish]: Fish[K] };

/** Nage simulée vers le granulé : 20 s, bien plus qu'il n'en faut au clown (6 cm à parcourir). */
const SWIM_SECONDS = 20;

/**
 * Plus petite distance d'un poisson-clown de graine `seed`, parti de son point d'attache, au
 * granulé posé sur le sable à `offset` mètres du centre de son anémone (point visé ramené au
 * plancher de ses bornes de nage), avec l'évitement rapproché de la nourriture au fond (#1315).
 */
function closestApproach(seed: number, offset: number): number {
  const world = createDefaultWorld(seed, 'recif');
  const home = worldAnemoneHomes(world)[0];
  const bounds = boundsFor('clown', 'recif');
  const fish = createFish(seed, 0, 'clown', bounds) as MutableFish;
  fish.x = home.x;
  fish.y = home.hoverY;
  fish.z = home.z + 0.05;
  const target = { x: home.x + offset, y: bounds.hard.minY, z: home.z };
  const mode = { ...FREE_SWIM, closeAvoid: true, foodInTank: true };
  let closest = Number.POSITIVE_INFINITY;
  for (let step = 0; step < SWIM_SECONDS / SIM_DT; step++) {
    stepFish(fish, SIM_DT, bounds, 0, 0, 0, world.obstacles, target, mode);
    const distance = Math.hypot(fish.x - target.x, fish.y - target.y, fish.z - target.z);
    closest = Math.min(closest, distance);
  }
  return closest;
}

/**
 * Nourriture posée au fond (#1343) : le fond ne repousse plus le point visé. Avant, la paroi du
 * fond (`bounds.avoid`) repoussait le point visé d'un poisson qui n'est pas de fond : au pied de
 * l'anémone (3 cm du centre), le clown restait à 1,9 à 2,2 cm du granulé (graines 3 et 5 : au-delà
 * de `EAT_DISTANCE`), et ne le mangeait pas. Après : 1,2 à 1,6 cm.
 */
describe('nourriture posée au fond près d’un obstacle (#1343)', () => {
  it('récif, graines 1 à 6 : le clown atteint un granulé au pied de son anémone', () => {
    for (let seed = 1; seed <= 6; seed++) {
      for (const offset of [0.03, 0.04, 0.05, 0.07]) {
        expect(closestApproach(seed, offset), `graine ${seed}, ${offset} m`).toBeLessThan(
          EAT_DISTANCE,
        );
      }
    }
  }, 15_000);
});
