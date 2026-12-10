import { describe, expect, it } from 'vitest';

import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import {
  formatKitValue,
  kitAdvice,
  MAX_DROPS,
  startWaterTest,
  WATER_KIT_INFO,
  WATER_KITS,
  WATER_TEST_TICKS,
  waterTestView,
  type KitValue,
  type WaterKit,
  type WaterTestSample,
} from '../../sim/water-test';
import { WATER_TEST_TEXTS, type WaterTestTextKey } from '../../sim/water-test-text';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { kitAdviceIn, kitResultsIn, kitValueTextIn, waterTestKey } from './water-test-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

const KEYS = Object.keys(WATER_TEST_TEXTS) as WaterTestTextKey[];

/** Échantillons qui atteignent chaque conseil : eau propre, à surveiller, trop haute, extrême. */
const SAMPLES: readonly WaterTestSample[] = [
  { ph: 7, ammonia: 0, nitrite: 0, nitrate: 0, gh: 1, kh: 0.2 },
  { ph: 6.5, ammonia: 0.25, nitrite: 0.25, nitrate: 20, gh: 8, kh: 4 },
  { ph: 7.25, ammonia: 1, nitrite: 1, nitrate: 80, gh: 12, kh: 7.5 },
  { ph: 5, ammonia: 20, nitrite: 9, nitrate: 400, gh: MAX_DROPS + 5, kh: Number.NaN },
  { ph: 9.5, ammonia: 0.4, nitrite: 0.6, nitrate: 35, gh: 0, kh: 1 },
];

/** Toutes les valeurs lues des échantillons, par kit. */
function readings(): { kit: WaterKit; values: readonly KitValue[] }[] {
  return WATER_KITS.flatMap((kit) =>
    SAMPLES.map((sample) => ({
      kit,
      values: waterTestView(startWaterTest(kit, sample, 0), WATER_TEST_TICKS).values,
    })),
  );
}

describe('résultat d’un test de l’eau dans la langue de l’interface (#1110)', () => {
  it('le français du catalogue est celui de sim/water-test-text.ts, clé par clé', () => {
    for (const key of KEYS) {
      expect(FR[waterTestKey(key)]).toBe(WATER_TEST_TEXTS[key]);
    }
  });

  it('en français, valeurs et conseils sont mot pour mot ceux de la simulation', () => {
    const advices = new Set<string>();
    for (const { kit, values } of readings()) {
      const view = waterTestView(startWaterTest(kit, SAMPLES[0], 0), WATER_TEST_TICKS);
      expect(view.values.length).toBe(WATER_KIT_INFO[kit].parameters.length);
      for (const value of values) {
        expect(kitValueTextIn(fr, kit, value)).toBe(formatKitValue(kit, value));
      }
      expect(kitAdviceIn(fr, kit, values)).toBe(kitAdvice(kit, values));
      advices.add(kitAdvice(kit, values));
    }
    // Chaque conseil du recueil est atteint par un échantillon.
    const all = KEYS.filter((key) => key.startsWith('advice.')).map((key) => WATER_TEST_TEXTS[key]);
    expect([...advices].sort()).toEqual([...new Set(all)].sort());
  });

  it('la vue d’un test en cours ne porte aucune valeur', () => {
    expect(waterTestView(startWaterTest('ph', SAMPLES[0], 0), 0).values).toEqual([]);
  });

  it('en anglais, unités, gouttes et séparateur décimal suivent la langue', () => {
    expect(kitValueTextIn(en, 'ph', { parameter: 'ph', value: 7, bound: 'dedans' })).toBe('7.0');
    expect(kitValueTextIn(fr, 'ph', { parameter: 'ph', value: 7, bound: 'dedans' })).toBe('7,0');
    expect(
      kitValueTextIn(en, 'ammoniaque', { parameter: 'ammonia', value: 0.25, bound: 'dedans' }),
    ).toBe('0.25 mg/L');
    expect(
      kitValueTextIn(en, 'nitrates', { parameter: 'nitrate', value: 160, bound: 'au-dessus' }),
    ).toBe('≥ 160 mg/L');
    expect(kitValueTextIn(en, 'durete', { parameter: 'gh', value: 1, bound: 'dedans' })).toBe(
      '1 drop',
    );
    expect(kitValueTextIn(en, 'durete', { parameter: 'kh', value: 7, bound: 'dedans' })).toBe(
      '7 drops',
    );
    expect(
      kitResultsIn(en, 'durete', [{ parameter: 'gh', value: 30, bound: 'au-dessus' }]),
    ).toEqual([{ label: 'GH', text: '≥ 30 drops' }]);
    expect(kitAdviceIn(en, 'nitrites', [{ parameter: 'nitrite', value: 0, bound: 'dedans' }])).toBe(
      'Nothing to report: the filter keeps up.',
    );
    expect(kitAdviceIn(en, 'nitrites', [])).toBe('Nothing to report: the filter keeps up.');
    expect(kitAdviceIn(en, 'nitrates', [])).toBe('Nothing to report.');
  });
});
