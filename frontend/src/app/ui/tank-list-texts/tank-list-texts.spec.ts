import { describe, expect, it } from 'vitest';

import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import {
  TANK_LIST_TEXTS,
  tankListDetail,
  tankListHint,
  type TankListTextKey,
} from '../../sim/tank-list';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { tankListDetailIn, tankListHintIn, tankListKey } from './tank-list-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

const KEYS = Object.keys(TANK_LIST_TEXTS) as TankListTextKey[];

/** Lignes qui atteignent chaque texte : vide, un animal, faim connue, sans granulés, bac mixte. */
const ENTRIES = [
  { animals: 0, liters: 54, hunger: null, pelletFed: 0 },
  { animals: 1, liters: 54, hunger: 0, pelletFed: 1 },
  { animals: 3, liters: 240, hunger: 40, pelletFed: 3 },
  { animals: 4, liters: 120, hunger: null, pelletFed: 0 },
  { animals: 12, liters: 288, hunger: 100, pelletFed: 7 },
  { animals: 2, liters: 60, hunger: Number.NaN, pelletFed: 2 },
] as const;

describe('liste des bacs dans la langue de l’interface (#1110)', () => {
  it('le français du catalogue est celui de sim/tank-list.ts, clé par clé', () => {
    for (const key of KEYS) {
      expect(FR[tankListKey(key)]).toBe(TANK_LIST_TEXTS[key]);
    }
  });

  it('en français, détail et infobulle sont mot pour mot ceux de la simulation', () => {
    for (const entry of ENTRIES) {
      expect(tankListDetailIn(fr, entry)).toBe(tankListDetail(entry));
      expect(tankListHintIn(fr, entry)).toBe(tankListHint(entry));
    }
  });

  it('en anglais, détail et infobulle sont traduits', () => {
    expect(tankListDetailIn(en, ENTRIES[0])).toBe('empty · 54 L');
    expect(tankListDetailIn(en, ENTRIES[1])).toBe('1 animal · 54 L · hunger 0%');
    expect(tankListDetailIn(en, ENTRIES[2])).toBe('3 animals · 240 L · hunger 40%');
    expect(tankListDetailIn(en, ENTRIES[3])).toBe('4 animals · 120 L · no pellets');
    expect(tankListDetailIn(en, ENTRIES[5])).toBe('2 animals · 60 L');
    expect(tankListHintIn(en, ENTRIES[0])).toBeNull();
    expect(tankListHintIn(en, ENTRIES[2])).toBeNull();
    expect(tankListHintIn(en, ENTRIES[3])).toBe(
      'No animal in this tank eats pellets: no hunger to track.',
    );
    expect(tankListHintIn(en, ENTRIES[4])).toBe(
      'Average hunger of the pellet-fed animals only (7 of 12).',
    );
  });
});
