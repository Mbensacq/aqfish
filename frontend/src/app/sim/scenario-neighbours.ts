import { compatibility, eaterOf } from './compatibility';
import { SPECIES_IDS } from './population';
import type { SpeciesId } from './species';
import type { Entity } from './world-types';

/**
 * Voisins du bac vus par les scénarios guidés (#1303, ADR 0214) : condition
 * `neighbours-compatible`, vraie quand le bac compte au moins `count` espèces et qu'**aucune**
 * paire d'espèces présentes n'est déconseillée (`compatibility`, `sim/compatibility.ts`) : ni
 * prédateur et proie (règle de taille, `EXTRA_PREDATORS`), ni deux territoriaux, ni eau froide et
 * eau tropicale. Ce sont exactement les paires que signale l'avertissement d'ajout
 * (`sim/add-warnings.ts`) et la ligne « À éviter avec » de la fiche (`sim/species-sheet.ts`).
 *
 * La règle est plus large que « aucun prédateur avec sa proie » proposé par l'issue : un voisin
 * territorial ou d'une autre eau laisserait sinon la consigne vraie alors que le wiki l'avertit.
 * Les paires prédateur et proie sont comptées à part (`predatorPairs`) pour les tests et le texte.
 *
 * Aucune proie n'est mangée par la simulation : un prédateur ne fait que s'écarter de ses voisins
 * incompatibles (`enforceRivalDistance`, nageurs seulement). La condition compare donc les espèces
 * du bac aux règles de compatibilité, elle ne promet aucune perte. Les comptes se lisent sur les
 * animaux du bac, jeunes compris, sans champ ajouté au monde ; ni la simulation, ni le format de
 * sauvegarde ne changent.
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Condition `neighbours-compatible`. */
export interface NeighboursCompatibleCondition {
  readonly kind: 'neighbours-compatible';
  /** Espèces présentes au moins, sans paire déconseillée, entier dans `NEIGHBOURS_COUNT_BOUNDS`. */
  readonly count: number;
}

/** Relevé lu par `neighbours-compatible` (champs de `ScenarioFacts`). */
export interface NeighbourFacts {
  /** Espèces présentes dans le bac (au moins un animal). */
  readonly speciesPresent: number;
  /** Paires d'espèces présentes déconseillées ensemble, toutes raisons confondues. */
  readonly incompatiblePairs: number;
  /** Parmi elles, paires où l'une mange l'autre (`eaterOf`). */
  readonly predatorPairs: number;
}

/**
 * Bornes de `count` de `neighbours-compatible` : à 0, un bac vide la remplirait ; au-delà du
 * nombre d'espèces du catalogue, aucun bac ne la remplirait.
 */
export const NEIGHBOURS_COUNT_BOUNDS = [1, SPECIES_IDS.length] as const;

/** Espèces présentes dans `entities`, dans l'ordre de `SPECIES_IDS` (sans doublon). */
function presentSpecies(entities: readonly Pick<Entity, 'species'>[]): SpeciesId[] {
  const seen = new Set<SpeciesId>();
  for (const animal of entities) {
    seen.add(animal.species);
  }
  return SPECIES_IDS.filter((id) => seen.has(id));
}

/** Relevé de `neighbours-compatible` pour `entities`. */
export function neighbourFacts(entities: readonly Pick<Entity, 'species'>[]): NeighbourFacts {
  const present = presentSpecies(entities);
  let incompatiblePairs = 0;
  let predatorPairs = 0;
  for (let i = 0; i < present.length; i++) {
    for (let j = i + 1; j < present.length; j++) {
      if (compatibility(present[i], present[j]) === 'compatible') {
        continue;
      }
      incompatiblePairs++;
      if (eaterOf(present[i], present[j]) !== null) {
        predatorPairs++;
      }
    }
  }
  return { speciesPresent: present.length, incompatiblePairs, predatorPairs };
}

/**
 * Vrai si au moins `count` espèces sont présentes et qu'aucune paire n'est déconseillée ; un
 * relevé non fini ne la rend jamais vraie.
 */
export function neighboursCompatible(
  count: number,
  facts: Pick<NeighbourFacts, 'speciesPresent' | 'incompatiblePairs'>,
): boolean {
  return (
    Number.isFinite(facts.speciesPresent) &&
    facts.incompatiblePairs === 0 &&
    facts.speciesPresent >= count
  );
}
