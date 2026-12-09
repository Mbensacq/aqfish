import { describe, expect, it } from 'vitest';

import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { ENVIRONMENT_IDS, ENVIRONMENTS } from '../../sim/environment';
import {
  LAMP_MAX_HOURS,
  LAMP_MIN_HOURS,
  lampAdvice,
  lampReadout,
  type LampAdvice,
} from '../../sim/lamp';
import { CURRENT_LEVEL_LABELS, CURRENT_LEVELS } from '../../sim/water-current';
import { WATER_KIT_INFO, WATER_KITS } from '../../sim/water-test';
import { environmentName } from '../control-panel/panel-views';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { currentLevelKey, lampAdviceText, waterKitKey } from './equipment-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/** Lettres accentuées et mots outils du français, absents d'un texte anglais. */
function looksFrench(text: string): boolean {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const french = ['le', 'la', 'les', 'des', 'une', 'pour', 'avec', 'de', 'du', 'et'];
  return /[éèêàùçâîôû]/iu.test(text) || words.some((word) => french.includes(word));
}

/** Durées d'éclairage du réglage, bornes comprises : elles atteignent les trois avis. */
const DURATIONS = Array.from(
  { length: LAMP_MAX_HOURS - LAMP_MIN_HOURS + 1 },
  (_, index) => LAMP_MIN_HOURS + index,
);
const ADVICES: readonly LampAdvice[] = ['courte', 'conseillee', 'longue'];

describe('force du courant dans la langue (#1101)', () => {
  it('français mot pour mot celui de sim/water-current.ts', () => {
    for (const level of CURRENT_LEVELS) {
      expect(fr(currentLevelKey(level))).toBe(CURRENT_LEVEL_LABELS[level]);
    }
  });

  it('anglais sans mot français, une traduction par force', () => {
    const labels = CURRENT_LEVELS.map((level) => en(currentLevelKey(level)));
    expect(labels).toEqual(['off', 'gentle', 'strong']);
    expect(labels.filter(looksFrench)).toEqual([]);
  });
});

describe('nom des kits de test de l’eau dans la langue (#1101)', () => {
  it('français mot pour mot celui de sim/water-test.ts', () => {
    for (const kit of WATER_KITS) {
      expect(fr(waterKitKey(kit))).toBe(WATER_KIT_INFO[kit].label);
    }
  });

  it('anglais sans mot français : « Dureté » devient « Hardness »', () => {
    const labels = WATER_KITS.map((kit) => en(waterKitKey(kit)));
    expect(en(waterKitKey('durete'))).toBe('Hardness');
    expect(new Set(labels).size).toBe(WATER_KITS.length);
    expect(labels.filter(looksFrench)).toEqual([]);
  });
});

describe('avis sur la durée d’éclairage dans la langue (#1101)', () => {
  it('français mot pour mot lampReadout de sim/lamp.ts, pour chaque durée du réglage', () => {
    for (const lighting of DURATIONS) {
      const readout = lampReadout({ lighting });
      expect(lampAdviceText(fr, readout.advice)).toBe(readout.text);
    }
  });

  it('les durées du réglage atteignent les trois avis', () => {
    expect(new Set(DURATIONS.map(lampAdvice))).toEqual(new Set(ADVICES));
  });

  it('anglais sans mot français, bornes conseillées comprises', () => {
    for (const advice of ADVICES) {
      const text = lampAdviceText(en, advice);
      expect(looksFrench(text)).toBe(false);
      expect(text).toContain('(advised: 8 to 10 h, game approximation)');
    }
    expect(lampAdviceText(en, 'conseillee')).toBe(
      'advised duration (advised: 8 to 10 h, game approximation)',
    );
  });
});

describe('nom des milieux du panneau dans la langue (#1101)', () => {
  it('français mot pour mot celui de sim/environment.ts, anglais sans mot français', () => {
    for (const id of ENVIRONMENT_IDS) {
      expect(environmentName(fr, id)).toBe(ENVIRONMENTS[id].name);
      expect(looksFrench(environmentName(en, id))).toBe(false);
    }
    expect(environmentName(en, 'recif')).toBe('Reef');
  });
});
