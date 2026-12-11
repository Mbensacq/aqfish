import { composeDescribed, describedText, frenchOf, type DescribedText } from './described-text';
import { frenchGestureText, type TreatmentGestureText } from './treatment-gesture-text';

/**
 * Messages de la quarantaine (#1113, ADR 0212) : soin et amorce d'un bac posé (`treatTank`,
 * `doseTankStarter` de `sim/quarantine.ts`), rappel d'acclimatation au retour d'un animal et
 * durée conseillée, et nom par défaut du bac de quarantaine (#1123). Chaque message est décrit par une clé de `QUARANTINE_TEXTS` et ses valeurs ;
 * la simulation en compose son français, l'interface le même message dans sa langue (clé
 * `quarantineText.<clé>` de son catalogue). Le nom d'un bac, choisi par le joueur, est inséré
 * tel quel ; le message d'un geste (`{message}`) est composé à part, depuis ses `texts`.
 */
export const QUARANTINE_TEXTS = {
  tankName: 'Quarantaine',
  unknownTank: 'Bac introuvable',
  unknownTreatment: 'Traitement inconnu',
  decor: '« {name} » est en mode décor : pas de soins',
  tankMessage: '« {name} » : {message}',
  acclimation: 'Acclimatation : mélangez lentement les deux eaux plutôt que de le verser d’un coup',
  duration:
    'Durée conseillée : 30 jours, 4 à 6 semaines pour les koïs (UC Davis ; Colombie-Britannique ; Merck). Dans le jeu, le temps est compressé : l’animal revient quand vous le décidez (approximation de jeu).',
} as const;

/** Clé d'un message de la quarantaine. */
export type QuarantineKey = keyof typeof QUARANTINE_TEXTS;

/** Message de la quarantaine décrit par sa clé et ses valeurs. */
export type QuarantineText = DescribedText<QuarantineKey>;

/**
 * Refus d'un soin ou d'une amorce dans un bac posé, décrit : refus propre à la quarantaine
 * (bac inconnu, traitement inconnu, mode décor) ou refus du geste lui-même (`texts` du geste).
 */
export type TankCareRefusal =
  { readonly quarantine: QuarantineText } | { readonly gesture: TreatmentGestureText };

/** Message décrit par `key` et `params` (valeurs déjà composées : nom du bac, message). */
export function quarantineText(
  key: QuarantineKey,
  params?: Readonly<Record<string, string | number>>,
): QuarantineText {
  return describedText(key, params);
}

const FRENCH = frenchOf<QuarantineKey>(QUARANTINE_TEXTS);

/** Texte français de `text`. */
export function frenchQuarantineText(text: QuarantineText): string {
  return composeDescribed(text, FRENCH);
}

/** Texte français d'un refus décrit. */
export function frenchTankCareRefusal(refusal: TankCareRefusal): string {
  return 'quarantine' in refusal
    ? frenchQuarantineText(refusal.quarantine)
    : frenchGestureText(refusal.gesture);
}
