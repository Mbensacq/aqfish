import { FEEDER_CAPACITY, FEEDER_MAX_RATIONS_PER_DAY, type FeederState } from './auto-feeder';
import { countOutOf } from './scenario-bounds';

/**
 * Réglage du distributeur automatique vu par les scénarios guidés (#1289, ADR 0214) : condition
 * `feeder-rations-at-most`, vraie quand un distributeur est posé (`World.feeder`), réglé sur
 * `rations` rations par jour au plus, et que sa réserve compte encore `stock` rations au moins.
 * Elle dit que le distributeur ne surdose pas : quatre rations par jour vident la réserve en
 * trois jours et demi, et les granulés que personne ne mange pourrissent au fond
 * (`sim/food-decay.ts`).
 *
 * `feeder-installed-and-filled` ne lit que la présence d'un distributeur non vide : elle se coche
 * aussi réglée sur quatre rations. Le nombre de rations et la réserve se lisent sur
 * `World.feeder`, sans champ ajouté au monde ; ni la simulation, ni le format de sauvegarde ne
 * changent.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Condition `feeder-rations-at-most`. */
export interface FeederRationsCondition {
  readonly kind: 'feeder-rations-at-most';
  /** Rations par jour au plus, entier dans [1, `FEEDER_MAX_RATIONS_PER_DAY` − 1]. */
  readonly rations: number;
  /** Rations restant dans la réserve au moins, entier dans [1, `FEEDER_CAPACITY`]. */
  readonly stock: number;
}

/** Relevé lu par `feeder-rations-at-most` (champs de `ScenarioFacts`). */
export interface FeederRationsFacts {
  /** Rations par jour du distributeur posé, 0 sans distributeur. */
  readonly feederRations: number;
  /** Rations restant dans sa réserve, 0 sans distributeur. */
  readonly feederStock: number;
}

/** Relevé de `feeder-rations-at-most` pour le distributeur `feeder` (absent : aucun). */
export function feederRationsFacts(feeder: FeederState | undefined): FeederRationsFacts {
  return feeder === undefined
    ? { feederRations: 0, feederStock: 0 }
    : { feederRations: feeder.hours.length, feederStock: feeder.stock };
}

/**
 * Vrai si un distributeur est posé (au moins une ration par jour), réglé sur `rations` rations
 * par jour au plus, avec au moins `stock` rations en réserve. Sans distributeur, jamais ; un
 * relevé non fini ne la rend jamais vraie.
 */
export function feederRationsMet(
  condition: Omit<FeederRationsCondition, 'kind'>,
  facts: FeederRationsFacts,
): boolean {
  return (
    Number.isFinite(facts.feederRations) &&
    Number.isFinite(facts.feederStock) &&
    facts.feederRations >= 1 &&
    facts.feederRations <= condition.rations &&
    facts.feederStock >= condition.stock
  );
}

/**
 * Raison pour laquelle `feeder-rations-at-most` ne peut jamais devenir vraie, ou le serait pour
 * tout réglage, `null` sinon : rations entières dans [1, `FEEDER_MAX_RATIONS_PER_DAY` − 1] (au
 * maximum, tout réglage la remplirait), réserve entière dans [1, `FEEDER_CAPACITY`] (à 0, un
 * distributeur vide la remplirait).
 */
export function feederRationsUnreachable(
  condition: Omit<FeederRationsCondition, 'kind'>,
): string | null {
  return (
    countOutOf(condition.rations, 1, FEEDER_MAX_RATIONS_PER_DAY - 1, 'rations par jour') ??
    countOutOf(condition.stock, 1, FEEDER_CAPACITY, 'rations en réserve')
  );
}
