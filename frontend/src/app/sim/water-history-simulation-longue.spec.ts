// Simulations longues de `water-history.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import {
  WATER_HISTORY_INTERVAL_TICKS as INTERVAL,
  createWaterHistory,
  recordWaterHistory,
  savedWaterHistory,
  ticksToNextWaterSample,
} from './water-history';
import { advanceInPlace, createDefaultWorld } from './world';
import type { MutableWorld } from './world-types';

describe('historique de l’eau (#511)', () => {
  it('même graine, même historique, quel que soit le découpage des pas', () => {
    const run = (chunk: number, seed = 42) => {
      const world: MutableWorld = createDefaultWorld(seed);
      const history = createWaterHistory();
      let left = INTERVAL * 4 + 10;
      while (left > 0) {
        const n = Math.min(left, chunk, ticksToNextWaterSample(world.tick));
        advanceInPlace(world, n);
        left -= n;
        recordWaterHistory(history, world.water, world.tick);
      }
      return savedWaterHistory(history);
    };
    expect(run(7)).toEqual(run(211));
    expect(run(7).samples).toHaveLength(20);
  }, 30_000);
});
