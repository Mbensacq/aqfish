import { speciesBehavior, watchesNow, type BehaviorContext } from './behaviors';
import type { DecorItem } from './decor';
import { cachedRockSpots, nearestRockSpot, type RockSpot } from './rock-graze';
import type { Fish, SwimBounds } from './swimmer';

const NO_DECOR: readonly DecorItem[] = Object.freeze([]);

/**
 * Point d'arrêt du picorage de `fish` au pas courant (#1394), ou `null` : de jour, pendant un
 * épisode, s'il a faim, qu'il y a des algues et aucune nourriture dans le bac, contre une roche
 * proche et libre (`nearestRockSpot`).
 */
export function rockGrazeSpot(
  fish: Fish,
  bodyLength: number,
  bounds: SwimBounds,
  ctx: BehaviorContext,
): RockSpot | null {
  const params = speciesBehavior(fish.species);
  if (
    params?.kind !== 'picorage' ||
    ctx.algae !== true ||
    ctx.foodInTank === true ||
    !(fish.hunger > 0) ||
    !watchesNow(fish, params, ctx)
  ) {
    return null;
  }
  const spots = cachedRockSpots(ctx.decor ?? NO_DECOR, ctx.obstacles, bounds.hard, bodyLength);
  return nearestRockSpot(fish, spots, ctx.fishes);
}
