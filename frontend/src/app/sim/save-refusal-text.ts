import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';
import { problemList, SAVE_PROBLEM_TEXTS, type SaveProblem } from './save-problem-text';

/**
 * Raisons des refus d'une sauvegarde de la pièce et d'un lien partagé (#1055, ADR 0212) :
 * `sim/room-save.ts` (texte, taille, JSON, format, version) et `sim/share-link.ts` (fragment,
 * codage, contenu, plafond). Chaque raison est décrite par une clé de `SAVE_REFUSAL_TEXTS` et
 * ses valeurs ; la simulation en compose son français (`error`), l'interface la même raison
 * dans sa langue (clé `refusalText.<clé>` de son catalogue). Les diagnostics d'un champ précis
 * d'un fichier retouché à la main (`nextTankId doit être…`, `placement.x…`) sont décrits par
 * `sim/save-problem-text.ts` (#1081), mêmes clés `refusalText.<clé>` : `problemsRefusal`.
 */
export const SAVE_REFUSAL_TEXTS = {
  empty: 'vide',
  'save.notText': 'la sauvegarde doit être un texte',
  'save.tooLarge': 'fichier trop volumineux ({size} Kio, {max} Kio au plus)',
  'save.invalidJson': 'ce n’est pas un fichier JSON valide',
  'save.unreadable': 'sauvegarde illisible',
  'save.notObject': 'la sauvegarde doit être un objet JSON',
  'save.notAqfish': 'ce fichier n’est pas une sauvegarde aqfish',
  'save.unknownVersion':
    'version de sauvegarde inconnue ({schema}, version {v1}, {v2} ou {v3} attendue)',
  'share.unreadable': 'lien de partage illisible',
  'share.tooLong': 'lien trop long ({length} caractères, {max} au plus)',
  'share.noAquarium': 'ce lien ne contient pas d’aquarium partagé',
  'share.unknownVersion':
    'version de lien inconnue ({version}, version {expected} attendue) : mettez l’application à jour',
  'share.malformed': 'lien de partage tronqué ou mal formé',
  'share.unknownCodec': 'codage de lien inconnu ({codec})',
  'share.noData': 'lien de partage tronqué (aucune donnée)',
  'share.badCharacters': 'lien de partage corrompu (caractères invalides)',
  'share.tooLarge': 'contenu trop volumineux ({max} Kio au plus)',
  'share.invalidJson': 'lien corrompu (contenu JSON invalide)',
  'share.notAqfish': 'ce lien ne contient pas d’aquarium aqfish',
  'share.unknownContentVersion':
    'version de contenu inconnue (version {expected} attendue) : mettez l’application à jour',
  'share.oneTank': 'un lien ne partage qu’un seul bac',
  'share.tooManyAnimals': 'trop d’animaux ({animals}, {max} au plus)',
  'share.unreadableText': 'lien corrompu (texte illisible)',
} as const;

/** Clé d'une raison de refus ou d'un problème de champ (`sim/save-problem-text.ts`). */
export type SaveRefusalKey = keyof typeof SAVE_REFUSAL_TEXTS | keyof typeof SAVE_PROBLEM_TEXTS;

/** Raison de refus décrite par sa clé et ses valeurs. */
export type SaveRefusalText = DescribedText<SaveRefusalKey>;

/**
 * Refus d'une sauvegarde ou d'un lien : la raison en français (`error`) et, si elle est
 * décrite, sa description (`texts`) ; un diagnostic de champ n'en a pas.
 */
export interface SaveRefusal {
  readonly ok: false;
  readonly error: string;
  readonly texts?: SaveRefusalText;
}

/** Refus dont la raison est décrite. */
export type DescribedRefusal = SaveRefusal & { readonly texts: SaveRefusalText };

/** Raison décrite par `key` et `params`. */
export function saveRefusalText(
  key: SaveRefusalKey,
  params?: Readonly<Record<string, DescribedValue<SaveRefusalKey>>>,
): SaveRefusalText {
  return describedText(key, params);
}

/** Valeur courte d'un fragment (8 caractères au plus), ou « vide » décrit. */
export function shortValue(value: string): DescribedValue<SaveRefusalKey> {
  return value.slice(0, 8) || saveRefusalText('empty');
}

/** Compose `text` avec `translate` (clé et valeurs déjà composées). */
export function composeSaveRefusal(
  text: SaveRefusalText,
  translate: DescribedTranslate<SaveRefusalKey>,
): string {
  return composeDescribed(text, translate);
}

const FRENCH = frenchOf<SaveRefusalKey>({ ...SAVE_REFUSAL_TEXTS, ...SAVE_PROBLEM_TEXTS });

/** Refus décrit par `key` et `params`, raison française composée. */
export function describedRefusal(
  key: SaveRefusalKey,
  params?: Readonly<Record<string, DescribedValue<SaveRefusalKey>>>,
): DescribedRefusal {
  const texts = saveRefusalText(key, params);
  return { ok: false, error: composeSaveRefusal(texts, FRENCH), texts };
}

/**
 * Refus listant `problems` (au moins un) : les cinq premiers, joints en français dans `error`,
 * et leur description (`problemList`).
 */
export function problemsRefusal(problems: readonly SaveProblem[]): DescribedRefusal {
  const texts = problemList(problems);
  return { ok: false, error: composeSaveRefusal(texts, FRENCH), texts };
}
