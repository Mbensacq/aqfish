import { PROJECT_DOCUMENTATION } from '../../sim/species-sheet';

/**
 * Sources cliquables (issue #922, `docs/EDITION-GRAND-PUBLIC.md` § 9) : le texte d'un statut
 * de sourçage (« Source : … » ou « Approximation de jeu », `statusText`) découpé en morceaux,
 * dont les adresses web et la « documentation du projet » deviennent des liens. Module sans
 * Angular, testé seul.
 */

/** Dossier de la documentation du projet, où vivent les références (`docs/ESPECES.md`…). */
export const PROJECT_DOCUMENTATION_URL = 'https://github.com/Mbensacq/aqfish/tree/main/docs';

/** Morceau d'un texte de source : texte simple (`href` nul) ou lien. */
export interface SourceSegment {
  readonly text: string;
  readonly href: string | null;
}

/** Texte du statut d'une valeur choisie pour le jeu, sans source consultable. */
export const APPROXIMATION_TEXT = 'Approximation de jeu';

/** Préfixe du statut d'une valeur sourcée. */
export const SOURCE_PREFIX = 'Source : ';

/** Adresse web, ou mention de la documentation du projet. */
const LINKABLE = new RegExp(`https?://[^\\s)]+|${PROJECT_DOCUMENTATION}`, 'g');

/** Ponctuation qui termine une phrase plutôt qu'une adresse. */
const TRAILING_PUNCTUATION = /[.,;:]+$/;

function plain(text: string): SourceSegment {
  return { text, href: null };
}

/**
 * Découpe `text` en morceaux : chaque adresse web (sans la ponctuation qui la suit) et chaque
 * « documentation du projet » sont des liens, le reste du texte simple. Les morceaux mis bout à
 * bout redonnent `text` tel quel ; aucun morceau n'est vide.
 */
export function sourceSegments(text: string): readonly SourceSegment[] {
  const segments: SourceSegment[] = [];
  let from = 0;
  for (const match of text.matchAll(LINKABLE)) {
    const raw = match[0];
    const link = raw === PROJECT_DOCUMENTATION ? raw : raw.replace(TRAILING_PUNCTUATION, '');
    if (match.index > from) {
      segments.push(plain(text.slice(from, match.index)));
    }
    const href = link === PROJECT_DOCUMENTATION ? PROJECT_DOCUMENTATION_URL : link;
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
