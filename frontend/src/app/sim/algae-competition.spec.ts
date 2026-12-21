// @vitest-environment node
import {
  ALGAE_COMPETITION_HALF_MG_N_PER_L_DAY,
  algaeCompetitionFactor,
  strongPlantCapacity,
} from './algae-competition';
import { algaeCoverage, algaePatches, stepAlgaeInPlace, type AlgaeWater } from './algae';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import type { DecorItem } from './decor';
import { environmentWater } from './environment';
import type { PlantSpeciesId } from './plant-species';
import { PLANT_FOOTPRINT_M2, PLANT_UPTAKE_MG_N_PER_M2_DAY } from './plant-uptake';
import type { MutableWaterState } from './water';
import { createWorld } from './world';
import { stepAlgaeStageInPlace } from './world-step-life';
import type { MutableWorld } from './world-types';

const SURFACE = environmentWater('tropical').maxY;
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

function plant(
  seed: number,
  form: 'tall' | 'tuft' | 'floating',
  species?: PlantSpeciesId,
): DecorItem {
  return {
    kind: 'plant',
    form,
    x: -0.5 + (seed % 8) * 0.14,
    z: -0.1,
    rotation: 0,
    scale: 1,
    seed,
    ...(species && { species }),
  };
}

/** Bac très planté en espèces rapides : seize tiges (hygrophile, égéria). */
function fastPlants(): DecorItem[] {
  return Array.from({ length: 16 }, (_, i) =>
    plant(200 + i, 'tall', i % 2 === 0 ? 'hygrophile' : 'egeria-densa'),
  );
}

describe('Concurrence des plantes et des algues (#948)', () => {
  it('capacité des plantes fortes par litre et par jour ; les plantes lentes ne comptent pas', () => {
    const tall = plant(1, 'tall');
    expect(strongPlantCapacity([tall], undefined, SURFACE, 10)).toBeCloseTo(
      (PLANT_FOOTPRINT_M2.tall * PLANT_UPTAKE_MG_N_PER_M2_DAY.rapide) / 10,
      12,
    );
    expect(
      strongPlantCapacity(
        [plant(2, 'tuft'), plant(3, 'tall', 'hygrophile')],
        undefined,
        SURFACE,
        10,
      ),
    ).toBeCloseTo((PLANT_FOOTPRINT_M2.tall * PLANT_UPTAKE_MG_N_PER_M2_DAY.rapide) / 10, 12);
    expect(strongPlantCapacity([plant(4, 'floating')], undefined, SURFACE, 1)).toBeCloseTo(
      PLANT_FOOTPRINT_M2.floating * PLANT_UPTAKE_MG_N_PER_M2_DAY.flottante,
      12,
    );
    expect(strongPlantCapacity([plant(2, 'tuft')], undefined, SURFACE, 10)).toBe(0);
    expect(strongPlantCapacity([tall], undefined, SURFACE, 0)).toBe(0);
  });

  it('facteur : 1 sans plante forte, la moitié à la demi-capacité, décroissant', () => {
    expect(algaeCompetitionFactor(0)).toBe(1);
    expect(algaeCompetitionFactor(Number.NaN)).toBe(1);
    expect(algaeCompetitionFactor(-1)).toBe(1);
    expect(algaeCompetitionFactor(ALGAE_COMPETITION_HALF_MG_N_PER_L_DAY)).toBe(0.5);
    expect(algaeCompetitionFactor(1)).toBeLessThan(algaeCompetitionFactor(0.1));
    expect(algaeCompetitionFactor(1e9)).toBeGreaterThan(0);
  });

  it('stepAlgaeInPlace : facteur 1 identique au pas sans concurrence, facteur 0,5 deux fois plus lent', () => {
    const patches = algaePatches(3, environmentWater('tropical'));
    const water = (): AlgaeWater => ({ nitrate: 40, lighting: 14 });
    const a = stepAlgaeInPlace(water(), DAY, patches);
    const b = stepAlgaeInPlace(water(), DAY, patches, 1);
    const c = stepAlgaeInPlace(water(), DAY, patches, 0.5);
    expect(b.algae).toEqual(a.algae);
    expect(algaeCoverage(c.algae)).toBeCloseTo(algaeCoverage(a.algae) / 2, 12);
  });

  it('un bac très planté en espèces rapides a moins d’algues qu’un bac nu, toutes choses égales', () => {
    function algaeAfter(decor: DecorItem[]): number {
      const world = createWorld(11, [], [], decor, 'tropical') as MutableWorld;
      const water = world.water as MutableWaterState;
      water.nitrate = 40;
      water.lighting = 14;
      for (let t = 0; t < DAY; t += 60) {
        stepAlgaeStageInPlace(world, 60, 60);
      }
      return algaeCoverage(world.water.algae);
    }
    const bare = algaeAfter([]);
    const planted = algaeAfter(fastPlants());
    expect(bare).toBeGreaterThan(0);
    expect(planted).toBeLessThan(bare * 0.7);
    expect(planted).toBeGreaterThan(0);
  });
});
