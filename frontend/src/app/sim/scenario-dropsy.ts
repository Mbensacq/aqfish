import { catchesDropsy, DROPSY_ADVANCED_AT, DROPSY_VISIBLE_AT, showsDropsy } from './dropsy';
import type { DropsySubject } from './dropsy';
import type { EnvironmentId } from './environment';

/**
 * Hydropisie vue par les scénarios guidés (#1243, ADR 0214) : compte des animaux au ventre gonflé
 * (condition `dropsy-visible-at-most`) et malades posés au départ
 * (`ScenarioStartTank.dropsyVisible`). Le modèle de la maladie reste celui de `sim/dropsy.ts`
 * (ADR 0132), sans changement. À part de `sim/classroom-scenario.ts`, qui approche de la limite
 * de taille des fichiers.
 */

/**
 * Progression posée au départ, en secondes : le milieu du stade « ventre gonflé », entre
 * `DROPSY_VISIBLE_AT` et `DROPSY_ADVANCED_AT`. Au tout premier signe, le gonflement dessiné
 * serait nul (`dropsySwelling`) ; ici, il est à moitié, bien visible, et il reste du temps avant
 * le stade avancé, où la maladie ne recule plus.
 */
export const DROPSY_START_PROGRESS = (DROPSY_VISIBLE_AT + DROPSY_ADVANCED_AT) / 2;

/** Animaux au ventre gonflé (stades gonflé et écailles hérissées, `showsDropsy`). */
export function countDropsyVisible(animals: readonly Pick<DropsySubject, 'dropsy'>[]): number {
  let count = 0;
  for (const animal of animals) {
    if (showsDropsy(animal.dropsy)) {
      count++;
    }
  }
  return count;
}

/**
 * Les `count` premiers animaux de `animals` qui peuvent attraper l'hydropisie dans
 * `environment` (`catchesDropsy`) l'ont au départ, à `DROPSY_START_PROGRESS` (ventre gonflé),
 * **en place**. Aucun tirage ; `count` nul, négatif ou non fini : personne. Ensuite, la maladie
 * suit l'eau comme pour tout malade : elle progresse dans une eau dégradée et recule dans une
 * eau propre tant qu'elle n'a pas atteint le stade avancé.
 */
export function swellAtStartInPlace(
  animals: readonly DropsySubject[],
  environment: EnvironmentId,
  count: number,
): void {
  let left = Number.isFinite(count) ? count : 0;
  for (const animal of animals) {
    if (left > 0 && catchesDropsy(animal.species, environment)) {
      animal.dropsy = DROPSY_START_PROGRESS;
      left--;
    }
  }
}
