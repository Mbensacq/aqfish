import { KOI, ROUGE, speciesVariantIndex, type SpeciesDefinition } from './species';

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
