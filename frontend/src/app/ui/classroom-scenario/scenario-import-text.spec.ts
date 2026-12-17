import { describe, expect, it } from 'vitest';

import { formatMessage } from '../../core/i18n/i18n';
import type { ScenarioProblem } from '../../sim/scenario-validation';
import type { ScenarioImportDetail } from '../../sim/scenario-import';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import {
  IMPORT_ERROR_KEYS,
  importDetailText,
  importFailureText,
  scenarioProblemText,
  type ImportFailureCode,
} from './scenario-import-text';

/** Traduction de référence d'un catalogue, sans service. */
function translator(catalog: Readonly<Record<MessageKey, string>>): Translate {
  return (key, params) => formatMessage(catalog[key], params);
}

const fr = translator(FR);
const en = translator(EN);

/** Lettres accentuées et mots outils du français (`e2e/outils-francais.ts`). */
const FRENCH_LETTERS = /[éèêàùç]/iu;
const FRENCH_WORDS = /\b(le|la|les|des|une|pour|avec|reçu|attendu|inconnu|consigne)\b/iu;

/** Un défaut de chaque genre. */
const PROBLEMS: readonly ScenarioProblem[] = [
  { kind: 'level', received: 'expert' },
  { kind: 'duration', min: 5, max: 60, received: 500 },
  { kind: 'missing-goal' },
  { kind: 'no-step' },
  { kind: 'duplicate-step-ids' },
  { kind: 'invalid-start' },
  { kind: 'unreachable', step: 'add-fish', condition: 'plants-at-least' },
  { kind: 'already-met', step: 'feed' },
];

/** Une précision de chaque genre et de chaque variante. */
const DETAILS: readonly ScenarioImportDetail[] = [
  ...(['number', 'boolean', 'text', 'object', 'list'] as const).map(
    (expected) => ({ kind: 'expected', expected }) as const,
  ),
  { kind: 'integer', min: 1, max: 60 },
  { kind: 'max-chars', max: 120, received: 130 },
  { kind: 'max-items', max: 12, received: 13 },
  ...(
    [
      'species',
      'environment',
      'compound',
      'maintenance-task',
      'current-level',
      'nest-phase',
      'level',
    ] as const
  ).map((list) => ({ kind: 'unknown', list, received: 'shark' }) as const),
  { kind: 'foreign-species', species: 'koi', environment: 'tropical' },
  { kind: 'unknown-condition', received: 'oxygen-at-least' },
  ...PROBLEMS.map((problem) => ({ kind: 'scenario', problem }) as const),
];

function expectEnglish(text: string): void {
  expect(text, text).not.toMatch(FRENCH_LETTERS);
  expect(text, text).not.toMatch(FRENCH_WORDS);
}

describe('message d’un refus d’import de scénario (#1204)', () => {
  it('chaque précision a son texte, en français et en anglais, sans français en anglais', () => {
    for (const detail of DETAILS) {
      const english = importDetailText(en, detail);
      expect(english.length, JSON.stringify(detail)).toBeGreaterThan(0);
      expect(importDetailText(fr, detail).length).toBeGreaterThan(0);
      expect(english).not.toBe(importDetailText(fr, detail));
      expectEnglish(english);
    }
    expect(importDetailText(en, { kind: 'none' })).toBe('');
  });

  it('chaque code a son message, sans français en anglais', () => {
    for (const code of Object.keys(IMPORT_ERROR_KEYS) as ImportFailureCode[]) {
      const failure = { code, path: 'steps[0].title', detail: DETAILS[0] };
      expectEnglish(importFailureText(en, failure));
    }
  });

  it('valeurs insérées : bornes, valeur reçue, consigne et condition', () => {
    expect(importDetailText(fr, { kind: 'max-chars', max: 120, received: 130 })).toBe(
      '120 caractères au plus (reçu : 130)',
    );
    expect(importDetailText(en, { kind: 'max-items', max: 12, received: 13 })).toBe(
      '12 items at most (received: 13)',
    );
    expect(scenarioProblemText(en, PROBLEMS[6])).toBe(
      'the step “add-fish” can never be reached (plants-at-least)',
    );
    expect(scenarioProblemText(fr, PROBLEMS[1])).toBe(
      'durée entière dans [5, 60] min attendue (reçu : 500)',
    );
    expect(
      importFailureText(en, {
        code: 'unknown-value',
        path: 'start.population[0].species',
        detail: { kind: 'foreign-species', species: 'koi', environment: 'tropical' },
      }),
    ).toBe(
      'File rejected, “start.population[0].species”: koi does not live in the tropical environment.',
    );
  });
});
