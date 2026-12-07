import { describe, expect, it } from 'vitest';

import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import {
  addJournalEntry,
  careSessionEntry,
  createJournal,
  filterJournalLines,
  JOURNAL_CAPACITY,
  journalLines,
  type JournalLine,
} from './journal';
import {
  journalDayHeading,
  journalDays,
  journalDaySeason,
  JOURNAL_VIEW_LABELS,
  JOURNAL_VIEWS,
} from './journal-days';
import { describedJournalDayHeading, frenchJournalText, rawJournalText } from './journal-text';
import { SEASON_LABELS, type PondSeason } from './pond-season';

const line = (
  day: number,
  text: string,
  group: JournalLine['group'] = 'entretien',
): JournalLine => ({
  kind: group === 'sante' ? 'maladie' : group === 'reproduction' ? 'ponte' : 'seance',
  group,
  day,
  text,
  texts: rawJournalText(text),
});

describe('journal par jour (#894)', () => {
  it('présentations : liste puis par jour, libellés en français', () => {
    expect(JOURNAL_VIEWS).toEqual(['liste', 'jours']);
    expect(JOURNAL_VIEWS.map((view) => JOURNAL_VIEW_LABELS[view])).toEqual(['Liste', 'Par jour']);
  });

  it('journal vide : aucun jour', () => {
    expect(journalDays([])).toEqual([]);
  });

  it('regroupe les lignes contiguës d’un même jour, dans l’ordre reçu', () => {
    const lines = [
      line(3, 'c', 'reproduction'),
      line(3, 'b', 'sante'),
      line(2, 'a'),
      line(1, 'z'),
      line(1, 'y'),
    ];
    const days = journalDays(lines);
    expect(days.map((day) => day.day)).toEqual([3, 2, 1]);
    expect(days.map((day) => day.lines.map((l) => l.text))).toEqual([
      ['c', 'b'],
      ['a'],
      ['z', 'y'],
    ]);
    expect(days[0]!.heading).toBe('Jour 3 · printemps · 2 événements');
    expect(days[1]!.heading).toBe('Jour 2 · printemps · 1 événement');
  });

  it('un jour sans événement n’a pas de groupe', () => {
    const days = journalDays([line(9, 'tard'), line(2, 'tôt')]);
    expect(days.map((day) => day.day)).toEqual([9, 2]);
    expect(days.some((day) => day.lines.length === 0)).toBe(false);
  });

  it('plusieurs catégories : le filtre puis le regroupement ne gardent que la famille choisie', () => {
    const lines = [
      line(4, 'maladie', 'sante'),
      line(4, 'séance', 'entretien'),
      line(3, 'ponte', 'reproduction'),
      line(2, 'guérison', 'sante'),
    ];
    const health = journalDays(filterJournalLines(lines, 'sante'));
    expect(health.map((day) => [day.day, day.lines.length])).toEqual([
      [4, 1],
      [2, 1],
    ]);
    expect(journalDays(filterJournalLines(lines, 'alertes'))).toEqual([]);
    const all = journalDays(filterJournalLines(lines, 'tout'));
    expect(all.map((day) => day.lines.length)).toEqual([2, 1, 1]);
  });

  it('liste non triée : un jour revenu ouvre un nouveau groupe, sans erreur', () => {
    const days = journalDays([line(2, 'a'), line(1, 'b'), line(2, 'c')]);
    expect(days.map((day) => day.day)).toEqual([2, 1, 2]);
  });

  it('saison du calendrier au début de chaque jour, comme le bassin', () => {
    // Jour 1 : 138e jour de l'année (printemps) ; l'été commence au 151e, soit le jour 14.
    expect(journalDaySeason(1)).toBe('printemps');
    expect(journalDaySeason(13)).toBe('printemps');
    expect(journalDaySeason(14)).toBe('ete');
    expect(journalDaySeason(14 + 92)).toBe('automne');
    expect(journalDaySeason(14 + 92 + 91)).toBe('hiver');
    // Une année plus tard, la même saison revient.
    expect(journalDaySeason(1 + 365)).toBe('printemps');
    // Jour de départ choisi : le 1er janvier est en hiver.
    expect(journalDaySeason(1, 0)).toBe('hiver');
  });

  it('en-tête : singulier, pluriel et saison accentuée', () => {
    expect(journalDayHeading(1, 'hiver', 1)).toBe('Jour 1 · hiver · 1 événement');
    expect(journalDayHeading(40, 'ete', 12)).toBe('Jour 40 · été · 12 événements');
  });

  it('en-tête : le chemin français direct égale le texte décrit composé en français (#1063)', () => {
    for (const season of Object.keys(SEASON_LABELS) as PondSeason[]) {
      for (const [day, count] of [
        [1, 1],
        [3, 2],
        [365, 0],
        [9999, 120],
      ] as const) {
        expect(journalDayHeading(day, season, count)).toBe(
          frenchJournalText(describedJournalDayHeading(day, season, count)),
        );
      }
    }
  });

  it('journal plein : autant de lignes regroupées que de lignes, au plus un groupe par ligne', () => {
    const journal = createJournal();
    for (let i = 0; i < JOURNAL_CAPACITY + 50; i++) {
      // Trois événements par jour, sur des jours successifs.
      addJournalEntry(journal, careSessionEntry(Math.floor(i / 3) * DEFAULT_DAY_LENGTH_SECONDS));
    }
    const lines = journalLines(journal);
    expect(lines).toHaveLength(JOURNAL_CAPACITY);
    const days = journalDays(lines);
    expect(days.reduce((sum, day) => sum + day.lines.length, 0)).toBe(JOURNAL_CAPACITY);
    expect(days.length).toBeLessThanOrEqual(Math.ceil(JOURNAL_CAPACITY / 3) + 1);
    expect(days[0]!.day).toBeGreaterThan(days[days.length - 1]!.day);
  });

  // Test de bornes (#894) : le regroupement est linéaire. Mesurer le meilleur de plusieurs
  // passages, sur un journal plein et sur un journal dix fois plus long, sépare nettement un
  // coût linéaire (≈ ×10) d'un coût quadratique (×100) ; la borne 40 laisse la marge du bruit.
  it('bornes : un journal plein se regroupe vite et le coût reste linéaire', () => {
    const lines = (count: number): JournalLine[] =>
      Array.from({ length: count }, (_, i) => line(count - Math.floor(i / 2), `ligne ${i}`));
    const full = lines(JOURNAL_CAPACITY);
    const long = lines(JOURNAL_CAPACITY * 10);
    const best = (input: readonly JournalLine[]): number => {
      let fastest = Infinity;
      for (let run = 0; run < 20; run++) {
        const start = performance.now();
        for (let repeat = 0; repeat < 50; repeat++) {
          journalDays(input);
        }
        fastest = Math.min(fastest, performance.now() - start);
      }
      return fastest;
    };
    best(full); // échauffement (JIT)
    const fullTime = best(full);
    const longTime = best(long);
    // Cinquante regroupements d’un journal plein en moins de 50 ms, même sur une machine lente.
    expect(fullTime).toBeLessThan(50);
    expect(longTime / Math.max(fullTime, 0.01)).toBeLessThan(40);
  });
});
