import { SPECIES_IDS } from './population';
import type { SpeciesId } from './species';
import { speciesSheet } from './species-sheet';
import type { Entity } from './world-types';

/**
 * Groupes d'espèces vus par les scénarios guidés (#1302, ADR 0214) : condition `school-complete`,
 * vraie quand le bac compte au moins `count` espèces de groupe et que **chacune** atteint le
 * groupe minimal de sa fiche (`speciesSheet(id).minGroup`, ligne « Groupe minimal » du wiki). Une
 * espèce de groupe est une espèce dont la fiche conseille au moins deux individus ; une espèce qui
 * peut vivre seule (groupe minimal 1) n'est jamais comptée. Un seul groupe trop petit la rend
 * fausse : ajouter une autre espèce ne complète pas le banc.
 *
 * Le groupe minimal n'agit pas sur la simulation : ni la santé, ni l'humeur, ni la nage ne
 * dépendent de l'effectif (`sim/wellbeing.ts`, `sim/mood.ts`, `sim/flocking.ts`) ; seul
 * l'avertissement « Groupe trop petit » à l'ajout le lit (`sim/add-warnings.ts`). La condition
 * compare donc des effectifs aux fiches, elle ne promet pas qu'un poisson seul dépérit. Tous les
 * animaux d'une espèce comptent, jeunes compris. Les comptes se lisent sur les animaux du bac,
 * sans champ ajouté au monde ; ni la simulation, ni le format de sauvegarde ne changent.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Condition `school-complete`. */
export interface SchoolCompleteCondition {
  readonly kind: 'school-complete';
  /** Espèces de groupe au moins, toutes à leur groupe minimal, entier dans `SCHOOL_COUNT_BOUNDS`. */
  readonly count: number;
}

/** Relevé lu par `school-complete` (champs de `ScenarioFacts`). */
export interface SchoolFacts {
  /** Espèces de groupe présentes qui atteignent le groupe minimal de leur fiche. */
  readonly schoolsComplete: number;
  /** Espèces de groupe présentes sous le groupe minimal de leur fiche. */
  readonly schoolsShort: number;
}

/** Vrai si la fiche de `species` conseille un groupe d'au moins deux individus. */
export function isGroupSpecies(species: SpeciesId): boolean {
  return speciesSheet(species).minGroup.value >= 2;
}

/** Espèces de groupe du catalogue, dans l'ordre de `SPECIES_IDS`. */
export const GROUP_SPECIES: readonly SpeciesId[] = Object.freeze(
  SPECIES_IDS.filter(isGroupSpecies),
);

/**
 * Bornes de `count` de `school-complete` : à 0, un bac sans espèce de groupe la remplirait ;
 * au-delà du nombre d'espèces de groupe du catalogue, aucun bac ne la remplirait.
 */
export const SCHOOL_COUNT_BOUNDS = [1, GROUP_SPECIES.length] as const;

/** Relevé de `school-complete` pour `entities`. */
export function schoolFacts(entities: readonly Pick<Entity, 'species'>[]): SchoolFacts {
  const counts = new Map<SpeciesId, number>();
  for (const animal of entities) {
    counts.set(animal.species, (counts.get(animal.species) ?? 0) + 1);
  }
  let complete = 0;
  let short = 0;
  for (const [species, count] of counts) {
    if (!isGroupSpecies(species)) {
      continue;
    }
    if (count >= speciesSheet(species).minGroup.value) {
      complete++;
    } else {
      short++;
    }
  }
  return { schoolsComplete: complete, schoolsShort: short };
}

/**
 * Vrai si au moins `count` espèces de groupe atteignent leur groupe minimal et qu'aucune n'est
 * en dessous ; un relevé non fini ne la rend jamais vraie.
 */
export function schoolComplete(count: number, facts: SchoolFacts): boolean {
  return (
    Number.isFinite(facts.schoolsComplete) &&
    facts.schoolsShort === 0 &&
    facts.schoolsComplete >= count
  );
}
