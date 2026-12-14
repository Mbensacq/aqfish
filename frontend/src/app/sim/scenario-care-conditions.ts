import type { ScenarioCondition, ScenarioFacts } from './classroom-scenario';
import { MAX_FOOD } from './food';
import { isSpeciesId } from './population';
import { countOutOf } from './scenario-bounds';

/**
 * Conditions des scénarios guidés portées sur un geste de soin (#1177, ADR 0214) : traitement des
 * points blancs, amorce de bactéries, distributeur automatique et quarantaine. Vraies seulement
 * après le geste, le temps seul ne les valide jamais. S'y ajoutent les restes de nourriture
 * (#1178), que le siphon ou les poissons retirent ; laissés au fond, ils finissent aussi par
 * disparaître, en pourrissant. À part de `sim/classroom-scenario.ts`, qui
 * atteint la limite de taille des fichiers, comme les conditions sur l'eau y sont à part.
 */

/** Condition portée sur un geste de soin. */
export type CareCondition = Extract<
  ScenarioCondition,
  {
    readonly kind:
      | 'ich-treatment-active'
      | 'bacteria-starter-active'
      | 'feeder-installed-and-filled'
      | 'animal-in-quarantine'
      | 'quarantine-treatment-active'
      | 'leftover-food-at-most';
  }
>;

const CARE_KINDS: ReadonlySet<ScenarioCondition['kind']> = new Set<CareCondition['kind']>([
  'ich-treatment-active',
  'bacteria-starter-active',
  'feeder-installed-and-filled',
  'animal-in-quarantine',
  'quarantine-treatment-active',
  'leftover-food-at-most',
]);

export function isCareCondition(condition: ScenarioCondition): condition is CareCondition {
  return CARE_KINDS.has(condition.kind);
}

/** Vrai si la condition de soin `condition` est remplie par `facts`. */
export function careConditionMet(condition: CareCondition, facts: ScenarioFacts): boolean {
  switch (condition.kind) {
    case 'ich-treatment-active':
      return facts.ichTreatment;
    case 'bacteria-starter-active':
      return facts.bacteriaStarter;
    case 'feeder-installed-and-filled':
      return facts.feederFilled;
    case 'animal-in-quarantine':
      return facts.quarantined.includes(condition.species);
    case 'quarantine-treatment-active':
      return facts.quarantineTreatment;
    case 'leftover-food-at-most':
      return facts.leftoverFood <= condition.count;
  }
}

/**
 * Raison pour laquelle la condition de soin `condition` ne peut jamais devenir vraie, `null` si
 * elle le peut : l'espèce de « animal en quarantaine » (catalogue) et le nombre de restes, entier
 * sous `MAX_FOOD` (au maximum, la condition serait toujours vraie).
 */
export function careUnreachable(condition: CareCondition): string | null {
  if (condition.kind === 'leftover-food-at-most') {
    return countOutOf(condition.count, 0, MAX_FOOD - 1, 'restes de nourriture');
  }
  if (condition.kind === 'animal-in-quarantine' && !isSpeciesId(condition.species)) {
    return `espèce inconnue (${String(condition.species)})`;
  }
  return null;
}
