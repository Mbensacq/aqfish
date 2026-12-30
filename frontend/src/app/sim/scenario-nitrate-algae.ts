import { atMostOutOf, outOf } from './scenario-bounds';
import { MAX_CONCENTRATIONS } from './water-units';

/**
 * Nitrates et algues tenus bas ensemble, vus par les scénarios guidés (#1291, ADR 0214) : condition
 * `nitrate-algae-at-most`, vraie quand les nitrates (`ScenarioFacts.compounds.nitrate`) sont à
 * `nitrate` mg/L au plus **et** que les vitres sont couvertes d'algues à `coverage` au plus
 * (`ScenarioFacts.algaeCoverage`). Elle dit que les plantes ont pris assez d'azote pour priver
 * les algues : des nitrates qui baissent pendant que les algues prolifèrent, ou l'inverse, ne la
 * remplissent pas.
 *
 * `compound-at-most` et `algae-coverage-at-most`, enchaînées en deux consignes, se cocheraient
 * l'une après l'autre, à des moments différents : la seconde pourrait être vraie alors que la
 * première ne l'est plus. Ici les deux seuils sont lus sur le même relevé.
 *
 * Les deux grandeurs sont déjà relevées pour d'autres conditions : aucun fait ajouté, aucun
 * champ ajouté au monde ; ni la simulation, ni le format de sauvegarde ne changent.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Condition `nitrate-algae-at-most`. */
export interface NitrateAlgaeCondition {
  readonly kind: 'nitrate-algae-at-most';
  /** Nitrates au plus, en mg/L, dans [0, `MAX_CONCENTRATIONS.nitrate`[. */
  readonly nitrate: number;
  /** Couverture moyenne des vitres par les algues, au plus, dans [0, 1]. */
  readonly coverage: number;
}

/** Relevé lu par `nitrate-algae-at-most` (champs de `ScenarioFacts`). */
export interface NitrateAlgaeFacts {
  readonly compounds: { readonly nitrate: number };
  readonly algaeCoverage: number;
}

/**
 * Vrai si les nitrates sont à `nitrate` mg/L au plus et les algues à `coverage` au plus, sur le
 * même relevé. Un relevé non fini ne la rend jamais vraie.
 */
export function nitrateAlgaeMet(
  condition: Omit<NitrateAlgaeCondition, 'kind'>,
  facts: NitrateAlgaeFacts,
): boolean {
  const nitrate = facts.compounds.nitrate;
  return (
    Number.isFinite(nitrate) &&
    Number.isFinite(facts.algaeCoverage) &&
    nitrate <= condition.nitrate &&
    facts.algaeCoverage <= condition.coverage
  );
}

/**
 * Raison pour laquelle `nitrate-algae-at-most` ne peut jamais devenir vraie, ou le serait
 * toujours, `null` sinon : nitrates dans [0, `MAX_CONCENTRATIONS.nitrate`[ (au maximum, toujours
 * vraie), couverture dans [0, 1].
 */
export function nitrateAlgaeUnreachable(
  condition: Omit<NitrateAlgaeCondition, 'kind'>,
): string | null {
  return (
    atMostOutOf(condition.nitrate, 0, MAX_CONCENTRATIONS.nitrate, 'nitrates (mg/L)') ??
    outOf(condition.coverage, 0, 1, 'couverture des algues')
  );
}
