import type { EnvironmentId } from './environment';
import { catchesVelvet, showsVelvet, VELVET_VISIBLE_AT, type VelvetSubject } from './velvet';

/**
 * Velours vu par les scénarios guidés (#1226, ADR 0214) : compte des animaux au voile doré
 * (condition `velvet-visible-at-most`) et malades posés au départ
 * (`ScenarioStartTank.velvetVisible`). Le modèle de la maladie reste celui de `sim/velvet.ts`,
 * sans changement. À part de `sim/classroom-scenario.ts`, qui approche de la limite de taille
 * des fichiers.
 */

/** Animaux au voile doré visible (stades voile et avancé, `showsVelvet`). */
export function countVelvetVisible(animals: readonly Pick<VelvetSubject, 'velvet'>[]): number {
  let count = 0;
  for (const animal of animals) {
    if (showsVelvet(animal.velvet)) {
      count++;
    }
  }
  return count;
}

/**
 * Les `count` premiers animaux de `animals` qui peuvent attraper le velours dans `environment`
 * (`catchesVelvet`) l'ont au départ, au premier signe visible (`VELVET_VISIBLE_AT`, voile doré),
 * **en place**. Aucun tirage ; `count` nul, négatif ou non fini : personne. Ensuite, la maladie
 * suit son cours comme pour tout malade : elle progresse sans médicament, recule sous
 * médicament ; le sel et la chaleur n'y font rien.
 */
export function veilAtStartInPlace(
  animals: readonly VelvetSubject[],
  environment: EnvironmentId,
  count: number,
): void {
  let left = Number.isFinite(count) ? count : 0;
  for (const animal of animals) {
    if (left > 0 && catchesVelvet(animal.species, environment)) {
      animal.velvet = VELVET_VISIBLE_AT;
      left--;
    }
  }
}
