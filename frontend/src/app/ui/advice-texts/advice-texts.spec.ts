import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { lifespanSeconds, YEAR_SECONDS } from '../../sim/aging';
import { AGING_TEXTS, ageRows, eldestText, type AgeSpan } from '../../sim/aging-text';
import { DEFAULT_DAY_LENGTH_SECONDS } from '../../sim/daylight';
import { FEEDING_TEXTS, feedingLine } from '../../sim/feeding-advice';
import { PHARMACY_PRODUCTS } from '../../sim/pharmacy';
import { SIDE_EFFECT_TEXTS, sideEffectWarning } from '../../sim/side-effects';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { ADVICE_EN } from '../i18n/catalog-advice-en';
import { ADVICE_FR } from '../i18n/catalog-advice-fr';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import {
  ageRowsIn,
  agingKey,
  eldestTextIn,
  feedingKey,
  feedingLineIn,
  sideEffectKey,
  sideEffectWarningIn,
} from './advice-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

const DAY = DEFAULT_DAY_LENGTH_SECONDS;
const ALL_SPECIES = Object.keys(SPECIES) as SpeciesId[];

/** Âges extrêmes qui atteignent chaque texte de l'âge (jour, ans, plage, fin de vie). */
function spansOf(species: SpeciesId): readonly AgeSpan[] {
  const end = lifespanSeconds(species);
  return [
    { youngest: 10, oldest: 20 },
    { youngest: DAY, oldest: DAY + 5 },
    { youngest: 3 * DAY, oldest: YEAR_SECONDS },
    { youngest: DAY, oldest: 2 * YEAR_SECONDS + 3 * DAY },
    { youngest: YEAR_SECONDS + DAY, oldest: end },
    { youngest: DAY, oldest: end + DAY },
  ];
}

/**
 * Mots des textes français du catalogue (hors valeurs insérées) absents de l'anglais : aucun ne
 * doit rester dans un texte composé en anglais.
 */
const FRENCH_WORDS = new Set(
  Object.entries(ADVICE_FR).flatMap(([key, text]) => {
    const english = ADVICE_EN[key as keyof typeof ADVICE_EN].split(/[^\p{L}]+/u);
    return text
      .replace(/\{\w+\}/g, ' ')
      .split(/[^\p{L}’]+/u)
      .filter((word) => word.length > 1 && !english.includes(word));
  }),
);

/** Mots français du catalogue présents dans `text`. */
function frenchIn(text: string): string[] {
  return text.split(/[^\p{L}’]+/u).filter((word) => FRENCH_WORDS.has(word));
}

/** Tous les textes anglais de la tranche : lignes d'âge, alimentation, effets, doyen. */
function englishTexts(): string[] {
  const texts: string[] = [];
  for (const species of ALL_SPECIES) {
    for (const span of [undefined, ...spansOf(species)]) {
      for (const row of ageRowsIn(en, species, span)) {
        texts.push(row.label, row.value, row.status);
      }
    }
    texts.push(feedingLineIn(en, species));
    texts.push(eldestTextIn(en, { id: 1, species, age: 2 * YEAR_SECONDS + 3 * DAY }) ?? '');
  }
  for (const product of PHARMACY_PRODUCTS) {
    texts.push(sideEffectWarningIn(en, product) ?? '');
  }
  return texts;
}

