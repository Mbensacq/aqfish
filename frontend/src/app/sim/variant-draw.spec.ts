import { KOI, ROUGE, speciesVariantIndex, type SpeciesDefinition } from './species';
import { MAX_CACHED_BLOCKS, variantPermutation } from './variant-draw';

/** Apparences des individus `from` à `from + 11`, en une chaîne d'indices. */
function drawn(def: SpeciesDefinition, seed: number, from = 0): string {
  return Array.from({ length: 12 }, (_, i) => speciesVariantIndex(def, from + i, seed)).join('');
}

describe('robes tirées de la graine, valeurs exactes (#99, point 3)', () => {
  const EXPECTED: readonly (readonly [seed: number, from: number, robes: string])[] = [
    [0, 0, '102210012210'],
    [1, 0, '021021021021'],
    [42, 0, '120120102021'],
    [42, 12, '021021102120'],
    [42, 3_000_000, '012012012102'],
    [4294967295, 0, '120120201102'],
  ];

  it.each(EXPECTED)('graine %i, à partir du poisson %i : %s', (seed, from, robes) => {
    expect(drawn(KOI, seed, from)).toBe(robes);
    // Le poisson rouge a aussi trois robes : même graine et même rang, même indice.
    expect(drawn(ROUGE, seed, from)).toBe(robes);
  });

  it('quatre apparences : un autre mélange pour la même graine et le même bloc', () => {
    const four = { ...KOI, variants: [...KOI.variants!, KOI.variants![0]] };
    expect(drawn(four, 42)).toBe('123032100231');
    expect(drawn(KOI, 42)).toBe('120120102021');
    expect(drawn(four, 42)).toBe('123032100231');
  });
});

describe('cache des permutations (#99, point 3)', () => {
  it('le mélange d’un bloc n’est calculé qu’une fois : même tableau rendu', () => {
    const first = variantPermutation(42, 0, 3);
    variantPermutation(42, 1, 3);
    variantPermutation(43, 0, 3);
    expect(variantPermutation(42, 0, 3)).toBe(first);
    expect(first).toEqual([1, 2, 0]);
  });

  it('graine, bloc et nombre d’apparences ont chacun leur entrée', () => {
    const first = variantPermutation(0, 0, 3);
    expect(variantPermutation(0xffffffff, 0, 3)).not.toBe(first);
    expect(variantPermutation(0, 1, 3)).not.toBe(first);
    expect(variantPermutation(0, 0, 4)).not.toBe(first);
    expect(variantPermutation(0, 0, 4)).toHaveLength(4);
  });

  it('cache borné : au-delà de la limite, il se vide et recalcule la même permutation', () => {
    const first = variantPermutation(7, 0, 3);
    for (let block = 1; block <= MAX_CACHED_BLOCKS; block++) {
      variantPermutation(7, block, 3);
    }
    const again = variantPermutation(7, 0, 3);
    expect(again).not.toBe(first);
    expect(again).toEqual(first);
  });
});
