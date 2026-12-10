import { compatibility, type Compatibility } from './compatibility';
import { frenchOf } from './described-text';
import { SEMI_TERRESTRIAL_NEEDS } from './semi-terrestrial-needs';
import { MIX_REASON_TEXT, SPECIES_LABELS, type SpeciesLabels } from './species-catalog';
import { speciesSheet } from './species-sheet';
import { SPECIES, type SpeciesId } from './species';

/**
 * Avertissements à l'ajout d'une espèce dans un bac (issue #237, ADR 0058) : volume, groupe et
 * voisins incompatibles, lus dans les fiches (`sim/species-sheet.ts`). Séparés des fiches au
 * cycle 313 (#846) pour que celles-ci restent sous leur limite de taille.
 */

/** Avertissement à l'ajout d'une espèce dans le bac courant. */
export type AddWarning =
  | {
      readonly kind: 'volume';
      readonly species: SpeciesId;
      readonly liters: number;
      readonly minLiters: number;
    }
  | {
      readonly kind: 'groupe';
      readonly species: SpeciesId;
      readonly count: number;
      readonly minGroup: number;
    }
  | {
      readonly kind: 'incompatible';
      readonly species: SpeciesId;
      readonly other: SpeciesId;
      readonly reason: Exclude<Compatibility, 'compatible'>;
    };

function known(id: string): id is SpeciesId {
  return Object.hasOwn(SPECIES, id);
}

/** Avertissement `volume` de `species` dans `liters` litres d'eau (voir `addWarnings`). */
function volumeWarning(species: SpeciesId, liters: number): AddWarning[] {
  const minLiters = speciesSheet(species).minLiters.value;
  const onWater = SEMI_TERRESTRIAL_NEEDS[species] === undefined;
  return onWater && liters > 0 && Number.isFinite(liters) && liters < minLiters
    ? [{ kind: 'volume', species, liters, minLiters }]
    : [];
}

/**
 * Avertissements à l'ajout de l'espèce `species`, dont l'effectif devient `count`, dans un bac
 * de `liters` litres peuplé de `counts` (effectifs après l'ajout, espèce ajoutée comprise) :
 *
 * - `volume` si `liters` est strictement inférieur au volume conseillé (volume exact : rien) ;
 *   rien si `liters` n'est pas un réel strictement positif (volume inconnu), ni pour un
 *   amphibien semi-terrestre, dont le volume conseillé est celui du milieu et non de l'eau
 *   (`sim/semi-terrestrial-needs.ts`, ADR 0177 : le verdict de capacité le contrôle, #846) ;
 * - `groupe` si `count` est strictement inférieur au groupe minimal ;
 * - `incompatible` pour chaque autre espèce présente (effectif fini strictement positif), dans
 *   l'ordre de `order` (doublons et espèces inconnues ignorés), déconseillée avec `species`.
 *
 * Aucun avertissement si `count` n'est pas un nombre fini strictement positif (rien d'ajouté).
 */
export function addWarnings(
  species: SpeciesId,
  count: number,
  liters: number,
  counts: Readonly<Partial<Record<string, number>>>,
  order: readonly string[],
): AddWarning[] {
  if (!(count > 0) || !Number.isFinite(count)) {
    return [];
  }
  const sheet = speciesSheet(species);
  const warnings: AddWarning[] = volumeWarning(species, liters);
  const minGroup = sheet.minGroup.value;
  if (count < minGroup) {
    warnings.push({ kind: 'groupe', species, count, minGroup });
  }
  const seen = new Set<string>();
  for (const other of order) {
    if (other === species || seen.has(other) || !known(other)) {
      continue;
    }
    seen.add(other);
    const n = Object.hasOwn(counts, other) ? counts[other] : undefined;
    if (n === undefined || !(n > 0) || !Number.isFinite(n)) {
      continue;
    }
    const verdict = compatibility(species, other);
    if (verdict !== 'compatible') {
      warnings.push({ kind: 'incompatible', species, other, reason: verdict });
    }
  }
  return warnings;
}

/**
 * Textes des avertissements d'ajout (#1113, ADR 0212) : la simulation en compose son français,
 * l'interface le même texte dans sa langue (clé `addWarning.<clé>` de son catalogue). Le genre
 * de l'espèce choisit la clé (`masculine`, `feminine`), chaque langue l'accorde à sa façon.
 * `{plural}` porte sa majuscule en tête de phrase (`incompatible.*`).
 */
export const ADD_WARNING_TEXTS = {
  volume: 'Bac trop petit pour des {plural} : {liters} L, {minLiters} L conseillés',
  'group.masculine': 'Groupe trop petit : {count} {animals}, {minGroup} au moins conseillés',
  'group.feminine': 'Groupe trop petit : {count} {animals}, {minGroup} au moins conseillées',
  'incompatible.masculine': '{plural} déconseillés avec les {others} ({reason})',
  'incompatible.feminine': '{plural} déconseillées avec les {others} ({reason})',
} as const;

/** Clé d'un texte d'avertissement d'ajout. */
export type AddWarningKey = keyof typeof ADD_WARNING_TEXTS;

/** Ce qu'il faut pour écrire un avertissement d'ajout dans une langue. */
export interface AddWarningLanguage {
  /** Phrase de clé `key`, valeurs insérées. */
  readonly phrase: (
    key: AddWarningKey,
    params: Readonly<Record<string, string | number>>,
  ) => string;
  /** Libellés de l'espèce `id`. */
  readonly labels: (id: SpeciesId) => SpeciesLabels;
  /** Raison d'un mélange déconseillé. */
  readonly reason: (reason: Exclude<Compatibility, 'compatible'>) => string;
}

/** Texte d'un avertissement d'ajout écrit dans la langue `language`. */
export function composeAddWarning(warning: AddWarning, language: AddWarningLanguage): string {
  const { singular, plural, feminine } = language.labels(warning.species);
  const gender = feminine ? 'feminine' : 'masculine';
  switch (warning.kind) {
    case 'volume':
      return language.phrase('volume', {
        plural,
        liters: Math.round(warning.liters),
        minLiters: warning.minLiters,
      });
    case 'groupe':
      return language.phrase(`group.${gender}`, {
        count: warning.count,
        animals: warning.count === 1 ? singular : plural,
        minGroup: warning.minGroup,
      });
    case 'incompatible':
      return language.phrase(`incompatible.${gender}`, {
        plural: capitalize(plural),
        others: language.labels(warning.other).plural,
        reason: language.reason(warning.reason),
      });
  }
}

/** Texte affiché d'un avertissement d'ajout (libellés du catalogue, `SPECIES_LABELS`). */
export function addWarningText(warning: AddWarning): string {
  return addWarningTextWith(warning, SPECIES_LABELS);
}

const FRENCH_PHRASES = frenchOf<AddWarningKey>(ADD_WARNING_TEXTS);

/**
 * `addWarningText` avec des libellés donnés : les tests y exercent les accords sur des libellés
 * de leur choix (#284 ; la loche kuhli, #238, porte le féminin au catalogue).
 */
export function addWarningTextWith(
  warning: AddWarning,
  labels: Readonly<Record<SpeciesId, SpeciesLabels>>,
): string {
  return composeAddWarning(warning, {
    phrase: FRENCH_PHRASES,
    labels: (id) => labels[id],
    reason: (reason) => MIX_REASON_TEXT[reason],
  });
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
