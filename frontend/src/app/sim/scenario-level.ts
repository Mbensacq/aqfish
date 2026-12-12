/**
 * Niveau et durée estimée d'un scénario guidé pour la classe (#1147, ADR 0214) : l'enseignant
 * choisit dans la liste du guide sans ouvrir chaque scénario. Données pures, validées par
 * `validateScenario` (`sim/classroom-scenario.ts`).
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
