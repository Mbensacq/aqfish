import type { EnvironmentId } from './environment';
import { catchesFinRot, FIN_ROT_VISIBLE_AT, showsFinRot, type FinRotSubject } from './fin-rot';

/**
 * Pourriture des nageoires vue par les scénarios guidés (#1225, ADR 0214) : compte des animaux
 * aux nageoires effilochées (condition `fin-rot-visible-at-most`) et malades posés au départ
 * (`ScenarioStartTank.finRotVisible`). Le modèle de la maladie reste celui de `sim/fin-rot.ts`,
 * sans changement. À part de `sim/classroom-scenario.ts`, qui approche de la limite de taille
 * des fichiers.
 */

/** Animaux aux nageoires effilochées (stades effiloché et avancé, `showsFinRot`). */
export function countFinRotVisible(animals: readonly Pick<FinRotSubject, 'finRot'>[]): number {
  let count = 0;
  for (const animal of animals) {
    if (showsFinRot(animal.finRot)) {
      count++;
    }
  }
  return count;
}

/**
 * Les `count` premiers animaux de `animals` qui peuvent attraper la pourriture des nageoires
 * dans `environment` (`catchesFinRot`) l'ont au départ, au premier signe visible
 * (`FIN_ROT_VISIBLE_AT`, nageoires effilochées), **en place**. Aucun tirage ; `count` nul,
 * négatif ou non fini : personne. Ensuite, la maladie suit l'eau comme pour tout malade : elle
 * progresse tant que l'eau reste chargée et guérit, au même rythme, quand on corrige la cause.
 */
export function rotFinsAtStartInPlace(
  animals: readonly FinRotSubject[],
  environment: EnvironmentId,
  count: number,
): void {
  let left = Number.isFinite(count) ? count : 0;
  for (const animal of animals) {
    if (left > 0 && catchesFinRot(animal.species, environment)) {
      animal.finRot = FIN_ROT_VISIBLE_AT;
      left--;
    }
  }
}
