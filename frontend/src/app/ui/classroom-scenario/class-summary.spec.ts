import { describe, expect, it } from 'vitest';

import { CLASSROOM_SCENARIOS } from '../../sim/classroom-scenarios';
import { recommendedOrder } from '../../sim/scenario-level';
import {
  classSummary,
  isIsoDate,
  localIsoDate,
  parseCompletionDetails,
  type ClassSummaryInput,
} from './class-summary';

const ORDER = recommendedOrder(CLASSROOM_SCENARIOS);
const [FIRST, SECOND, THIRD] = ORDER.map((scenario) => scenario.id);

function input(overrides: Partial<ClassSummaryInput> = {}): ClassSummaryInput {
  return { scenarios: ORDER, done: [], details: {}, running: null, ...overrides };
}

describe('classSummary (#1212)', () => {
  it('zéro achèvement : une ligne par scénario proposé, tous non commencés, dans l’ordre donné', () => {
    const rows = classSummary(input());
    expect(rows.map((row) => row.id)).toEqual(ORDER.map((scenario) => scenario.id));
    for (const row of rows) {
      expect(row).toEqual({ id: row.id, status: 'non-commence', date: null, hints: null });
    }
  });

  it('ordre stable : celui des scénarios, quel que soit l’ordre des réussites', () => {
    const a = classSummary(input({ done: [THIRD, FIRST] }));
    const b = classSummary(input({ done: [FIRST, THIRD] }));
    expect(a).toEqual(b);
    expect(a.map((row) => row.id)).toEqual(ORDER.map((scenario) => scenario.id));
  });

  it('réussi : terminé, avec date et indices notés ; sans détail (avant #1212) : null', () => {
    const rows = classSummary(
      input({
        done: [FIRST, SECOND],
        details: { [FIRST]: { date: '2026-12-16', hints: 2 } },
      }),
    );
    expect(rows[0]).toEqual({ id: FIRST, status: 'termine', date: '2026-12-16', hints: 2 });
    expect(rows[1]).toEqual({ id: SECOND, status: 'termine', date: null, hints: null });
    expect(rows[2].status).toBe('non-commence');
  });

  it('scénario en cours : en cours avec ses indices ; déjà réussi, il reste terminé', () => {
    expect(classSummary(input({ running: { id: SECOND, hints: 1 } }))[1]).toEqual({
      id: SECOND,
      status: 'en-cours',
      date: null,
      hints: 1,
    });
    const replay = classSummary(
      input({
        done: [SECOND],
        details: { [SECOND]: { date: '2026-11-02', hints: 0 } },
        running: { id: SECOND, hints: 3 },
      }),
    );
    expect(replay[1]).toEqual({ id: SECOND, status: 'termine', date: '2026-11-02', hints: 0 });
  });

  it('achèvements et détails d’un scénario inconnu ignorés', () => {
    const rows = classSummary(
      input({
        done: ['maree-noire', FIRST],
        details: { 'maree-noire': { date: '2026-12-01', hints: 4 } },
        running: { id: 'importe-par-fichier', hints: 2 },
      }),
    );
    expect(rows).toHaveLength(ORDER.length);
    expect(rows.map((row) => row.id)).not.toContain('maree-noire');
    expect(rows.filter((row) => row.status === 'termine').map((row) => row.id)).toEqual([FIRST]);
    expect(rows.some((row) => row.status === 'en-cours')).toBe(false);
  });

  it('aucun scénario proposé : bilan vide', () => {
    expect(classSummary(input({ scenarios: [], done: [FIRST] }))).toEqual([]);
  });

  it('un détail hérité du prototype (« toString ») n’est pas pris pour une réussite notée', () => {
    const rows = classSummary(
      input({
        scenarios: ORDER.slice(0, 1),
        done: [FIRST],
        details: Object.create({ [FIRST]: { date: '2026-01-01', hints: 1 } }),
      }),
    );
    expect(rows[0]).toEqual({ id: FIRST, status: 'termine', date: null, hints: null });
  });
});

describe('parseCompletionDetails (#1212)', () => {
  it('garde les détails bien formés des scénarios connus', () => {
    expect(
      parseCompletionDetails(
        JSON.stringify({
          [FIRST]: { date: '2026-12-16', hints: 0 },
          [SECOND]: { date: '2024-02-29', hints: 7 },
        }),
      ),
    ).toEqual({
      [FIRST]: { date: '2026-12-16', hints: 0 },
      [SECOND]: { date: '2024-02-29', hints: 7 },
    });
  });

  it('valeur absente, illisible ou d’une autre forme : aucun détail', () => {
    for (const text of [null, '', '{pas du json', '[]', '"x"', 'null', '3']) {
      expect(parseCompletionDetails(text)).toEqual({});
    }
  });

  it('écarte les scénarios inconnus, dates et nombres d’indices invalides', () => {
    const text = JSON.stringify({
      'maree-noire': { date: '2026-12-16', hints: 0 },
      [FIRST]: { date: '2026-02-30', hints: 1 },
      [SECOND]: { date: '2026-12-16', hints: -1 },
      [THIRD]: { date: '2026-12-16', hints: 1.5 },
    });
    expect(parseCompletionDetails(text)).toEqual({});
    expect(parseCompletionDetails(JSON.stringify({ [FIRST]: null }))).toEqual({});
    expect(
      parseCompletionDetails(JSON.stringify({ [FIRST]: { date: 20261216, hints: 0 } })),
    ).toEqual({});
    expect(
      parseCompletionDetails(JSON.stringify({ [FIRST]: { date: '2026-12-16', hints: 1001 } })),
    ).toEqual({});
  });
});

describe('dates du bilan (#1212)', () => {
  it('isIsoDate : seulement une vraie date AAAA-MM-JJ', () => {
    expect(isIsoDate('2026-12-16')).toBe(true);
    expect(isIsoDate('2024-02-29')).toBe(true);
    for (const value of [
      '2023-02-29',
      '2026-13-01',
      '2026-00-10',
      '16/12/2026',
      '2026-1-1',
      '',
      null,
      3,
    ]) {
      expect(isIsoDate(value)).toBe(false);
    }
  });

  it('localIsoDate : date du calendrier local, mois et jour sur deux chiffres', () => {
    expect(localIsoDate(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05');
    expect(localIsoDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});
