import type { BubbleNestState, NestGoal } from './bubble-nest';

/**
 * Nid de bulles du gourami vu par les scénarios guidés (#1229, ADR 0214) : état visé par la
 * condition `bubble-nest-at-least` et comparaison avec l'état du bac, sans changer le modèle de
 * `sim/bubble-nest.ts` (ADR 0199).
 */

/** États visables, du moins avancé au plus avancé. */
export const NEST_GOALS: readonly NestGoal[] = ['construction', 'acheve'];

/** Vrai si `value` est un état visé connu (`NEST_GOALS`). */
export function isNestGoal(value: unknown): value is NestGoal {
  return (NEST_GOALS as readonly unknown[]).includes(value);
}

/**
 * Rang de l'état `state` dans l'avancée d'un nid : 0 sans nid ou pour un nid abandonné (il se
 * défait), 1 en construction, 2 achevé.
 */
function nestRank(state: BubbleNestState): number {
  return NEST_GOALS.indexOf(state as NestGoal) + 1;
}

/**
 * Vrai si le nid du bac, dans l'état `actual`, a atteint au moins l'état `wanted` : un nid
 * achevé remplit « en construction au moins », un nid abandonné ne remplit rien. Un état visé
 * inconnu n'est jamais atteint.
 */
export function nestAtLeast(actual: BubbleNestState, wanted: NestGoal): boolean {
  return isNestGoal(wanted) && nestRank(actual) >= nestRank(wanted);
}
