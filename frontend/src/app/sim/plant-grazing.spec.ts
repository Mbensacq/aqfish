// @vitest-environment node
import { SIM_DT } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import type { DecorItem } from './decor';
import { advanceEcosystemInPlace } from './ecosystem-step';
import { environmentWater } from './environment';
import { eatsPlants, grazePlantsInPlace, isEdibleBy, PLANT_EATERS } from './plant-grazing';
import { plantLimits, type MutablePlantGrowth } from './plant-growth';
import type { PlantSpeciesId } from './plant-species';
import { parseWorld, serializeWorld } from './save';
import type { MutableWaterState } from './water';
import { createWorld } from './world';
import type { MutableWorld } from './world-types';

const SURFACE = environmentWater('eaufroide').maxY;
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

function tall(seed: number, species?: PlantSpeciesId, x = 0): DecorItem {
  return {
    kind: 'plant',
    form: 'tall',
    x,
    z: 0,
    rotation: 0,
    scale: 1,
    seed,
    ...(species && { species }),
  };
}

const EGERIA = tall(51, 'egeria-densa');
const DEFAULT_TALL = tall(52);
const LUDWIGIA = tall(53, 'ludwigia', 0.2);
const CABOMBA = tall(54, 'cabomba', -0.2);
const TUFT: DecorItem = { ...tall(55), form: 'tuft' };

function key(item: DecorItem): string {
  return plantLimits(item, SURFACE).key;
}

describe('Plantes mangées (#948)', () => {
  it('les mangeurs du catalogue sont le poisson rouge et le koï, en approximation de jeu', () => {
    expect(eatsPlants('rouge')).toBe(true);
    expect(eatsPlants('koi')).toBe(true);
    expect(eatsPlants('neon')).toBe(false);
    expect(PLANT_EATERS.rouge?.status.kind).toBe('approximation');
  });

  it('une plante est comestible pour les espèces listées dans « mangée par », plantes à tige seulement', () => {
    expect(isEdibleBy(EGERIA, 'rouge')).toBe(true);
    expect(isEdibleBy(DEFAULT_TALL, 'rouge')).toBe(true); // égéria par défaut
    expect(isEdibleBy(CABOMBA, 'koi')).toBe(false);
    expect(isEdibleBy(LUDWIGIA, 'rouge')).toBe(false);
    expect(isEdibleBy(TUFT, 'rouge')).toBe(false);
  });

  it('un poisson rouge réduit une plante comestible ; une plante non listée n’est pas touchée', () => {
    const growth: MutablePlantGrowth = { [key(EGERIA)]: 5, [key(LUDWIGIA)]: 5 };
    const eaten = grazePlantsInPlace(
      growth,
      [EGERIA, LUDWIGIA],
      [{ species: 'rouge' }],
      DAY / 2,
      SURFACE,
    );
    expect(eaten).toBeCloseTo(0.5, 12);
    expect(growth[key(EGERIA)]).toBeCloseTo(4.5, 12);
    expect(growth[key(LUDWIGIA)]).toBe(5);
  });

  it('jamais sous le seuil minimal : la hauteur d’origine ; la plante reste au décor', () => {
    const growth: MutablePlantGrowth = { [key(EGERIA)]: 0.5 };
    const decor = [EGERIA];
    const eaten = grazePlantsInPlace(growth, decor, [{ species: 'koi' }], 10 * DAY, SURFACE);
    expect(eaten).toBe(0.5);
    expect(growth[key(EGERIA)]).toBeUndefined();
    expect(decor).toEqual([EGERIA]);
    expect(grazePlantsInPlace(growth, decor, [{ species: 'koi' }], DAY, SURFACE)).toBe(0);
  });

  it('la bouchée se répartit en proportion de la pousse ; deux mangeurs mangent deux fois plus', () => {
    const egeria2 = tall(56, 'egeria-densa', 0.3);
    const growth: MutablePlantGrowth = { [key(EGERIA)]: 6, [key(egeria2)]: 2 };
    const two = [{ species: 'rouge' as const }, { species: 'rouge' as const }];
    expect(grazePlantsInPlace(growth, [EGERIA, egeria2], two, DAY / 4, SURFACE)).toBeCloseTo(
      0.5,
      12,
    );
    expect(growth[key(EGERIA)]).toBeCloseTo(5.625, 12);
    expect(growth[key(egeria2)]).toBeCloseTo(1.875, 12);
  });

  it('sans pousse, sans mangeur ou sans plante comestible : rien ne change', () => {
    expect(grazePlantsInPlace(undefined, [EGERIA], [{ species: 'rouge' }], DAY, SURFACE)).toBe(0);
    const growth: MutablePlantGrowth = { [key(EGERIA)]: 3 };
    expect(grazePlantsInPlace(growth, [EGERIA], [{ species: 'neon' }], DAY, SURFACE)).toBe(0);
    expect(grazePlantsInPlace(growth, [LUDWIGIA], [{ species: 'rouge' }], DAY, SURFACE)).toBe(0);
    expect(growth).toEqual({ [key(EGERIA)]: 3 });
  });

  it('refuse un pas invalide', () => {
    expect(() => grazePlantsInPlace({}, [EGERIA], [], -1, SURFACE)).toThrow(RangeError);
  });

  it('dans un bac d’eau froide, des poissons rouges freinent la pousse, qui reprend sans eux', () => {
    function grownWith(count: number): number {
      const world = createWorld(
        7,
        count > 0 ? [{ species: 'rouge', count }] : [],
        [],
        [EGERIA],
        'eaufroide',
      ) as MutableWorld;
      (world.water as MutableWaterState).nitrate = 10;
      advanceEcosystemInPlace(world, DAY / 2);
      return world.water.plantGrowth?.[key(EGERIA)] ?? 0;
    }
    const alone = grownWith(0);
    const grazed = grownWith(2);
    expect(alone).toBeGreaterThan(0);
    expect(grazed).toBeLessThan(alone);
    expect(grazed).toBeGreaterThan(0);
  });

  it('les sauvegardes restent lisibles : pousse et décor relus, aucune plante supprimée', () => {
    const world = createWorld(7, [{ species: 'rouge', count: 1 }], [], [EGERIA, TUFT], 'eaufroide');
    advanceEcosystemInPlace(world as MutableWorld, SIM_DT * 600);
    const parsed = parseWorld(serializeWorld(world));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.world.decor.length).toBe(2);
      expect(parsed.world.water.plantGrowth).toEqual(world.water.plantGrowth);
    }
  });
});
