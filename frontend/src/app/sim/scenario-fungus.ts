import type { EnvironmentId } from './environment';
import { catchesFungus, FUNGUS_VISIBLE_AT, showsFungus, type FungusSubject } from './fungus';

/**
 * Champignons vus par les scénarios guidés (#1227, ADR 0214) : compte des animaux au coton blanc
 * visible (condition `fungus-visible-at-most`) et malades posés au départ
 * (`ScenarioStartTank.fungusVisible`). Le modèle de la maladie reste celui de `sim/fungus.ts`,
 * sans changement. À part de `sim/classroom-scenario.ts`, qui approche de la limite de taille
 * des fichiers.
 */

/** Animaux au coton blanc visible (stades coton et avancé, `showsFungus`). */
export function countFungusVisible(animals: readonly Pick<FungusSubject, 'fungus'>[]): number {
  let count = 0;
  for (const animal of animals) {
    if (showsFungus(animal.fungus)) {
      count++;
    }
  }
  return count;
}

/**
 * Les `count` premiers animaux de `animals` qui peuvent attraper les champignons dans
 * `environment` (`catchesFungus`) les ont au départ, au premier signe visible
 * (`FUNGUS_VISIBLE_AT`, coton blanc), **en place**. Aucun tirage ; `count` nul, négatif ou non
 * fini : personne. Ensuite, la maladie suit son cours comme pour tout malade : elle progresse
 * sans médicament, ne bouge plus sous médicament dans une eau chargée, recule sous médicament
 * dans une eau propre.
 */
export function cottonAtStartInPlace(
  animals: readonly FungusSubject[],
  environment: EnvironmentId,
  count: number,
): void {
  let left = Number.isFinite(count) ? count : 0;
  for (const animal of animals) {
    if (left > 0 && catchesFungus(animal.species, environment)) {
      animal.fungus = FUNGUS_VISIBLE_AT;
      left--;
    }
  }
}
