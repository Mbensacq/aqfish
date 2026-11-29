import { describe, expect, it } from 'vitest';

import { inPolygon, profileAt, rasterizeShape, type FishShape } from './fish-shape';
import { GUPPY_MALE_SHAPE, KOI_SHAPE, NEON_SHAPE } from './fish-shapes';

const SHAPES: readonly [string, FishShape, number][] = [
  ['néon', NEON_SHAPE, 10],
  ['guppy mâle', GUPPY_MALE_SHAPE, 9],
  ['koï', KOI_SHAPE, 13],
];

describe('profileAt', () => {
  const profile = [
    [0, 0],
    [1, 2],
    [2, 2],
  ] as const;

  it('interpole entre deux points', () => {
    expect(profileAt(profile, 0.5)).toBeCloseTo(1);
    expect(profileAt(profile, 1.5)).toBeCloseTo(2);
  });

  it('reste constant hors des bornes', () => {
    expect(profileAt(profile, -1)).toBe(0);
    expect(profileAt(profile, 5)).toBe(2);
  });

  it('refuse un profil vide', () => {
    expect(() => profileAt([], 0)).toThrow('Profil vide');
  });
});

describe('inPolygon', () => {
  const square = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ] as const;

  it('distingue intérieur et extérieur', () => {
    expect(inPolygon(square, 0.5, 0.5)).toBe(true);
    expect(inPolygon(square, 1.5, 0.5)).toBe(false);
    expect(inPolygon(square, 0.5, -0.1)).toBe(false);
  });
});

describe('rasterizeShape', () => {
  it('refuse une finesse invalide', () => {
    expect(() => rasterizeShape(NEON_SHAPE, 1)).toThrow('colonnes invalide');
    expect(() => rasterizeShape(NEON_SHAPE, 12.5)).toThrow('colonnes invalide');
  });

  for (const [name, shape, base] of SHAPES) {
    for (const k of [1, 2, 3]) {
      const columns = base * k;

      it(`${name} ×${k} : gabarit cohérent`, () => {
        const { template, bodyFins } = rasterizeShape(shape, columns);
        expect(template.body.every((row) => row.length === columns)).toBe(true);
        expect(template.body.length % 2).toBe(0);
        expect(template.tail.length % 2).toBe(0);
        expect(bodyFins.length).toBe(template.body.length);
        expect(bodyFins.every((row) => row.length === columns)).toBe(true);
        const depths = template.bodyColumnDepths ?? [];
        expect(depths).toHaveLength(columns);
        for (const d of depths) {
          expect(d).toBeGreaterThanOrEqual(1);
          expect(d).toBeLessThanOrEqual(template.bodyDepth);
          expect(d % 2).toBe(template.bodyDepth % 2);
        }
      });

      it(`${name} ×${k} : un œil, aucune nageoire sur le corps`, () => {
        const { template, bodyFins } = rasterizeShape(shape, columns);
        expect(template.body.join('')).toContain('e');
        template.body.forEach((row, r) => {
          for (let c = 0; c < columns; c++) {
            expect(row[c] !== '.' && bodyFins[r][c] !== '.').toBe(false);
          }
        });
      });
    }
  }

  it('est déterministe', () => {
    expect(rasterizeShape(KOI_SHAPE, 26)).toEqual(rasterizeShape(KOI_SHAPE, 26));
  });

  it('double à peu près la longueur de la caudale en doublant la finesse', () => {
    const fine = rasterizeShape(GUPPY_MALE_SHAPE, 18).template.tail[0].length;
    const coarse = rasterizeShape(GUPPY_MALE_SHAPE, 9).template.tail[0].length;
    expect(Math.abs(fine - 2 * coarse)).toBeLessThanOrEqual(1);
  });

  it('garde la bande bleue du néon visible à finesse ×2', () => {
    const { template } = rasterizeShape(NEON_SHAPE, 20);
    const stripe = template.body
      .join('')
      .split('')
      .filter((ch) => ch === 's').length;
    expect(stripe).toBeGreaterThanOrEqual(20);
  });
});