describe('catalogue de l’âge, du nourrissage et des effets secondaires (#1093)', () => {
  it('le français du catalogue est celui de la simulation, mot pour mot, sans clé de trop', () => {
    const expected: Record<string, string> = {};
    for (const [key, text] of Object.entries(AGING_TEXTS)) {
      expected[agingKey(key as keyof typeof AGING_TEXTS)] = text;
    }
    for (const [key, text] of Object.entries(FEEDING_TEXTS)) {
      expected[feedingKey(key as keyof typeof FEEDING_TEXTS)] = text;
    }
    for (const [key, text] of Object.entries(SIDE_EFFECT_TEXTS)) {
      expected[sideEffectKey(key as keyof typeof SIDE_EFFECT_TEXTS)] = text;
    }
    expect(ADVICE_FR).toEqual(expected);
  });

  it('l’anglais a les mêmes clés et les mêmes valeurs insérées', () => {
    expect(Object.keys(ADVICE_EN).sort()).toEqual(Object.keys(ADVICE_FR).sort());
    expect(catalogIssues(ADVICE_FR, ADVICE_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });
});

describe('âge et durée de vie dans la langue (#1093)', () => {
  it('en français, les lignes sont celles de la simulation, pour chaque espèce et chaque âge', () => {
    for (const species of ALL_SPECIES) {
      for (const span of [undefined, ...spansOf(species)]) {
        expect(ageRowsIn(fr, species, span)).toEqual(ageRows(species, span));
      }
    }
  });

  it('en anglais : intitulés, accords, plage, fin de vie et durée de vie', () => {
    const [age, average] = ageRowsIn(en, 'neon', { youngest: DAY, oldest: YEAR_SECONDS + DAY });
    expect(age).toMatchObject({
      label: 'Age in the tank',
      value: 'from 1 day to 1 year and 1 day',
      status: 'Simulation: game days (ADR 0187)',
    });
    expect(average).toMatchObject({ label: 'Average lifespan', value: '4 years' });
    expect(ageRowsIn(en, 'neon', { youngest: 10, oldest: 20 })[0]!.value).toBe('less than a day');
    const late = ageRowsIn(en, 'neon', {
      youngest: 2 * DAY,
      oldest: lifespanSeconds('neon') + DAY,
    });
    expect(late[0]!.value).toBe(
      'from 2 days to 4 years and 1 day (the oldest is nearing the end of its life)',
    );
  });

  it('durée de vie de moins de deux ans : singulier en français, pluriel en anglais', () => {
    expect(ageRowsIn(fr, 'cerise', undefined)[0]!.value).toBe('1,5 an');
    expect(ageRowsIn(en, 'cerise', undefined)[0]!.value).toBe('1.5 years');
  });

  it('doyen du bac : français de la simulation, anglais avec le nom traduit', () => {
    const oldest = { id: 3, species: 'neon' as const, age: YEAR_SECONDS + 2 * DAY };
    expect(eldestTextIn(fr, oldest)).toBe(eldestText(oldest));
    expect(eldestTextIn(en, null)).toBeNull();
    expect(eldestTextIn(en, { id: 1, species: 'neon', age: 3 * DAY })).toBe(
      'Oldest in the tank: Neon tetra, 3 days.',
    );
  });
});

describe('conseil de nourrissage dans la langue (#1093)', () => {
  it('en français, la ligne est celle de la simulation pour chaque espèce', () => {
    for (const species of ALL_SPECIES) {
      expect(feedingLineIn(fr, species)).toBe(feedingLine(species));
    }
  });

  it('en anglais : types de nourriture traduits et fréquence', () => {
    expect(feedingLineIn(en, 'neon')).toBe(
      'Feed: flakes or floating pellets, as much as is eaten in two minutes, once or twice a day.',
    );
    expect(feedingLineIn(en, 'axolotl')).toMatch(/, two to three times a week\.$/);
  });
});

describe('effets secondaires dans la langue (#1093)', () => {
  it('en français, l’avertissement est celui de la simulation pour chaque produit', () => {
    for (const product of PHARMACY_PRODUCTS) {
      expect(sideEffectWarningIn(fr, product)).toBe(sideEffectWarning(product));
    }
  });

  it('en anglais : éléments, effets, sources et liaison', () => {
    expect(sideEffectWarningIn(en, 'sel')).toBe(
      'Side effects: Plants: growth slowed by 10% per g/L (game approximation); ' +
        'Invertebrates: toxic, refused if the tank has any (caution, not verified).',
    );
    expect(sideEffectWarningIn(en, 'conditionneur')).toBeNull();
  });
});

describe('aucun mot français en anglais (#1093)', () => {
  it('les mots français repérés existent (le test n’est pas vide)', () => {
    expect(FRENCH_WORDS.has('jours')).toBe(true);
    expect(FRENCH_WORDS.has('donner')).toBe(true);
    expect(FRENCH_WORDS.has('secondaires')).toBe(true);
  });

  it('âge, alimentation, doyen et effets secondaires composés en anglais', () => {
    const texts = englishTexts();
    expect(texts.length).toBeGreaterThan(100);
    expect(texts.flatMap(frenchIn)).toEqual([]);
  });
});
