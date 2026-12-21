// @vitest-environment node
import { composeDescribed, frenchOf } from './described-text';
import {
  describedValue,
  MAX_LISTED_PROBLEMS,
  problemIn,
  problemList,
  SAVE_PROBLEM_TEXTS,
  saveProblem,
  uint32Problem,
  type SaveProblem,
  type SaveProblemKey,
  type SaveProblemValue,
} from './save-problem-text';
import { problemsRefusal } from './save-refusal-text';

const french = frenchOf<SaveProblemKey>(SAVE_PROBLEM_TEXTS);

/** Composition française d'une valeur décrite. */
function frenchValue(value: SaveProblemValue): string {
  return typeof value === 'object' ? composeDescribed(value, french) : String(value);
}

describe('problèmes d’une sauvegarde décrits (#1081)', () => {
  it('une valeur décrite se compose en français, cas limites compris', () => {
    const cases: readonly (readonly [unknown, string])[] = [
      ['abc', '« abc »'],
      ['', '«  »'],
      ['x'.repeat(20), `« ${'x'.repeat(20)} »`],
      ['y'.repeat(21), `« ${'y'.repeat(20)}… »`],
      [0, '0'],
      [-1.5, '-1.5'],
      [-0, '0'],
      [false, 'false'],
      [Number.NaN, 'NaN'],
      [true, 'true'],
      [undefined, 'absente'],
      [null, 'object'],
      [{}, 'object'],
      [[], 'object'],
    ];
    for (const [value, expected] of cases) {
      expect(frenchValue(describedValue(value))).toBe(expected);
    }
  });

  it('un seul problème : décrit tel quel, ou texte enveloppé', () => {
    const described = uint32Problem('seed');
    expect(problemList([described])).toBe(described);
    const plain = problemList(['poisson 0 : yaw hors de [-π, π]']);
    expect(plain.key).toBe('problems.one');
    expect(composeDescribed(plain, french)).toBe('poisson 0 : yaw hors de [-π, π]');
  });

  it('liste jointe dans l’ordre, « … » au-delà de cinq', () => {
    const problems: SaveProblem[] = Array.from({ length: MAX_LISTED_PROBLEMS + 2 }, (_, i) =>
      i % 2 === 0 ? uint32Problem(`f${i}`) : `texte ${i}`,
    );
    const expected = [
      'f0 doit être un entier 32 bits non signé',
      'texte 1',
      'f2 doit être un entier 32 bits non signé',
      'texte 3',
      'f4 doit être un entier 32 bits non signé',
    ];
    expect(composeDescribed(problemList(problems), french)).toBe([...expected, '…'].join(' ; '));
    expect(composeDescribed(problemList(problems.slice(0, 5)), french)).toBe(expected.join(' ; '));
    expect(composeDescribed(problemList(problems.slice(0, 2)), french)).toBe(
      expected.slice(0, 2).join(' ; '),
    );
  });

  it('aucun problème : erreur de programmation', () => {
    expect(() => problemList([])).toThrow(RangeError);
  });

  it('préfixe d’un élément : problème inséré, décrit ou non', () => {
    const inner = problemIn('in.exuvia', saveProblem('exuvia.yaw'), { index: 2 });
    const tank = problemIn('in.tank', inner, { id: 7 });
    expect(composeDescribed(tank, french)).toBe('bac 7 : exuvie 2 : cap invalide');
    expect(composeDescribed(problemIn('in.decor', 'texte libre'), french)).toBe(
      'décor : texte libre',
    );
  });

  it('refus : erreur française composée et description', () => {
    const refusal = problemsRefusal([uint32Problem('nextTankId'), 'autre']);
    expect(refusal.ok).toBe(false);
    expect(refusal.error).toBe('nextTankId doit être un entier 32 bits non signé ; autre');
    expect(refusal.texts.key).toBe('problems.join');
  });

  it('chaque modèle n’insère que des valeurs nommées', () => {
    for (const text of Object.values(SAVE_PROBLEM_TEXTS)) {
      expect(text.replace(/\{\w+\}/g, '')).not.toMatch(/[{}]/);
    }
  });
});
