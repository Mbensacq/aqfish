import type { MessageKey } from '../i18n/catalog-fr';

/**
 * Textes du module intégrable (#918) : clés du catalogue de traduction (#1030, ADR 0212).
 * Format « cartel » de `docs/INTERFACE.md` : ce qui se passe, et pourquoi.
 */
export const EMBED_TEXTS = {
  documentTitle: 'embed.documentTitle',
  tagline: 'embed.tagline',
  openFull: 'embed.openFull',
  openFullHint: 'embed.openFullHint',
  privacy: 'embed.privacy',
  licence: 'embed.licence',
} as const satisfies Readonly<Record<string, MessageKey>>;

/** Nom du projet, affiché tel quel dans toutes les langues. */
export const EMBED_BRAND = 'aqfish';
