import type { FieldStatus } from './sheet-field';

/**
 * Références des statuts de sourçage telles qu'affichées (#302, #922) et documents du dépôt
 * qu'elles citent (#993). Séparé de `sim/species-sheet.ts` (fichier en exception de taille).
 */

/** Documentation du projet, telle que nommée à l'écran. */
export const PROJECT_DOCUMENTATION = 'documentation du projet';

/** Chemin d'un document du dépôt (`docs/SOINS.md`), suivi de ses paragraphes éventuels. */
const REPOSITORY_DOCUMENT = /docs\/[A-Za-z0-9_-]+\.md(?:\s*§\s*[\d.]+(?:\s*et\s*§\s*[\d.]+)*)?/g;

/** Chemin seul du document, sans ses paragraphes. */
const DOCUMENT_PATH = /^docs\/[A-Za-z0-9_-]+\.md/;

/**
 * Référence telle qu'affichée au joueur (#302) : les chemins de documents du dépôt
 * (`docs/SOINS.md § 2 et § 14`) deviennent « documentation du projet » ; la publication
 * citée entre parenthèses est gardée. La référence complète reste dans les données, pour la
 * traçabilité et les tests.
 */
export function publicReference(reference: string): string {
  return reference
    .replace(/\(via docs\//g, '(via la docs/')
    .replace(REPOSITORY_DOCUMENT, PROJECT_DOCUMENTATION);
}

/**
 * Documents du dépôt cités par `reference` (`docs/SOINS.md`…), dans l'ordre du texte et sans
 * leurs paragraphes : le n-ième correspond à la n-ième « documentation du projet » de
 * `publicReference(reference)` (#993). Ils servent de cible aux liens, jamais de texte affiché.
 */
export function referenceDocuments(reference: string): readonly string[] {
  return Object.freeze(
    [...reference.matchAll(REPOSITORY_DOCUMENT)].map((match) => {
      const path = DOCUMENT_PATH.exec(match[0]);
      return path === null ? match[0] : path[0];
    }),
  );
}

/**
 * Aucun document cité : tableau vide figé, partagé par tous les statuts sans document
 * (approximation de jeu, simulation, seuils du jeu ; #995).
 */
export const NO_DOCUMENTS: readonly string[] = Object.freeze([]);

/** Documents du dépôt cités par un statut ; aucun pour une approximation de jeu. */
export function statusDocuments(status: FieldStatus): readonly string[] {
  return status.kind === 'source' ? referenceDocuments(status.reference) : NO_DOCUMENTS;
}

/** Texte du statut d'un champ, affiché en petit sous la valeur. */
export function statusText(status: FieldStatus): string {
  return status.kind === 'source'
    ? `Source : ${publicReference(status.reference)}`
    : 'Approximation de jeu';
}

/** Statut affiché d'une valeur : son texte et les documents du dépôt qu'il cite (#993). */
export interface StatusView {
  readonly status: string;
  /** Documents du dépôt cités par le statut, cibles de ses liens, jamais affichés (#302). */
  readonly documents: readonly string[];
}

/** Statut affiché de `status` : texte (`statusText`) et documents cités (`statusDocuments`). */
export function statusView(status: FieldStatus): StatusView {
  return { status: statusText(status), documents: statusDocuments(status) };
}
