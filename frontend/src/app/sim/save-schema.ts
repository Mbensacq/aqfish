import { MAX_SEED } from '../core/random/prng';
import { saveProblem, type SaveProblem } from './save-problem-text';
import type { Box3 } from './tank';

/**
 * Validateurs des sauvegardes (`sim/save.ts`, `sim/room-save.ts`) : prédicats sur des
 * données JSON non vérifiées. Ne lèvent jamais.
 */

/** Tolérance sur les bornes de position, en mètres (arrondis des calculs de nage). */
const POSITION_EPSILON = 1e-9;

/** Objet JSON (ni tableau ni `null`). */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Propriété propre seulement : les clés héritées (`constructor`, `__proto__`…) valent
 * `undefined`.
 */
export function own(record: Record<string, unknown>, key: string): unknown {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

export function isNumberIn(value: unknown, min: number, max: number, epsilon = 0): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min - epsilon &&
    value <= max + epsilon
  );
}

export function isIntegerIn(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

export function isUint32(value: unknown): value is number {
  return isIntegerIn(value, 0, MAX_SEED);
}

export function insideBox(box: Box3, x: number, y: number, z: number): boolean {
  return (
    isNumberIn(x, box.minX, box.maxX, POSITION_EPSILON) &&
    isNumberIn(y, box.minY, box.maxY, POSITION_EPSILON) &&
    isNumberIn(z, box.minZ, box.maxZ, POSITION_EPSILON)
  );
}

/**
 * Description courte d'une valeur reçue, pour les messages encore écrits en français (jamais le
 * texte entier) ; décrite pour l'interface : `describedValue` de `sim/save-problem-text.ts`.
 */
export function describe(value: unknown): string {
  if (typeof value === 'string') {
    return `« ${value.slice(0, 20)}${value.length > 20 ? '…' : ''} »`;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return value === undefined ? 'absente' : typeof value;
}

/**
 * Schémas déclaratifs (lot 5 de #686) : un corps de sauvegarde est décrit par une liste de
 * règles, contrôlées dans l'ordre. L'ordre des règles fixe l'ordre des messages, donc le
 * premier message d'un refus.
 */

/** Validateur : vrai si la valeur reçue convient. */
export type Validator = (value: unknown) => boolean;

/**
 * Règle sur un sujet (objet relu) : le contrôle et le message en cas d'échec, décrit ou en
 * français (`P` : `string` pour un module dont les messages ne sont pas encore décrits).
 */
export interface Rule<T, P extends SaveProblem = SaveProblem> {
  readonly valid: (subject: T) => boolean;
  readonly message: P | ((subject: T) => P);
}

/** Règle sur un champ propre d'un objet JSON (`own`). */
export type FieldRule<P extends SaveProblem = SaveProblem> = Rule<Record<string, unknown>, P>;

/** Nombre fini. */
export const finiteNumber: Validator = (value) =>
  typeof value === 'number' && Number.isFinite(value);

/** Nombre fini dans [min − ε, max + ε]. */
export function numberIn(min: number, max: number, epsilon = 0): Validator {
  return (value) => isNumberIn(value, min, max, epsilon);
}

/** Entier dans [min, max]. */
export function integerIn(min: number, max: number): Validator {
  return (value) => isIntegerIn(value, min, max);
}

/** Entier 32 bits non signé. */
export const uint32: Validator = (value) => isUint32(value);

/** Valeur absente (`undefined`) ou valide. */
export function optional(valid: Validator): Validator {
  return (value) => value === undefined || valid(value);
}

/**
 * Règle sur le champ `key` : `message` est fixe, ou calculé à partir de la valeur reçue.
 */
export function field<P extends SaveProblem>(
  key: string,
  valid: Validator,
  message: P | ((value: unknown) => P),
): FieldRule<P> {
  return {
    valid: (record) => valid(own(record, key)),
    message: typeof message === 'function' ? (record) => message(own(record, key)) : message,
  };
}

function messageOf<T, P extends SaveProblem>(rule: Rule<T, P>, subject: T): P {
  return typeof rule.message === 'function' ? rule.message(subject) : rule.message;
}

/** Messages de toutes les règles en échec, dans l'ordre des règles. */
export function problemsOf<T, P extends SaveProblem>(
  subject: T,
  rules: readonly Rule<T, P>[],
): P[] {
  return rules.filter((rule) => !rule.valid(subject)).map((rule) => messageOf(rule, subject));
}

/**
 * Message de la première règle en échec, ou `null` : les règles suivantes ne sont pas
 * évaluées (elles peuvent supposer les précédentes satisfaites).
 */
export function firstProblemOf<T, P extends SaveProblem>(
  subject: T,
  rules: readonly Rule<T, P>[],
): P | null {
  const failed = rules.find((rule) => !rule.valid(subject));
  return failed === undefined ? null : messageOf(failed, subject);
}

/** Liste bornée d'une sauvegarde : nom du champ et effectif accepté. */
export interface ListRule {
  readonly key: string;
  readonly min?: number;
  readonly max: number;
  /** Message d'un effectif hors de [min, max]. */
  readonly countMessage: (count: number) => SaveProblem;
}

/**
 * Éléments d'une liste bornée, ou `null` (problème ajouté) si `value` n'est pas une liste ou
 * si son effectif est hors bornes.
 */
export function readList(
  value: unknown,
  rule: ListRule,
  problems: SaveProblem[],
): readonly unknown[] | null {
  if (!Array.isArray(value)) {
    problems.push(saveProblem('field.notList', { field: rule.key }));
    return null;
  }
  if (value.length < (rule.min ?? 0) || value.length > rule.max) {
    problems.push(rule.countMessage(value.length));
    return null;
  }
  return value;
}
