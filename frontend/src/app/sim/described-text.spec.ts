// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { composeDescribed, describedText, frenchOf, withNumbers } from './described-text';

const TEXTS = {
  size: '{length} cm',
  pair: '{first} et {second}',
  name: '{name}',
} as const;

type Key = keyof typeof TEXTS;

const ENGLISH: Readonly<Record<Key, string>> = {
  size: '{length} cm',
  pair: '{first} and {second}',
  name: '{name}',
};

const french = withNumbers(frenchOf(TEXTS), (value) => String(value).replace('.', ','));
const english = withNumbers(frenchOf(ENGLISH), (value) => String(value));

describe('textes décrits : nombres écrits par la langue (#1108)', () => {
  it('nombre à virgule : virgule en français, point en anglais', () => {
    const text = describedText<Key>('size', { length: 1.5 });
    expect(composeDescribed(text, french)).toBe('1,5 cm');
    expect(composeDescribed(text, english)).toBe('1.5 cm');
  });

  it('nombres entiers, zéro et négatifs', () => {
    expect(composeDescribed(describedText<Key>('size', { length: 0 }), french)).toBe('0 cm');
    expect(composeDescribed(describedText<Key>('size', { length: 12 }), french)).toBe('12 cm');
    expect(composeDescribed(describedText<Key>('size', { length: -0.25 }), french)).toBe(
      '-0,25 cm',
    );
  });

  it('les textes déjà composés passent tels quels', () => {
    const text = describedText<Key>('name', { name: 'Danio 2.0' });
    expect(composeDescribed(text, french)).toBe('Danio 2.0');
  });

  it('textes imbriqués : chaque niveau écrit ses nombres', () => {
    const text = describedText<Key>('pair', {
      first: describedText<Key>('size', { length: 2.5 }),
      second: 3.75,
    });
    expect(composeDescribed(text, french)).toBe('2,5 cm et 3,75');
    expect(composeDescribed(text, english)).toBe('2.5 cm and 3.75');
  });

  it('sans valeur : le modèle seul', () => {
    const plain = withNumbers<Key>((key) => key, String);
    expect(composeDescribed(describedText<Key>('size'), plain)).toBe('size');
  });
});
