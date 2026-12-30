import { DEFICIENCY_STEP, DEFICIENCY_THRESHOLD } from './food-deficiency';
import { dietOf } from './food-kind';
import { atMostOutOf } from './scenario-bounds';
import type { Entity } from './world-types';

/**
 * Carence alimentaire des herbivores vue par les scénarios guidés (#1304, ADR 0214) : condition
 * `deficiency-at-most`, vraie quand le bac compte au moins un herbivore (régime de sa fiche,
 * `dietOf`) et que la carence **la plus forte** parmi eux est à `deficiency` au plus. Un herbivore
 * sain ajouté à côté d'un carencé ne la remplit donc pas, et retirer les herbivores non plus.
 *
 * La carence est celle de la simulation (`sim/food-deficiency.ts`, ADR 0196) : seule la nourriture
 * **animale** (proies, artémias, daphnies) la fait monter chez un herbivore ; un aliment végétal ou
 * mixte (paillettes, granulés) la résorbe d'un pas (`DEFICIENCY_STEP`) par granulé mangé. Aucune
 * règle n'est changée ici : la condition lit le champ existant `deficiency` des animaux, absent
 * (aucune carence) tant qu'un animal n'a rien mangé d'inadapté.
 *
 * Le bac de départ peut porter des herbivores déjà carencés (`ScenarioStartTank.herbivoreDeficiency`,
 * `deficiencyAtStartInPlace`), écrit dans ce même champ ; ni le pas de la simulation, ni le format
 * de sauvegarde ne changent.
 *
 * Fonctions pures et déterministes, sauf `deficiencyAtStartInPlace` (en place) : aucun tirage,
 * aucune horloge.
 */

/** Condition `deficiency-at-most`. */
export interface DeficiencyAtMostCondition {
  readonly kind: 'deficiency-at-most';
  /** Carence la plus forte des herbivores, au plus, dans [0, 1[. */
  readonly deficiency: number;
}

/** Relevé lu par `deficiency-at-most` (champs de `ScenarioFacts`). */
export interface DeficiencyFacts {
  /** Herbivores dans le bac (régime de leur fiche). */
  readonly herbivores: number;
  /**
   * Carence la plus forte parmi les herbivores, dans [0, 1] ; 0 sans herbivore ou si aucun n'en a.
   * Une valeur non finie (état corrompu) s'y retrouve telle quelle et ne remplit jamais la
   * condition.
   */
  readonly worstDeficiency: number;
}

/**
 * Seuil de guérison proposé aux scénarios : un pas sous le seuil de souffrance
 * (`DEFICIENCY_THRESHOLD - DEFICIENCY_STEP`, 0,3). Un herbivore qui y est descendu ne souffre plus,
 * et un seul granulé inadapté ne l'y ramène pas.
 */
export const DEFICIENCY_RELIEVED = DEFICIENCY_THRESHOLD - DEFICIENCY_STEP;

/** Vrai si l'espèce de `animal` est herbivore (fiche). */
function isHerbivore(animal: Pick<Entity, 'species'>): boolean {
  return dietOf(animal.species) === 'herbivore';
}

/** Relevé de `deficiency-at-most` pour `entities`. */
export function deficiencyFacts(
  entities: readonly Pick<Entity, 'species' | 'deficiency'>[],
): DeficiencyFacts {
  let herbivores = 0;
  let worstDeficiency = 0;
  for (const animal of entities) {
    if (!isHerbivore(animal)) {
      continue;
    }
    herbivores++;
    const deficiency = animal.deficiency ?? 0;
    // Une carence `NaN` reste le relevé jusqu'au bout (`NaN <= x` est faux).
    worstDeficiency =
      Number.isNaN(worstDeficiency) || deficiency <= worstDeficiency ? worstDeficiency : deficiency;
  }
  return { herbivores, worstDeficiency };
}

/**
 * Vrai si le bac compte au moins un herbivore et que la carence la plus forte est à `deficiency`
 * au plus ; un relevé non fini ne la rend jamais vraie.
 */
export function deficiencyAtMost(deficiency: number, facts: DeficiencyFacts): boolean {
  return (
    Number.isFinite(facts.herbivores) &&
    facts.herbivores >= 1 &&
    Number.isFinite(facts.worstDeficiency) &&
    facts.worstDeficiency <= deficiency
  );
}

/**
 * Raison pour laquelle `deficiency-at-most` ne peut jamais devenir vraie, ou le serait toujours
 * avec un herbivore, `null` sinon : seuil dans [0, 1[ (à 1, toute carence le remplirait).
 */
export function deficiencyUnreachable(
  condition: Omit<DeficiencyAtMostCondition, 'kind'>,
): string | null {
  return atMostOutOf(condition.deficiency, 0, 1, 'carence des herbivores');
}

/**
 * Donne la carence `deficiency` à chaque herbivore de `entities`, **en place** (bac de départ d'un
 * scénario, #1304) ; `undefined` ou 0 : rien ne change (champ absent, comme dans un bac neuf).
 */
export function deficiencyAtStartInPlace(
  entities: { readonly species: Entity['species']; deficiency?: number }[],
  deficiency: number | undefined,
): void {
  if (deficiency === undefined || deficiency <= 0) {
    return;
  }
  for (const animal of entities) {
    if (isHerbivore(animal)) {
      animal.deficiency = deficiency;
    }
  }
}
