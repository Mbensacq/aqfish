import { describe, expect, it } from 'vitest';

import {
  ACTIVE_LOCALES,
  catalogIssues,
  formatMessage,
  isActiveLocale,
  isLocale,
  LOCALES,
  messagePlaceholders,
  missingKeys,
  REFERENCE_LOCALE,
  startupLocale,
} from './i18n';

describe('core/i18n : langues', () => {
  it('le français est la référence, proposée, et toute langue proposée est connue', () => {
    expect(REFERENCE_LOCALE).toBe('fr');
    expect(ACTIVE_LOCALES).toContain(REFERENCE_LOCALE);
    expect(ACTIVE_LOCALES.every((locale) => LOCALES.includes(locale))).toBe(true);
  });

  it("l'anglais est connu et proposé (partie B, #1010)", () => {
    expect(isLocale('en')).toBe(true);
    expect(isActiveLocale('en')).toBe(true);
    expect(ACTIVE_LOCALES).toEqual(['fr', 'en']);
  });

  it('refuse ce qui n’est pas une langue connue', () => {
    for (const value of ['', 'de', 'FR', 'fr-FR', null, undefined, 3]) {
      expect(isLocale(value), String(value)).toBe(false);
    }
  });
});

describe('core/i18n : langue au démarrage', () => {
  it('garde le choix mémorisé s’il est proposé, avant le navigateur', () => {
    expect(startupLocale('fr', ['en-US'])).toBe('fr');
    expect(startupLocale('en', ['fr-FR'])).toBe('en');
  });

  it('ignore un choix mémorisé inconnu', () => {
    expect(startupLocale('de', [])).toBe('fr');
    expect(startupLocale('EN', ['fr'])).toBe('fr');
  });

  it('prend la première langue proposée du navigateur, région et casse ignorées', () => {
    expect(startupLocale(null, ['de-DE', 'FR-ca', 'en'])).toBe('fr');
    expect(startupLocale(null, ['fr_BE'])).toBe('fr');
    expect(startupLocale(null, ['ja', 'en-GB', 'fr'])).toBe('en');
  });

  it('se replie sur la référence sans préférence utilisable', () => {
    expect(startupLocale(null, [])).toBe('fr');
    expect(startupLocale(null, ['', '  ', 'de', 'ja'])).toBe('fr');
  });
});

describe('core/i18n : messages', () => {
  it('insère les valeurs, nombres compris, et laisse un texte sans valeur intact', () => {
    expect(formatMessage('Prise en main · {number}/{total}', { number: 1, total: 3 })).toBe(
      'Prise en main · 1/3',
    );
    expect(formatMessage('{a} et {a}', { a: 'x' })).toBe('x et x');
    expect(formatMessage('Fermer')).toBe('Fermer');
    expect(formatMessage('')).toBe('');
  });

  it('lève une RangeError si une valeur attendue manque', () => {
    expect(() => formatMessage('Verdict : {level}')).toThrow(RangeError);
    expect(() => formatMessage('Verdict : {level}', { niveau: 'x' })).toThrow(/level/);
  });

  it('liste les valeurs attendues sans doublon, dans l’ordre', () => {
    expect(messagePlaceholders('{b} {a} {b}')).toEqual(['b', 'a']);
    expect(messagePlaceholders('Aucune valeur { } {}')).toEqual([]);
  });
});

describe('core/i18n : contrôle d’un catalogue', () => {
  const reference = { 'a.title': 'Titre', 'a.count': '{n} sur {total}' };

  it('un catalogue complet n’a aucun défaut', () => {
    expect(catalogIssues(reference, { 'a.title': 'Title', 'a.count': '{n} of {total}' })).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
  });

  it('signale une clé manquante ou vide', () => {
    expect(missingKeys(reference, { 'a.title': 'Title' })).toEqual(['a.count']);
    expect(missingKeys(reference, { 'a.title': '  ', 'a.count': '{n}{total}' })).toEqual([
      'a.title',
    ]);
    expect(missingKeys(reference, {})).toEqual(['a.title', 'a.count']);
  });

  it('signale une clé inconnue et des valeurs insérées qui diffèrent', () => {
    const issues = catalogIssues(reference, {
      'a.title': 'Title',
      'a.count': '{n} of all',
      'a.extra': 'Extra',
    });
    expect(issues.unknown).toEqual(['a.extra']);
    expect(issues.placeholders).toEqual(['a.count']);
  });
});
