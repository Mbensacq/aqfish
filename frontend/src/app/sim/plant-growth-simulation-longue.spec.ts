// Simulations longues de `plant-growth.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { PLANT_MIN_NITROGEN_GROWTH } from './plant-uptake';
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { DEFAULT_DECOR } from './decor';
import { environmentWater } from './environment';
import { growthOf, isGrowingPlant, plantGrowthAt, plantLimits } from './plant-growth';
import { parseWorld, serializeWorld } from './save';
import { copyWater, readWater } from './water';
import {
  advanceInPlace,
  createDefaultWorld,
  createWorld,
  pruneWorldPlantInPlace,
  setWorldLightingInPlace,
  worldPlantShade,
  worldShownPlantGrowth,
} from './world';
import type { MutableWorld } from './world-types';
const SURFACE = environmentWater('tropical').maxY;
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

/** Bac tropical au décor par défaut, sans animal : avancé vite sur plusieurs jours. */
function emptyTank(): MutableWorld {
  return createWorld(42, [], [], DEFAULT_DECOR, 'tropical') as MutableWorld;
}

describe('pousse des plantes (#477)', () => {
  describe('dans le monde', () => {
    it('éclairage court (lampe, #584) : pousse ralentie d’autant ; 8 h ou plus : inchangée', () => {
      const tall = DEFAULT_DECOR.filter(isGrowingPlant)[0];
      const steps = Math.round(DAY / 4 / SIM_DT);
      const grown = (hours: number | null) => {
        const world = emptyTank();
        if (hours !== null) {
          expect(setWorldLightingInPlace(world, hours)).toBe(true);
        }
        advanceInPlace(world, steps);
        return growthOf(world.water.plantGrowth, tall.seed);
      };
      const byDefault = grown(null);
      expect(byDefault).toBeGreaterThan(0);
      expect(grown(8)).toBe(byDefault);
      expect(grown(14)).toBe(byDefault);
      expect(grown(4)).toBeCloseTo(byDefault / 2, 6);
      expect(grown(6)).toBeCloseTo(byDefault * 0.75, 6);
      expect(grown(0)).toBe(0);
    }, 30_000);

    it('le bac par défaut pousse avec le temps simulé, comme la fonction du temps', () => {
      const world = emptyTank();
      expect(world.water.plantGrowth).toBeUndefined();
      advanceInPlace(world, Math.round(DAY / SIM_DT));
      const tall = DEFAULT_DECOR.filter(isGrowingPlant);
      // Bac sans habitant : aucun azote dissous, les plantes poussent au plancher (#821).
      expect(world.water.ammonia + world.water.nitrate).toBe(0);
      for (const item of tall) {
        const cap = plantLimits(item, SURFACE).cap;
        expect(growthOf(world.water.plantGrowth, item.seed)).toBeCloseTo(
          plantGrowthAt(item.seed, DAY * PLANT_MIN_NITROGEN_GROWTH, cap),
          6,
        );
      }
      expect(Object.keys(world.water.plantGrowth!).sort()).toEqual(
        tall.map((d) => String(d.seed)).sort(),
      );
      const shown = DEFAULT_DECOR.map((_, n) => worldShownPlantGrowth(world, n));
      expect(shown.some((g) => g > 0)).toBe(true);
      expect(shown.filter((_, n) => !isGrowingPlant(DEFAULT_DECOR[n])).every((g) => g === 0)).toBe(
        true,
      );
    }, 30_000);

    it('à 30 s, la pousse affichée du bac par défaut est nulle (captures inchangées)', () => {
      const world = createDefaultWorld(42) as MutableWorld;
      advanceInPlace(world, Math.round(30 / SIM_DT));
      expect(
        DEFAULT_DECOR.map((_, n) => worldShownPlantGrowth(world, n)).every((g) => g === 0),
      ).toBe(true);
      expect(worldPlantShade(world)).toBe(1);
    }, 30_000);

    it('le bassin et le récif ne poussent pas', () => {
      for (const env of ['bassin', 'recif'] as const) {
        const world = createDefaultWorld(42, env) as MutableWorld;
        advanceInPlace(world, Math.round(120 / SIM_DT));
        expect(world.water.plantGrowth).toBeUndefined();
        expect(worldPlantShade(world)).toBe(1);
        expect(pruneWorldPlantInPlace(world, 0)).toBe(false);
      }
    }, 30_000);
  });

  describe('sauvegarde', () => {
    it('aller-retour de la pousse, par l’eau et par la sauvegarde complète', () => {
      const world = emptyTank();
      advanceInPlace(world, Math.round((2 * DAY) / SIM_DT));
      const growth = world.water.plantGrowth!;
      const copy = copyWater(world.water);
      expect(copy.plantGrowth).toEqual(growth);
      expect(copy.plantGrowth).not.toBe(growth);
      const read = readWater(JSON.parse(JSON.stringify(world.water)), 'tropical');
      expect(read.ok && read.water.plantGrowth).toEqual(growth);
      const loaded = parseWorld(serializeWorld(world));
      expect(loaded.ok).toBe(true);
      const restored = loaded.ok ? loaded.world : null;
      expect(restored?.water.plantGrowth).toEqual(growth);
      expect(DEFAULT_DECOR.map((_, n) => worldShownPlantGrowth(restored!, n))).toEqual(
        DEFAULT_DECOR.map((_, n) => worldShownPlantGrowth(world, n)),
      );
    }, 30_000);
  });
});
