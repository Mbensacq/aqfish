import type { AddWarning } from './add-warnings';
import type { EnvironmentId } from './environment';
import type { SpeciesId } from './species';
import type { ValueRange } from './species-sheet';

/**
 * Textes des animaux inadaptés au retour en mode soins (#1123, suite de #1113, ADR 0212) : la
 * simulation en compose son français (`unsuitableReasonText`), l'interface le même texte dans sa
 * langue (clé `unsuitableText.<clé>` de son catalogue). Les avertissements d'ajout gardent leurs
 * propres textes (`sim/add-warnings.ts`).
 */
export const UNSUITABLE_TEXTS = {
  otherHome: 'Autre milieu',
  livesIn: 'Autre milieu : vit dans {homes}',
  home: '« {name} »',
  or: '{first} ou {second}',
  temperature: 'Eau à {temperature} °C : les {plural} tolèrent {min} à {max} °C',
  title: '{name} ({count})',
  line: '{title} : {reason}',
} as const;

/** Clé d'un texte d'animal inadapté. */
export type UnsuitableKey = keyof typeof UNSUITABLE_TEXTS;

/** Raison pour laquelle une espèce présente ne convient pas au bac en mode soins. */
export type UnsuitableReason =
  | { readonly kind: 'milieu'; readonly homes: readonly EnvironmentId[] }
  | {
      readonly kind: 'temperature';
      readonly temperature: number;
      readonly tolerated: ValueRange;
    }
  | AddWarning;

/** Ce qu'il faut pour écrire la raison d'un animal inadapté dans une langue. */
export interface UnsuitableLanguage {
  /** Phrase de clé `key`, valeurs insérées. */
  readonly phrase: (
    key: UnsuitableKey,
    params: Readonly<Record<string, string | number>>,
  ) => string;
  /** Nom affiché de l'environnement `id`. */
  readonly environment: (id: EnvironmentId) => string;
  /** Pluriel de l'espèce `id` (« néons »). */
  readonly plural: (id: SpeciesId) => string;
  /** Nombre à virgule écrit avec le séparateur décimal de la langue. */
  readonly decimal: (value: number) => string;
  /** Avertissement d'ajout écrit dans la langue. */
  readonly addWarning: (warning: AddWarning) => string;
}

/** Raison `reason` de l'espèce `species`, en une ligne, dans la langue `language`. */
export function composeUnsuitableReason(
  species: SpeciesId,
  reason: UnsuitableReason,
  language: UnsuitableLanguage,
): string {
  switch (reason.kind) {
    case 'milieu':
      return reason.homes.length === 0
        ? language.phrase('otherHome', {})
        : language.phrase('livesIn', { homes: homesText(reason.homes, language) });
    case 'temperature':
      return language.phrase('temperature', {
        temperature: language.decimal(Math.round(reason.temperature * 10) / 10),
        plural: language.plural(species),
        min: reason.tolerated.min,
        max: reason.tolerated.max,
      });
    default:
      return language.addWarning(reason);
  }
}

/** « « Bac tropical » ou « Récif » » : milieux cités, reliés par « ou ». */
function homesText(homes: readonly EnvironmentId[], language: UnsuitableLanguage): string {
  return homes
    .map((id) => language.phrase('home', { name: language.environment(id) }))
    .reduce((first, second) => language.phrase('or', { first, second }));
}
