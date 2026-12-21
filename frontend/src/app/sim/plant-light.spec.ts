// @vitest-environment node
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import type { DecorItem } from './decor';
import { environmentWater } from './environment';
import {
  lightScaleOf,
  PLANT_DECLINE_MAX,
  PLANT_HIGH_LIGHT_MIN,
  PLANT_LOW_LIGHT_FULL,
  plantLightResponse,
} from './plant-light';
import { plantLimits, stepPlantGrowthInPlace } from './plant-growth';
import type { PlantSpeciesId } from './plant-species';

const SURFACE = environmentWater('tropical').maxY;
const DAY = DEFAULT_DAY_LENGTH_SECONDS;

function tall(seed: number, species?: PlantSpeciesId): DecorItem {
  return {
    kind: 'plant',
    form: 'tall',
    x: 0,
    z: 0,
    rotation: 0,
    scale: 1,
    seed,
    ...(species && { species }),
  };
}

describe('plantLightResponse (#948)', () => {
  it('à éclairage faible, une espèce à fort besoin croît moins qu’une espèce à faible besoin', () => {
    for (const light of [0.1, 0.3, 0.5, 0.7]) {
      expect(plantLightResponse('fort', light)).toBeLessThan(plantLightResponse('faible', light));
      expect(plantLightResponse('fort', light)).toBeLessThan(plantLightResponse('moyen', light));
    }
  });

  it('à éclairage fort, l’égalité', () => {
    expect(plantLightResponse('faible', 1)).toBe(1);
    expect(plantLightResponse('moyen', 1)).toBe(1);
    expect(plantLightResponse('fort', 1)).toBe(1);
    expect(plantLightResponse('fort', 3)).toBe(1);
  });

  it('besoin moyen : la règle d’avant #948 (la lumière seule)', () => {
    for (const light of [0, 0.25, 0.5, 0.99, 1]) {
      expect(plantLightResponse('moyen', light)).toBe(light);
    }
  });

  it('besoin faible : pousse pleine dès la moitié de la lumière, rien dans le noir', () => {
    expect(plantLightResponse('faible', PLANT_LOW_LIGHT_FULL)).toBe(1);
    expect(plantLightResponse('faible', PLANT_LOW_LIGHT_FULL / 2)).toBeCloseTo(0.5, 12);
    expect(plantLightResponse('faible', 0)).toBe(0);
  });

  it('besoin fort : dépérit sous la moitié de la lumière, au plus PLANT_DECLINE_MAX dans le noir', () => {
    expect(plantLightResponse('fort', PLANT_HIGH_LIGHT_MIN)).toBe(0);
    expect(plantLightResponse('fort', 0.25)).toBeLessThan(0);
    expect(plantLightResponse('fort', 0)).toBe(-PLANT_DECLINE_MAX);
  });

  it('une lumière non finie ou négative compte pour le noir', () => {
    for (const light of [Number.NaN, -1, Number.POSITIVE_INFINITY]) {
      expect(plantLightResponse('faible', light)).toBe(0);
      expect(plantLightResponse('fort', light)).toBe(-PLANT_DECLINE_MAX);
    }
  });
});

describe('lightScaleOf (#948)', () => {
  it('exactement 1 pour le besoin moyen, quelle que soit la lumière', () => {
    for (const light of [0, 0.3, 1, Number.NaN]) {
      expect(lightScaleOf('moyen', light)).toBe(1);
    }
  });

  it('réponse de l’espèce rapportée à la lumière, 0 dans le noir pour un faible besoin', () => {
    expect(lightScaleOf('faible', 0.25)).toBeCloseTo(2, 12);
    expect(lightScaleOf('faible', 1)).toBe(1);
    expect(lightScaleOf('faible', 0)).toBe(0);
    expect(lightScaleOf('fort', 0.75)).toBeCloseTo(0.5 / 0.75, 12);
    expect(lightScaleOf('fort', 0.2)).toBeLessThan(0);
  });
});

describe('stepPlantGrowthInPlace selon le besoin de lumière (#948)', () => {
  const egeria = tall(41, 'egeria-densa');
  const ludwigia = tall(41, 'ludwigia');

  function grownFor(item: DecorItem, light: number, days: number): number {
    const growth = stepPlantGrowthInPlace(undefined, [item], days * DAY, SURFACE, {
      factor: light,
      light,
    });
    return growth?.[String(item.seed)] ?? 0;
  }

  it('un facteur seul vaut ce facteur à lumière pleine ; les conditions ne sont que lues (#950)', () => {
    const conditions = Object.freeze({ factor: 0.4, light: 1 });
    for (const item of [egeria, ludwigia]) {
      const alone = stepPlantGrowthInPlace(undefined, [item], DAY, SURFACE, 0.4);
      const given = stepPlantGrowthInPlace(undefined, [item], DAY, SURFACE, conditions);
      expect(given).toEqual(alone);
      expect(alone?.[String(item.seed)]).toBeGreaterThan(0);
    }
    expect(stepPlantGrowthInPlace(undefined, [egeria], DAY, SURFACE, 0)).toBeUndefined();
  });

  it('à lumière pleine, même pousse qu’avant (#948 ne change rien au bac par défaut)', () => {
    const before = stepPlantGrowthInPlace(undefined, [tall(41)], DAY, SURFACE, 1);
    const after = stepPlantGrowthInPlace(undefined, [egeria], DAY, SURFACE, {
      factor: 1,
      light: 1,
    });
    expect(after).toEqual(before);
    expect(grownFor(ludwigia, 1, 1)).toBe(grownFor(egeria, 1, 1));
  });

  it('à lumière réduite, la plante à fort besoin pousse moins que celle à besoin moyen', () => {
    expect(grownFor(ludwigia, 0.75, 0.5)).toBeLessThan(grownFor(egeria, 0.75, 0.5));
    expect(grownFor(ludwigia, 0.75, 0.5)).toBeGreaterThan(0);
  });

  it('sous la moitié de la lumière, une plante à fort besoin dépérit jusqu’à sa hauteur d’origine, sans être retirée', () => {
    const { key } = plantLimits(ludwigia, SURFACE);
    const growth: Record<string, number> = { [key]: 4 };
    const decor = [ludwigia];
    stepPlantGrowthInPlace(growth, decor, DAY / 4, SURFACE, { factor: 0.2, light: 0.2 });
    expect(growth[key]).toBeLessThan(4);
    expect(growth[key]).toBeGreaterThan(0);
    stepPlantGrowthInPlace(growth, decor, 30 * DAY, SURFACE, { factor: 0.2, light: 0.2 });
    expect(growth[key]).toBeUndefined();
    expect(decor).toEqual([ludwigia]);
    // Lumière revenue : elle repousse.
    stepPlantGrowthInPlace(growth, decor, DAY, SURFACE, { factor: 1, light: 1 });
    expect(growth[key]).toBeGreaterThan(0);
  });

  it('une plante à besoin moyen ne dépérit pas dans le noir : elle cesse de pousser', () => {
    const { key } = plantLimits(egeria, SURFACE);
    const growth: Record<string, number> = { [key]: 4 };
    stepPlantGrowthInPlace(growth, [egeria], DAY, SURFACE, { factor: 0, light: 0 });
    expect(growth[key]).toBe(4);
  });
});
