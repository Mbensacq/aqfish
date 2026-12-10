import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';
import { environmentById, type EnvironmentId } from './environment';
import type { SpeciesId } from './species';
import { SPECIES_LABELS } from './species-catalog';

/**
 * Messages d'un transfert refusé à l'épuisette (#1102, ADR 0212), ceux de `transferMessage`
 * (`sim/tank-transfer.ts`). Chaque message est décrit par une clé de `TRANSFER_TEXTS` et ses
 * valeurs ; la simulation en compose son français, l'interface le même message dans sa langue
 * (clé `transferText.<clé>` de son catalogue). Les espèces sont décrites par leur pluriel
 * (`plural.<espèce>`, lu dans `careText.plural.<espèce>`) et les milieux par leur identifiant
 * (`environment.<milieu>`, lu dans `environment.<milieu>`) ; le nom d'un bac, choisi par le
 * joueur, est inséré tel quel.
 */
export const TRANSFER_TEXTS = {
  unknownTank: 'Bac introuvable',
  sameTank: 'Choisir un autre bac que celui de départ',
  unknownAnimal: 'Animal introuvable dans ce bac',
  environment: 'Les {plural} ne vivent pas dans « {destination} » ({environment})',
  temperature: 'Eau de « {destination} » à {temperature} °C : les {plural} tolèrent {range} °C',
  full: '« {destination} » est plein pour les {plural}',
  range: '{min} à {max}',
  decimal: '{units},{tenths}',
  thisTank: 'ce bac',
  otherEnvironment: 'autre milieu',
  animals: 'animaux',
} as const;

/** Clé d'une phrase d'un transfert refusé (hors espèces et milieux). */
export type TransferPhraseKey = keyof typeof TRANSFER_TEXTS;

/** Clé d'un message d'un transfert refusé, pluriel d'une espèce et nom d'un milieu compris. */
export type TransferTextKey =
  TransferPhraseKey | `plural.${SpeciesId}` | `environment.${EnvironmentId}`;

/** Message d'un transfert refusé décrit par sa clé et ses valeurs. */
export type TransferText = DescribedText<TransferTextKey>;

/** Valeur insérée dans un message d'un transfert refusé. */
export type TransferValue = DescribedValue<TransferTextKey>;

/** Message décrit par `key` et `params`. */
export function transferText(
  key: TransferTextKey,
  params?: Readonly<Record<string, TransferValue>>,
): TransferText {
  return describedText(key, params);
}

/**
 * Nombre `value` arrondi au dixième, le séparateur décimal laissé à la langue (`decimal`) ;
 * un entier, ou une valeur non finie, est inséré tel quel.
 */
export function tenthValue(value: number): TransferValue {
  const [units, tenths] = String(Math.round(value * 10) / 10).split('.');
  return tenths === undefined ? units : transferText('decimal', { units, tenths });
}

/** Compose `text` avec `translate` (clé et valeurs déjà composées). */
export function composeTransferText(
  text: TransferText,
  translate: DescribedTranslate<TransferTextKey>,
): string {
  return composeDescribed(text, translate);
}

/** Espèce d'une clé de pluriel ou milieu d'une clé de milieu ; `null` pour une phrase. */
export function transferTextSubject(
  key: TransferTextKey,
): { readonly species: SpeciesId } | { readonly environment: EnvironmentId } | null {
  if (key.startsWith('plural.')) {
    return { species: key.slice('plural.'.length) as SpeciesId };
  }
  if (key.startsWith('environment.')) {
    return { environment: key.slice('environment.'.length) as EnvironmentId };
  }
  return null;
}

const FRENCH_PHRASES = frenchOf<TransferPhraseKey>(TRANSFER_TEXTS);

const FRENCH: DescribedTranslate<TransferTextKey> = (key, params) => {
  const subject = transferTextSubject(key);
  if (subject === null) {
    return FRENCH_PHRASES(key as TransferPhraseKey, params);
  }
  return 'species' in subject
    ? SPECIES_LABELS[subject.species].plural
    : environmentById(subject.environment).name;
};

/** Texte français de `text`, celui de `transferMessage`. */
export function frenchTransferText(text: TransferText): string {
  return composeTransferText(text, FRENCH);
}
