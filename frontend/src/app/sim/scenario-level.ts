/**
 * Niveau et durée estimée d'un scénario guidé pour la classe (#1147, ADR 0214) : l'enseignant
 * choisit dans la liste du guide sans ouvrir chaque scénario. Données pures, validées par
 * `validateScenario` (`sim/scenario-validation.ts`).
 */

/** Niveaux, du plus simple au plus exigeant (ordre du filtre). */
export const SCENARIO_LEVELS = ['decouverte', 'intermediaire'] as const;

/** Niveau d'un scénario. */
export type ScenarioLevel = (typeof SCENARIO_LEVELS)[number];

/** Filtre de la liste : un niveau, ou tous. */
export type ScenarioLevelFilter = ScenarioLevel | 'tous';

/** Durée estimée la plus courte d'une séance, en minutes. */
export const MIN_SCENARIO_MINUTES = 5;

/** Durée estimée la plus longue d'une séance (une heure de cours), en minutes. */
export const MAX_SCENARIO_MINUTES = 60;

/** Vrai si `value` est un niveau connu (donnée externe ou mal typée comprise). */
export function isScenarioLevel(value: unknown): value is ScenarioLevel {
  return SCENARIO_LEVELS.some((level) => level === value);
}

/**
 * Raison pour laquelle le niveau ou la durée sont invalides, `null` s'ils sont valides : niveau de
 * `SCENARIO_LEVELS`, durée entière dans [`MIN_SCENARIO_MINUTES`, `MAX_SCENARIO_MINUTES`].
 */
export function invalidLevelOrDuration(level: unknown, minutes: number): string | null {
  if (!isScenarioLevel(level)) {
    return `niveau inconnu (reçu : ${String(level)})`;
  }
  if (
    !Number.isInteger(minutes) ||
    minutes < MIN_SCENARIO_MINUTES ||
    minutes > MAX_SCENARIO_MINUTES
  ) {
    return `durée entière dans [${MIN_SCENARIO_MINUTES}, ${MAX_SCENARIO_MINUTES}] min attendue (reçu : ${minutes})`;
  }
  return null;
}

/** Éléments de `items` au niveau `filter` (tous pour `'tous'`), dans leur ordre. */
export function atLevel<T extends { readonly level: ScenarioLevel }>(
  items: readonly T[],
  filter: ScenarioLevelFilter,
): readonly T[] {
  return filter === 'tous' ? items : items.filter((item) => item.level === filter);
}

/** Ce dont dépend l'ordre conseillé d'un scénario : son niveau et sa durée estimée. */
interface LeveledItem {
  readonly level: ScenarioLevel;
  readonly durationMinutes: number;
}

/**
 * Parcours conseillé (#1179) : `items` par niveau croissant (ordre de `SCENARIO_LEVELS`), puis
 * par durée estimée croissante ; à égalité, l'ordre de `items` est gardé (tri stable). Un nouveau
 * tableau est rendu, `items` n'est pas modifié.
 */
export function recommendedOrder<T extends LeveledItem>(items: readonly T[]): readonly T[] {
  return [...items].sort(
    (a, b) =>
      SCENARIO_LEVELS.indexOf(a.level) - SCENARIO_LEVELS.indexOf(b.level) ||
      a.durationMinutes - b.durationMinutes,
  );
}

/** Nombre d'éléments de `items` dont l'identifiant figure dans `done` (identifiants inconnus ignorés). */
export function completedCount<T extends { readonly id: string }>(
  items: readonly T[],
  done: readonly string[],
): number {
  return items.filter((item) => done.includes(item.id)).length;
}

/**
 * Prochain scénario conseillé (#1179) : le premier de `recommendedOrder(items)` qui n'est pas
 * dans `done` ; `null` s'ils sont tous réussis (ou si `items` est vide).
 */
export function nextRecommended<T extends LeveledItem & { readonly id: string }>(
  items: readonly T[],
  done: readonly string[],
): T | null {
  return recommendedOrder(items).find((item) => !done.includes(item.id)) ?? null;
}
