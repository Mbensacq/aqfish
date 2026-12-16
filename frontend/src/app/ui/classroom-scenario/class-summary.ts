import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { classroomScenarioById } from '../../sim/classroom-scenarios';

/** Détail d'une réussite (#1212) : date de fin (calendrier, `AAAA-MM-JJ`) et indices affichés. */
export interface CompletionDetail {
  readonly date: string;
  readonly hints: number;
}

/** Détails des réussites, par identifiant de scénario proposé. */
export type CompletionDetails = Readonly<Record<string, CompletionDetail>>;

/** Statut d'un scénario dans le bilan de la classe. */
export type ClassSummaryStatus = 'non-commence' | 'en-cours' | 'termine';

/** Ligne du bilan de la classe : un scénario proposé. */
export interface ClassSummaryRow {
  readonly id: string;
  readonly status: ClassSummaryStatus;
  /** Date de fin (`AAAA-MM-JJ`) ; `null` si non terminé ou réussi avant que la date soit notée. */
  readonly date: string | null;
  /** Indices affichés ; `null` si non commencé ou réussi avant que le nombre soit noté. */
  readonly hints: number | null;
}

/** Scénario proposé en cours dans la session, avec les indices affichés jusqu'ici. */
export interface RunningScenario {
  readonly id: string;
  readonly hints: number;
}

/** Ce que lit le bilan de la classe : les achèvements mémorisés et le scénario en cours. */
export interface ClassSummaryInput {
  /** Scénarios proposés, dans l'ordre d'affichage voulu. */
  readonly scenarios: readonly ClassroomScenario[];
  /** Identifiants des scénarios réussis (`ScenarioCompletions.done`). */
  readonly done: readonly string[];
  /** Détails des réussites (`ScenarioCompletions.details`). */
  readonly details: CompletionDetails;
  /** Scénario proposé en cours, `null` : aucun. */
  readonly running: RunningScenario | null;
}

/** Plus grand nombre d'indices retenu : un scénario a bien moins de consignes. */
const MAX_HINTS = 1000;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `text` est-il une date de calendrier valide au format `AAAA-MM-JJ` ? */
export function isIsoDate(text: unknown): text is string {
  if (typeof text !== 'string') {
    return false;
  }
  const match = ISO_DATE.exec(text);
  if (!match) {
    return false;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** Date de calendrier locale de `date`, au format `AAAA-MM-JJ`. */
export function localIsoDate(date: Date): string {
  const pad = (value: number, width: number) => String(value).padStart(width, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** Nombre d'indices valide : entier de 0 à `MAX_HINTS`. */
function isHintCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_HINTS;
}

/** Détail lu de `value`, `null` s'il n'a pas la forme attendue. */
function readDetail(value: unknown): CompletionDetail | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  const { date, hints } = value as Record<string, unknown>;
  return isIsoDate(date) && isHintCount(hints) ? { date, hints } : null;
}

/**
 * Détails lus dans `text` : objet JSON `{ identifiant: { date, hints } }`, réduit aux scénarios
 * connus et aux détails bien formés. Valeur absente, illisible ou d'une autre forme : aucun.
 */
export function parseCompletionDetails(text: string | null): CompletionDetails {
  if (text === null) {
    return {};
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return {};
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }
  const details: Record<string, CompletionDetail> = {};
  for (const [id, entry] of Object.entries(value)) {
    const detail = readDetail(entry);
    if (detail && classroomScenarioById(id) !== undefined) {
      details[id] = detail;
    }
  }
  return details;
}

/**
 * Bilan de la classe (#1212) : une ligne par scénario de `scenarios`, dans leur ordre, quel que
 * soit l'ordre des réussites. Réussi : « terminé », avec sa date et ses indices s'ils ont été
 * notés ; sinon le scénario en cours est « en cours » (indices affichés jusqu'ici) ; les autres
 * sont « non commencés ». Les réussites d'un scénario absent de `scenarios` sont ignorées.
 */
export function classSummary(input: ClassSummaryInput): readonly ClassSummaryRow[] {
  const done = new Set(input.done);
  return input.scenarios.map((scenario): ClassSummaryRow => {
    const id = scenario.id;
    if (done.has(id)) {
      const detail = Object.hasOwn(input.details, id) ? input.details[id] : undefined;
      return { id, status: 'termine', date: detail?.date ?? null, hints: detail?.hints ?? null };
    }
    if (input.running?.id === id) {
      return { id, status: 'en-cours', date: null, hints: input.running.hints };
    }
    return { id, status: 'non-commence', date: null, hints: null };
  });
}
