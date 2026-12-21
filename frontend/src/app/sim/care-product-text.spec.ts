// @vitest-environment node
import { dosePhRegulatorInPlace } from './ph-regulator';
import { freshWater, type MutableWaterState } from './water';

describe('messages des produits du panneau « Soins » (#1102)', () => {
  it('pH : virgule en français, décrit pour l’interface', () => {
    const water = { ...freshWater('tropical'), ph: 7 } as MutableWaterState;
    const outcome = dosePhRegulatorInPlace(water, -1);
    expect(outcome.message).toBe('pH : 6,9.');
    expect(outcome.texts).toEqual({
      key: 'ph.set',
      params: { ph: { key: 'ph.value', params: { units: '6', tenths: '9' } } },
    });
  });

  it('pH non fini : refus, la valeur insérée telle quelle', () => {
    const water = { ...freshWater('tropical'), ph: Number.NaN } as MutableWaterState;
    const outcome = dosePhRegulatorInPlace(water, 1);
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toBe('Dose refusée : le pH est déjà à sa limite (NaN).');
  });
});
