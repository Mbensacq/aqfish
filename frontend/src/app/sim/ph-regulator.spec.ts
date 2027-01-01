import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import {
  dosePhRegulatorInPlace,
  PH_REGULATOR_DOSES_PER_DAY,
  PH_REGULATOR_MAX_PER_DAY,
  PH_REGULATOR_WAIT_SECONDS,
  stepPhRegulatorInPlace,
  type PhRegulatorDirection,
} from './ph-regulator';
import { freshWater, type MutableWaterState } from './water';

/** Régulateur de pH (#531, ADR 0122) : valeurs exactes du modèle et de ses bornes (#26). */

const WARNING =
  'Éviter les variations brusques : au plus 0,3 de pH par jour, elles stressent les animaux.';

/** Eau neuve du bac tropical au pH `ph`, avec l'attente `wait` si elle est donnée. */
function waterAt(ph: number, wait?: number): MutableWaterState {
  const water: MutableWaterState = { ...freshWater('tropical'), ph };
  if (wait !== undefined) {
    water.phRegulatorWait = wait;
  }
  return water;
}

describe('dose de régulateur de pH', () => {
  it.each<[PhRegulatorDirection, number, string]>([
    [1, 7.1, 'pH : 7,1.'],
    [-1, 6.9, 'pH : 6,9.'],
  ])('sens %i : déplace le pH de 7 à %f et lance 400 s d’attente', (direction, ph, message) => {
    const water = waterAt(7);
    const outcome = dosePhRegulatorInPlace(water, direction);
    expect(outcome).toMatchObject({
      ok: true,
      message,
      warning: WARNING,
      warningTexts: { key: 'ph.warning' },
    });
    expect(water.ph).toBeCloseTo(ph, 12);
    expect(water.phRegulatorWait).toBe(400);
  });

  it.each<[PhRegulatorDirection, number, number]>([
    [1, 9.45, 9.5],
    [-1, 4.05, 4],
  ])('sens %i depuis %f : s’arrête à la borne %f', (direction, from, bound) => {
    const water = waterAt(from);
    expect(dosePhRegulatorInPlace(water, direction).ok).toBe(true);
    expect(water.ph).toBe(bound);
  });

  it.each<[PhRegulatorDirection, number, string]>([
    [1, 9.5, '9,5'],
    [-1, 4, '4,0'],
    [1, Number.POSITIVE_INFINITY, '9,5'],
    [1, Number.NaN, 'NaN'],
  ])('sens %i au pH %f : refuse pour cause de borne (%s), eau intacte', (direction, ph, shown) => {
    const water = waterAt(ph);
    expect(dosePhRegulatorInPlace(water, direction)).toMatchObject({
      ok: false,
      reason: 'borne',
      message: `Dose refusée : le pH est déjà à sa limite (${shown}).`,
    });
    expect(water).toEqual(waterAt(ph));
  });

  it('depuis une borne, accepte une dose dans l’autre sens', () => {
    const high = waterAt(9.5);
    const low = waterAt(4);
    expect(dosePhRegulatorInPlace(high, -1).ok).toBe(true);
    expect(dosePhRegulatorInPlace(low, 1).ok).toBe(true);
    expect(high.ph).toBeCloseTo(9.4, 12);
    expect(low.ph).toBeCloseTo(4.1, 12);
  });

  it('pendant l’attente : refuse avec la mise en garde, eau intacte', () => {
    const water = waterAt(7, 0.5);
    expect(dosePhRegulatorInPlace(water, 1)).toEqual({
      ok: false,
      reason: 'trop-tot',
      message: `Dose refusée : attendre avant de corriger encore le pH. ${WARNING}`,
      texts: { key: 'ph.tooSoon', params: { warning: { key: 'ph.warning' } } },
    });
    expect(water).toEqual(waterAt(7, 0.5));
  });
});

describe('attente entre deux doses de régulateur de pH', () => {
  it('décompte la durée du pas', () => {
    const water = waterAt(7, 400);
    stepPhRegulatorInPlace(water, 150);
    expect(water.phRegulatorWait).toBe(250);
  });

  it.each([10, 10.5])('un pas de %f s efface une attente de 10 s', (dt) => {
    const water = waterAt(7, 10);
    stepPhRegulatorInPlace(water, dt);
    expect('phRegulatorWait' in water).toBe(false);
  });

  it('sans attente : ne change rien à l’eau', () => {
    const water = waterAt(7);
    stepPhRegulatorInPlace(water, 1);
    expect('phRegulatorWait' in water).toBe(false);
    expect(water).toEqual(waterAt(7));
  });

  it('une journée de doses au plus tôt monte le pH de 0,3 exactement', () => {
    const water = waterAt(7);
    let accepted = 0;
    for (let second = 0; second < DEFAULT_DAY_LENGTH_SECONDS; second += 1) {
      accepted += dosePhRegulatorInPlace(water, 1).ok ? 1 : 0;
      stepPhRegulatorInPlace(water, 1);
    }
    expect(accepted).toBe(3);
    expect(PH_REGULATOR_DOSES_PER_DAY).toBe(3);
    expect(PH_REGULATOR_WAIT_SECONDS).toBe(400);
    expect(PH_REGULATOR_MAX_PER_DAY).toBeCloseTo(0.3, 12);
    expect(water.ph).toBeCloseTo(7.3, 12);
  });
});
