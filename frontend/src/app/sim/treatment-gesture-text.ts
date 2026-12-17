import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';
import { CARE_PRODUCT_TEXTS } from './care-product-text';
import { DROPSY_WRONG_TREATMENT } from './dropsy';
import { FUNGUS_WRONG_TREATMENT } from './fungus';
import { SPECIES_LABELS } from './species-catalog';
import type { SpeciesId } from './species';

/**
 * Messages des gestes de soin contre les points blancs (#1082, ADR 0212) : refus, dose acceptée
 * et mises en garde de `applyTreatmentInPlace` (`sim/treatment.ts`) ; puis ceux des autres
 * produits du panneau « Soins » (#1102, `CARE_PRODUCT_TEXTS` de `sim/care-product-text.ts`).
 * Chaque message est décrit
 * par une clé de `TREATMENT_GESTURE_TEXTS` et ses valeurs ; la simulation en compose son
 * français (`message`, `warning`), l'interface le même message dans sa langue (clé
 * `treatmentGesture.<clé>` de son catalogue). Les nombres à virgule sont insérés tels quels ;
 * les espèces sont décrites par leur pluriel (`plural.<espèce>`), que l'interface lit dans
 * `careText.plural.<espèce>`.
 */
export const TREATMENT_GESTURE_TEXTS = {
  sentences: '{first} {second}',
  list: '{first}, {second}',
  'who.amphibians': 'les amphibiens (peau qui absorbe les produits)',
  'who.invertebrates': 'les invertébrés',
  'who.both': '{first} et {second}',
  'toxic.sel':
    'Sel refusé : toxique pour {who} ; présents : {species}. Traiter les poissons à part ; voir la page « Produits et traitements » du wiki.',
  'toxic.medicament':
    'Médicament refusé : toxique pour {who} ; présents : {species}. Traiter les poissons à part ; voir la page « Produits et traitements » du wiki.',
  invalidDose: 'Dose invalide : une quantité positive est attendue.',
  noPatient:
    'Aucun animal malade : pas de traitement à donner (un produit inutile use les poissons).',
  'finRot.medicament':
    "Médicament refusé : il ne soigne pas les nageoires effilochées ; la cause est l'eau. Changer une partie de l'eau.",
  'finRot.sel':
    "Sel refusé : il ne soigne pas les nageoires effilochées ; la cause est l'eau. Changer une partie de l'eau.",
  'finRot.chaleur':
    "Chaleur refusée : elle ne soigne pas les nageoires effilochées ; la cause est l'eau. Changer une partie de l'eau.",
  'salt.overdose':
    'Surdosage refusé : {salt} g/L dépasseraient les 5 g/L du traitement (Merck) ; voir la page « Produits et traitements » du wiki.',
  'salt.dose': 'Sel : {salt} g/L.',
  'salt.tooLittle': 'Il en faut 5 g/L pour agir.',
  'salt.tooCold': "Le sel n'agit qu'à 24 °C au moins (Merck).",
  'salt.sensitive':
    'Prudence : {species} tolèrent mal le sel (tétras : UF/IFAS ; autres : non vérifié).',
  'medication.overdose':
    'Surdosage refusé : la dose précédente agit encore ({current} dose) ; redoser le lendemain au plus tôt, tous les deux jours (notice).',
  'medication.added':
    "Dose ajoutée ({medication} dans l'eau) : redoser tous les deux jours, jusqu'à la fin.",
  'heat.ceiling': "Chaleur refusée : au-delà, l'eau sortirait de la plage tolérée.",
  'heat.ceiling.species':
    "Chaleur refusée : au-delà, l'eau sortirait de la plage tolérée ({species} : {ceiling} °C).",
  'heat.tooFast':
    "Chaleur refusée : attendre que l'eau rejoigne {target} °C ; un changement brusque stresse les poissons.",
  'heat.set':
    'Chauffage : {set} °C. Plus chaud, le cycle du parasite raccourcit, donc le traitement.',
  'heat.reached': 'Plafond atteint.',
  'heat.reached.species': 'Plafond atteint ({species} : {ceiling} °C).',
  'warning.velvet':
    'Velours : le sel et la chaleur ne le soignent pas ; seul le médicament le fait reculer (approximation de jeu).',
  'warning.fungus': FUNGUS_WRONG_TREATMENT,
  'warning.dropsy': DROPSY_WRONG_TREATMENT,
  ...CARE_PRODUCT_TEXTS,
} as const;

/** Clé d'un message d'un geste de soin (hors pluriels d'espèces). */
export type TreatmentGesturePhraseKey = keyof typeof TREATMENT_GESTURE_TEXTS;

/** Clé d'un message d'un geste de soin, pluriel d'une espèce compris. */
export type TreatmentGestureKey = TreatmentGesturePhraseKey | `plural.${SpeciesId}`;

/** Message d'un geste de soin décrit par sa clé et ses valeurs. */
export type TreatmentGestureText = DescribedText<TreatmentGestureKey>;

/** Valeur insérée dans un message d'un geste de soin. */
export type TreatmentGestureValue = DescribedValue<TreatmentGestureKey>;

/** Message décrit par `key` et `params`. */
export function gestureText(
  key: TreatmentGestureKey,
  params?: Readonly<Record<string, TreatmentGestureValue>>,
): TreatmentGestureText {
  return describedText(key, params);
}

/** `texts` (au moins un) joints deux à deux par la clé `join`, de gauche à droite. */
export function joinedGestureTexts(
  join: 'sentences' | 'list' | 'who.both',
  texts: readonly TreatmentGestureText[],
): TreatmentGestureText {
  const [first, ...rest] = texts;
  if (first === undefined) {
    throw new RangeError('au moins un texte à joindre');
  }
  return rest.reduce((left, right) => gestureText(join, { first: left, second: right }), first);
}

/** Pluriels des espèces `ids` (doublons retirés), séparés par des virgules ; au moins une. */
export function speciesListText(ids: Iterable<SpeciesId>): TreatmentGestureText {
  return joinedGestureTexts(
    'list',
    [...new Set(ids)].map((id) => gestureText(`plural.${id}`)),
  );
}

/** Compose `text` avec `translate` (clé et valeurs déjà composées). */
export function composeGestureText(
  text: TreatmentGestureText,
  translate: DescribedTranslate<TreatmentGestureKey>,
): string {
  return composeDescribed(text, translate);
}

const FRENCH_PHRASES = frenchOf<TreatmentGesturePhraseKey>(TREATMENT_GESTURE_TEXTS);

const PLURAL_PREFIX = 'plural.';

/** Espèce d'une clé de pluriel (`plural.<espèce>`), ou `null` pour une phrase. */
export function gesturePluralSpecies(key: TreatmentGestureKey): SpeciesId | null {
  return key.startsWith(PLURAL_PREFIX) ? (key.slice(PLURAL_PREFIX.length) as SpeciesId) : null;
}

const FRENCH: DescribedTranslate<TreatmentGestureKey> = (key, params) => {
  const species = gesturePluralSpecies(key);
  return species === null
    ? FRENCH_PHRASES(key as TreatmentGesturePhraseKey, params)
    : SPECIES_LABELS[species].plural;
};

/** Texte français de `text`, celui des messages de `sim/treatment.ts`. */
export function frenchGestureText(text: TreatmentGestureText): string {
  return composeGestureText(text, FRENCH);
}
