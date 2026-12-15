import type { ScenarioCondition, ScenarioFacts, ScenarioProgress } from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { MAX_FOOD } from './food';
import { isSpeciesId } from './population';
import { countOutOf } from './scenario-bounds';
import { CURRENT_LEVELS, isCurrentLevel, type CurrentLevel } from './water-current';

/**
 * Conditions des scénarios guidés portées sur un geste de soin (#1177, ADR 0214) : traitement des
 * points blancs, amorce de bactéries, distributeur automatique et quarantaine. Vraies seulement
 * après le geste, le temps seul ne les valide jamais. S'y ajoutent les restes de nourriture
 * (#1178), que le siphon ou les poissons retirent ; laissés au fond, ils finissent aussi par
 * disparaître, en pourrissant ; la ration moyenne depuis le début (#1191) ; et le réglage du
 * courant (#1192), que seul le bouton « Courant » change. À part de `sim/classroom-scenario.ts`, qui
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
      | 'leftover-food-at-most'
      | 'ration-at-most'
      | 'current-at-least';
  }
>;

const CARE_KINDS: ReadonlySet<ScenarioCondition['kind']> = new Set<CareCondition['kind']>([
  'ich-treatment-active',
  'bacteria-starter-active',
  'feeder-installed-and-filled',
  'animal-in-quarantine',
  'quarantine-treatment-active',
  'leftover-food-at-most',
  'ration-at-most',
  'current-at-least',
]);

export function isCareCondition(condition: ScenarioCondition): condition is CareCondition {
  return CARE_KINDS.has(condition.kind);
}

/**
 * Vrai si des granulés ont été donnés depuis le début du scénario (`progress`) et qu'il en est
 * tombé au plus `pellets` par jour de jeu entamé, en moyenne (#1191). Un jour entamé compte
 * entier : le premier repas, même d'un seul granulé, ne vaut que pour un jour.
 */
export function rationMet(
  pellets: number,
  progress: Pick<ScenarioProgress, 'startedAt' | 'foodAtStart'>,
  facts: Pick<ScenarioFacts, 'time' | 'foodDropped'>,
): boolean {
  const given = facts.foodDropped - progress.foodAtStart;
  const days = Math.floor((facts.time - progress.startedAt) / DEFAULT_DAY_LENGTH_SECONDS) + 1;
  return given > 0 && given <= pellets * Math.max(1, days);
}

/**
 * Vrai si le courant réglé `actual` est au moins de la force `wanted`, dans l'ordre du réglage
 * (`CURRENT_LEVELS` : coupé, doux, fort, #1192). Une force inconnue n'est jamais atteinte.
 */
export function currentAtLeast(actual: CurrentLevel, wanted: CurrentLevel): boolean {
  const rank = CURRENT_LEVELS.indexOf(wanted);
  return rank >= 0 && CURRENT_LEVELS.indexOf(actual) >= rank;
}

/** Vrai si la condition de soin `condition` est remplie par `facts`, pour `progress`. */
export function careConditionMet(
  condition: CareCondition,
  progress: Pick<ScenarioProgress, 'startedAt' | 'foodAtStart'>,
  facts: ScenarioFacts,
): boolean {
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
    case 'ration-at-most':
      return rationMet(condition.pellets, progress, facts);
    case 'current-at-least':
      return currentAtLeast(facts.current, condition.level);
  }
}

/**
 * Raison pour laquelle la condition de soin `condition` ne peut jamais devenir vraie, `null` si
 * elle le peut : l'espèce de « animal en quarantaine » (catalogue), le nombre de restes, entier
 * sous `MAX_FOOD` (au maximum, la condition serait toujours vraie), et la ration, entier dans
 * [1, `MAX_FOOD`] (à 0, aucun repas ne la remplirait), et la force du courant, `doux` ou `fort`
 * (coupé, la condition serait toujours vraie).
 */
export function careUnreachable(condition: CareCondition): string | null {
  if (condition.kind === 'current-at-least') {
    return isCurrentLevel(condition.level) && condition.level !== 'coupe'
      ? null
      : `force de courant doux ou fort attendue (reçu : ${String(condition.level)})`;
  }
  if (condition.kind === 'ration-at-most') {
    return countOutOf(condition.pellets, 1, MAX_FOOD, 'granulés par jour');
  }
  if (condition.kind === 'leftover-food-at-most') {
    return countOutOf(condition.count, 0, MAX_FOOD - 1, 'restes de nourriture');
  }
  if (condition.kind === 'animal-in-quarantine' && !isSpeciesId(condition.species)) {
    return `espèce inconnue (${String(condition.species)})`;
  }
  return null;
}
