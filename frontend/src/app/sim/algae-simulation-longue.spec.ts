// Simulations longues de `algae.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { ALGAE_NITRATE_LIMIT, algaeCoverage } from './algae';
import { SIM_DT } from './constants';
import { advance, createDefaultWorld, setWorldLightingInPlace } from './world';
import type { MutableWorld } from './world-types';

describe('algues (#476)', () => {
  describe('dans le monde', () => {
    it('bac par défaut, éclairage normal, eau propre : aucune algue', () => {
      // Une minute simulée : les nitrates restent bien sous le seuil (~25 unités par heure).
      const later = advance(createDefaultWorld(42), Math.round(60 / SIM_DT));
      expect(later.water.nitrate).toBeLessThan(ALGAE_NITRATE_LIMIT);
      expect(later.water.algae).toBeUndefined();
    }, 30_000);

    it('éclairage de 24 h : les algues poussent, de façon déterministe', () => {
      const run = () => {
        const world = createDefaultWorld(42) as MutableWorld;
        setWorldLightingInPlace(world, 24);
        return advance(world, Math.round(30 / SIM_DT));
      };
      const a = run();
      expect(algaeCoverage(a.water.algae)).toBeGreaterThan(0);
      expect(run().water.algae).toEqual(a.water.algae);
    }, 30_000);

    it('graines différentes : vigueurs différentes, donc couvertures différentes', () => {
      const run = (seed: number) => {
        const world = createDefaultWorld(seed) as MutableWorld;
        setWorldLightingInPlace(world, 24);
        return advance(world, Math.round(20 / SIM_DT)).water.algae;
      };
      expect(run(1)).not.toEqual(run(2));
    }, 30_000);
  });
});
