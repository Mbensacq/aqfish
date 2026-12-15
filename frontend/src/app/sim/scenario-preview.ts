import type { ClassroomScenario } from './classroom-scenario';
import type { EnvironmentId } from './environment';
import { seasonOfDay, type PondSeason } from './pond-season';
import { isSpeciesId } from './population';
import type { ScenarioLevel } from './scenario-level';
import type { SpeciesId } from './species';
import { normalizedCount } from './species-counts';

/**
 * Aperçu d'un scénario guidé avant lancement (#1213, ADR 0214) : ce que l'élève trouvera dans le
 * bac de départ et ce qu'on lui demandera, lu dans les seules données du scénario (proposé ou
 * importé, même calcul). Le lancement remplace le bac affiché : l'aperçu évite les surprises.
 * Fonction pure, sans hasard ni monde construit.
 */

/** Effectif de départ d'une espèce, tel que le bac de départ le réglera. */
export interface ScenarioPreviewAnimal {
  readonly species: SpeciesId;
  readonly count: number;
}

/** Jour de départ fixé (bassin, #1191) et sa saison. */
export interface ScenarioPreviewDay {
  /** Jour de l'année, entier dans [0, `DAYS_PER_YEAR` − 1]. */
  readonly dayOfYear: number;
  readonly season: PondSeason;
}

/** Résumé d'un scénario avant lancement. */
export interface ScenarioPreview {
  readonly environment: EnvironmentId;
  /** Animaux de départ, dans l'ordre de la population ; vide : bac sans animaux. */
  readonly animals: readonly ScenarioPreviewAnimal[];
  /** Nombre total d'animaux de départ. */
  readonly animalCount: number;
  /** Nombre de consignes. */
  readonly stepCount: number;
  /** Jour de départ fixé ; `null` : celui du bac par défaut. */
  readonly startDay: ScenarioPreviewDay | null;
  readonly level: ScenarioLevel;
  readonly durationMinutes: number;
}

/**
 * Animaux de départ de `population`, comme `applySpeciesCountsInPlace` les réglera : effectif
 * arrondi (`normalizedCount`), espèce inconnue ou effectif non fini ignorés, une espèce donnée
 * deux fois gardant sa première place et son dernier effectif, effectifs nuls retirés.
 */
function startAnimals(
  population: ClassroomScenario['start']['population'],
): readonly ScenarioPreviewAnimal[] {
  const counts = new Map<SpeciesId, number>();
  for (const { species, count } of population ?? []) {
    const normalized = normalizedCount(count);
    if (isSpeciesId(species) && normalized !== null) {
      counts.set(species, normalized);
    }
  }
  return [...counts]
    .filter(([, count]) => count > 0)
    .map(([species, count]) => ({ species, count }));
}

/** Aperçu de `scenario` avant lancement. */
export function scenarioPreview(scenario: ClassroomScenario): ScenarioPreview {
  const animals = startAnimals(scenario.start.population);
  const day = scenario.start.dayOfYear;
  return {
    environment: scenario.start.environment,
    animals,
    animalCount: animals.reduce((total, animal) => total + animal.count, 0),
    stepCount: scenario.steps.length,
    startDay: day === undefined ? null : { dayOfYear: day, season: seasonOfDay(day) },
    level: scenario.level,
    durationMinutes: scenario.durationMinutes,
  };
}
