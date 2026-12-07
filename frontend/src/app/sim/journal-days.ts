import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import type { JournalLine } from './journal';
import { JOURNAL_TEXTS } from './journal-text';
import {
  dayOfYear,
  SEASON_LABELS,
  seasonOfDay,
  START_DAY_OF_YEAR,
  type PondSeason,
} from './pond-season';

/**
 * Vue « Par jour » du journal du bac (#894) : les lignes d'un même jour de jeu regroupées sous un
 * en-tête (jour, saison, nombre d'événements), pour lire le journal comme un bilan. Vue seulement :
 * ni les entrées ni la sauvegarde ne changent. Fonctions pures, en temps linéaire en nombre de
 * lignes (un journal plein en compte `JOURNAL_CAPACITY`).
 */

/** Présentations du journal, dans l'ordre des boutons : liste datée (défaut) ou par jour. */
export const JOURNAL_VIEWS = ['liste', 'jours'] as const;

export type JournalView = (typeof JOURNAL_VIEWS)[number];

/** Libellé de chaque bouton de présentation. */
export const JOURNAL_VIEW_LABELS: Readonly<Record<JournalView, string>> = {
  liste: JOURNAL_TEXTS['view.liste'],
  jours: JOURNAL_TEXTS['view.jours'],
};

/** Un jour de jeu du journal et ses lignes. */
export interface JournalDay {
  /** Jour simulé (1 : le premier), comme `JournalLine.day`. */
  readonly day: number;
  /** Saison du calendrier au début de ce jour. */
  readonly season: PondSeason;
  /** En-tête affiché : « Jour 3 · printemps · 2 événements ». */
  readonly heading: string;
  /** Lignes du jour, dans l'ordre reçu (de la plus récente à la plus ancienne). */
  readonly lines: readonly JournalLine[];
}

/**
 * Saison du calendrier au début du jour simulé `day` (1 : le premier), le jour 1 tombant le jour
 * `startDay` de l'année (`START_DAY_OF_YEAR` par défaut, comme les saisons du bassin, #858).
 */
export function journalDaySeason(day: number, startDay = START_DAY_OF_YEAR): PondSeason {
  return seasonOfDay(dayOfYear((day - 1) * DEFAULT_DAY_LENGTH_SECONDS, startDay));
}

/**
 * En-tête d'un jour : « Jour 3 · printemps · 1 événement », « … · 2 événements ». Chemin français
 * direct (#1063) : `journalDays` l'appelle pour chaque jour d'un journal plein, et composer le
 * texte décrit (`describedJournalDayHeading`) à chaque appel rendait le regroupement 12 fois plus
 * lent. L'interface traduit à l'affichage ; un test vérifie que les deux chemins donnent le même
 * français.
 */
export function journalDayHeading(day: number, season: PondSeason, count: number): string {
  const events = count === 1 ? '1 événement' : `${count} événements`;
  return `Jour ${day} · ${SEASON_LABELS[season]} · ${events}`;
}

/**
 * Regroupe `lines` (déjà filtrées, de la plus récente à la plus ancienne) par jour simulé, dans
 * le même ordre : un groupe par suite de lignes du même jour. Un jour sans événement n'a pas de
 * groupe ; un journal vide n'en a aucun. Les lignes d'un jour sont contiguës dans un journal trié,
 * mais une liste qui ne l'est pas reste lue sans erreur (un jour revenu ouvre un nouveau groupe).
 */
export function journalDays(
  lines: readonly JournalLine[],
  startDay = START_DAY_OF_YEAR,
): JournalDay[] {
  const days: JournalDay[] = [];
  let current: JournalLine[] = [];
  for (const line of lines) {
    if (current.length > 0 && current[0]!.day !== line.day) {
      days.push(dayGroup(current, startDay));
      current = [];
    }
    current.push(line);
  }
  if (current.length > 0) {
    days.push(dayGroup(current, startDay));
  }
  return days;
}

function dayGroup(lines: readonly JournalLine[], startDay: number): JournalDay {
  const day = lines[0]!.day;
  const season = journalDaySeason(day, startDay);
  return { day, season, heading: journalDayHeading(day, season, lines.length), lines };
}
