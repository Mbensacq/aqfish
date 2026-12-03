/**
 * Ligne du verdict « avant d'acheter » (ADR 0206, ADR 0209) : types et fabrique, partagés par
 * le verdict (`sim/purchase-verdict.ts`), l'entretien (`sim/purchase-care.ts`) et les trois mois
 * en accéléré (`sim/purchase-forecast-lines.ts`). Aucune règle ici.
 */

/** Niveau d'une ligne ; `information` (taille, durée de vie…) ne pèse pas sur le verdict. */
export type PurchaseLevel = 'favorable' | 'precautions' | 'defavorable' | 'information';

/** Sujet d'une ligne. */
export type PurchaseTopic =
  | 'capacite'
  | 'volume-minimal'
  | 'milieu'
  | 'groupe'
  | 'compatibilite'
  | 'plante'
  | 'taille'
  | 'duree-de-vie'
  | 'difficulte'
  | 'entretien'
  | 'materiel'
  | 'cycle-azote'
  | 'eau'
  | 'sante'
  | 'algues';

/** Une ligne du verdict. */
export interface PurchaseLine {
  readonly topic: PurchaseTopic;
  readonly level: PurchaseLevel;
  /** De quoi parle la ligne : « Bac », « néon », « néon et crevette », « Anubias nain ». */
  readonly subject: string;
  /** Raison lisible, chiffrée. */
  readonly text: string;
  /** Source lisible, ou « approximation de jeu ». */
  readonly source: string;
}

/** Niveau d'ensemble : le pire niveau des lignes, hors information. */
export type PurchaseOverall = Exclude<PurchaseLevel, 'information'>;

/** Mention des données sans source consultable. */
export const GAME_APPROXIMATION_LABEL = 'approximation de jeu';

const LEVEL_RANK: Readonly<Record<PurchaseOverall, number>> = {
  favorable: 0,
  precautions: 1,
  defavorable: 2,
};

/** Ligne figée. */
export function purchaseLine(
  topic: PurchaseTopic,
  level: PurchaseLevel,
  subject: string,
  text: string,
  source: string,
): PurchaseLine {
  return Object.freeze({ topic, level, subject, text, source });
}

/** Pire niveau de `lines` hors information ; favorable sans ligne. */
export function worstLevel(lines: readonly PurchaseLine[]): PurchaseOverall {
  let level: PurchaseOverall = 'favorable';
  for (const { level: own } of lines) {
    if (own !== 'information' && LEVEL_RANK[own] > LEVEL_RANK[level]) {
      level = own;
    }
  }
  return level;
}
