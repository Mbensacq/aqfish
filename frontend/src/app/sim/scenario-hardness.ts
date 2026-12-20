import { MAX_TOTAL_FISH } from './constants';
import { speciesSheet } from './species-sheet';
import { MAX_HARDNESS, MIN_HARDNESS, type Hardness } from './water-hardness';
import type { Entity } from './world-types';

/**
 * Dureté de l'eau et espèces du bac vues par les scénarios guidés (#1290, ADR 0214) : condition
 * `hardness-compatible-species`, vraie quand le bac compte au moins `count` animaux et que la plage
 * de dureté de la fiche de chacun (`speciesSheet(id).hardness`, GH en eau douce, KH en eau de mer)
 * couvre la dureté mesurée de l'eau (`waterHardness`, celle que lit le kit « Dureté »). Un seul
 * animal hors de sa plage la rend fausse : on choisit l'espèce selon l'eau, plutôt que de corriger
 * l'eau.
 *
 * La dureté n'agit ni sur la santé ni sur le pH dans la simulation (`sim/water-hardness.ts`,
 * ADR 0113) : la condition compare des plages, elle ne promet pas qu'un poisson hors de sa plage
 * dépérit. Les comptes se lisent sur les animaux du bac et la dureté sur l'eau, sans champ ajouté
 * au monde ; ni la simulation, ni le format de sauvegarde ne changent.
 *
 * Le bac de départ peut porter une dureté choisie (`ScenarioStartTank.gh`, `kh`), écrite dans les
 * champs existants `WaterState.gh` et `kh` (`applyStartHardnessInPlace`).
 *
 * Fonctions pures et déterministes : aucun tirage, aucune horloge.
 */

/** Condition `hardness-compatible-species`. */
export interface HardnessCompatibleCondition {
  readonly kind: 'hardness-compatible-species';
  /** Animaux au moins, tous dans leur plage de dureté, entier dans `HARDNESS_COUNT_BOUNDS`. */
  readonly count: number;
}

/** Relevé lu par `hardness-compatible-species` (champs de `ScenarioFacts`). */
export interface HardnessFacts {
  /** Animaux dont la plage de dureté de la fiche couvre celle de l'eau. */
  readonly hardnessFit: number;
  /** Animaux hors de leur plage de dureté. */
  readonly hardnessMisfit: number;
}

/**
 * Bornes de `count` de `hardness-compatible-species` : à 0, un bac vide la remplirait ; au-delà
 * de `MAX_TOTAL_FISH`, le bac ne peut pas les tenir.
 */
export const HARDNESS_COUNT_BOUNDS = [1, MAX_TOTAL_FISH] as const;

/** Vrai si la plage de dureté de la fiche de `species` couvre `hardness`, bornes comprises. */
export function hardnessFits(species: Entity['species'], hardness: Hardness): boolean {
  const range = speciesSheet(species).hardness.value;
  const value = range.kind === 'gh' ? hardness.gh : hardness.kh;
  return value >= range.min && value <= range.max;
}

/** Relevé de `hardness-compatible-species` pour `entities` dans une eau de dureté `hardness`. */
export function hardnessFacts(
  entities: readonly Pick<Entity, 'species'>[],
  hardness: Hardness,
): HardnessFacts {
  let fit = 0;
  for (const animal of entities) {
    if (hardnessFits(animal.species, hardness)) {
      fit++;
    }
  }
  return { hardnessFit: fit, hardnessMisfit: entities.length - fit };
}

/**
 * Vrai si au moins `count` animaux sont dans leur plage de dureté et aucun n'en sort ; un relevé
 * non fini ne la rend jamais vraie.
 */
export function hardnessCompatible(count: number, facts: HardnessFacts): boolean {
  return (
    Number.isFinite(facts.hardnessFit) && facts.hardnessMisfit === 0 && facts.hardnessFit >= count
  );
}

/**
 * Dureté de départ `gh`, `kh` d'un scénario, écrite dans `water` (champs absents : celle de l'eau
 * du robinet de l'environnement, rien n'est écrit).
 */
export function applyStartHardnessInPlace(
  water: { gh?: number; kh?: number },
  gh: number | undefined,
  kh: number | undefined,
): void {
  if (gh !== undefined) {
    water.gh = gh;
  }
  if (kh !== undefined) {
    water.kh = kh;
  }
}

/** Bornes de la dureté de départ d'un scénario (°dGH ou °dKH), celles de `isHardness`. */
export const START_HARDNESS_BOUNDS = [MIN_HARDNESS, MAX_HARDNESS] as const;
