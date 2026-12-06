import { GAME_SIMPLIFICATION } from '../../sim/beginner-help';
import { PROJECT_DOCUMENTATION } from '../../sim/species-sheet';
import { EN } from '../i18n/catalog-en';

/**
 * Sources cliquables (issue #922, `docs/EDITION-GRAND-PUBLIC.md` § 9) : le texte d'un statut
 * de sourçage (« Source : … » ou « Approximation de jeu », `statusText`) découpé en morceaux,
 * dont les adresses web et la « documentation du projet » deviennent des liens. Module sans
 * Angular, testé seul.
 */

/** Dossier de la documentation du projet, où vivent les références (`docs/ESPECES.md`…). */
export const PROJECT_DOCUMENTATION_URL = 'https://github.com/Mbensacq/aqfish/tree/main/docs';

/** Chemin d'un document du dépôt, seul accepté comme cible d'un lien (#993). */
const DOCUMENT_PATH = /^docs\/[A-Za-z0-9_-]+\.md$/;

/**
 * Adresse d'un document du dépôt (`docs/SOINS.md`, #993), ou du dossier de la documentation
 * si `path` manque ou n'est pas un chemin de document.
 */
export function projectDocumentUrl(path: string | undefined): string {
  return path !== undefined && DOCUMENT_PATH.test(path)
    ? `https://github.com/Mbensacq/aqfish/blob/main/${path}`
    : PROJECT_DOCUMENTATION_URL;
}

/** Morceau d'un texte de source : texte simple (`href` nul) ou lien. */
export interface SourceSegment {
  readonly text: string;
  readonly href: string | null;
}

/**
 * Texte du statut d'une valeur choisie pour le jeu, sans source consultable : celui que compose
 * `sim/` (encore en français, #1028), reconnu tel quel.
 */
export const APPROXIMATION_TEXT = GAME_SIMPLIFICATION;

/** Préfixe du statut d'une valeur sourcée. */
export const SOURCE_PREFIX = 'Source : ';

/**
 * Mentions de la documentation du projet, mises en lien : celle de `sim/` (français) et ses
 * traductions (`sourceText.projectDocumentation`, guides du wiki traduits, #1046).
 */
const DOCUMENTATION_MENTIONS: ReadonlySet<string> = new Set([
  PROJECT_DOCUMENTATION,
  EN['sourceText.projectDocumentation'],
]);

/** Adresse web, ou mention de la documentation du projet. */
const LINKABLE = new RegExp(`https?://[^\\s)]+|${[...DOCUMENTATION_MENTIONS].join('|')}`, 'g');

/** Ponctuation qui termine une phrase plutôt qu'une adresse. */
const TRAILING_PUNCTUATION = /[.,;:]+$/;

function plain(text: string): SourceSegment {
  return { text, href: null };
}

/**
 * Découpe `text` en morceaux : chaque adresse web (sans la ponctuation qui la suit) et chaque
 * « documentation du projet » sont des liens, le reste du texte simple. La n-ième
 * « documentation du projet » mène au n-ième document de `documents` (`docs/SOINS.md`, #993),
 * à défaut au dossier de la documentation. Les morceaux mis bout à bout redonnent `text` tel
 * quel ; aucun morceau n'est vide.
 */
export function sourceSegments(
  text: string,
  documents: readonly string[] = [],
): readonly SourceSegment[] {
  const segments: SourceSegment[] = [];
  let from = 0;
  let cited = 0;
  for (const match of text.matchAll(LINKABLE)) {
    const raw = match[0];
    const mention = DOCUMENTATION_MENTIONS.has(raw);
    const link = mention ? raw : raw.replace(TRAILING_PUNCTUATION, '');
    if (match.index > from) {
      segments.push(plain(text.slice(from, match.index)));
    }
    const href = mention ? projectDocumentUrl(documents[cited++]) : link;
    segments.push({ text: link, href });
    from = match.index + link.length;
  }
  if (from < text.length) {
    segments.push(plain(text.slice(from)));
  }
  return segments;
}

/**
 * Vrai si `text` est un statut de sourçage montrable : il commence par « Approximation de
 * jeu », ou par « Source : » suivi d'une référence non vide. Sert au test qui parcourt tout le
 * catalogue (#922).
 */
export function isSourcingStatus(text: string): boolean {
  if (text.startsWith(APPROXIMATION_TEXT)) {
    return true;
  }
  return text.startsWith(SOURCE_PREFIX) && text.slice(SOURCE_PREFIX.length).trim() !== '';
}
