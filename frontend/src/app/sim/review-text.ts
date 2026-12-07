import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';

/**
 * Textes du bilan du bac (#1052, ADR 0212) : chaque titre, mesure ou action d'un point du bilan
 * (`sim/bilan.ts`) est décrit par une clé de `REVIEW_TEXTS` et ses valeurs. La simulation en
 * compose son français ; l'interface compose le même texte dans sa langue (clé
 * `review.<clé>` de son catalogue). Une variante de phrase ou un accord est une clé entière.
 */
export const REVIEW_TEXTS = {
  invalid: 'mesure invalide (état de l’eau abîmé)',
  changeWater: 'Changer l’eau ({percent} % renouvelés)',
  'join.semicolon': '{first} ; {second}',
  'density.title': 'Trop d’animaux pour ce bac',
  'density.measure':
    '{animals} animaux dans {liters} L : {share} % de ce que le filtre peut traiter',
  'density.action': 'Retirer des animaux (Réglages, Population) ou choisir un bac plus grand',
  'ammonia.name': 'Ammoniaque',
  'ammonia.title': 'Ammoniaque trop présente',
  'ammonia.why': 'déchets toxiques que le filtre n’arrive pas à transformer',
  'nitrite.name': 'Nitrites',
  'nitrite.title': 'Nitrites trop présents',
  'nitrite.why': 'composé toxique, étape intermédiaire du travail du filtre',
  'nitrate.name': 'Nitrates',
  'nitrate.title': 'Nitrates accumulés',
  'nitrate.why': 'résidu du filtre, que seuls les changements d’eau retirent',
  'nitrogen.measure': '{name} à {value} mg/L (à garder sous {limit} mg/L) : {why}',
  'nitrogen.action': '{changeWater} et nourrir moins pendant quelques jours',
  'feeding.hungry': 'Animaux affamés',
  'feeding.hungryMeasure': 'Faim moyenne à {percent} %',
  'feeding.giveFood': 'Donner des granulés, un peu à la fois',
  'feeding.tooMuch': 'Trop de nourriture',
  'feeding.wait': 'Attendre que les granulés soient mangés',
  'feeding.pellets': '{count} granulés non mangés dans l’eau',
  'feeding.pelletsHunger': '{count} granulés non mangés dans l’eau, faim moyenne à {percent} %',
  'feeding.waitExcess':
    'Attendre que les granulés soient mangés : l’excès pollue l’eau (sous {percent} % de faim, les animaux n’ont pas besoin d’être nourris)',
  'compatibility.title': 'Espèces mal assorties',
  'compatibility.pair': '{first} et {second} ({reason})',
  'compatibility.measure.one': '{count} mélange à risque : {pairs}',
  'compatibility.measure.many': '{count} mélanges à risque : {pairs}',
  'compatibility.action': 'Retirer l’une des espèces : Réglages, Population',
  'hardness.title': 'Dureté de l’eau mal adaptée',
  'hardness.water': '{label} (minéraux dissous) à {value}',
  'hardness.range': '{species} : {range}',
  'hardness.rangeShort': '{species} ({range})',
  'hardness.measure.one': '{water}, {range}',
  'hardness.measure.many': '{water}, {count} espèces hors plage : {ranges}',
  'hardness.action': 'Choisir des espèces adaptées à cette eau (Réglages, Population)',
  'temperature.title': 'Température à corriger',
  'temperature.measure': 'Eau à {value} °C pour {expected} °C attendus',
  'temperature.action': 'Régler le chauffage (Réglages, Eau et matériel)',
  'fry.title': 'Alevins sans refuge suffisant',
  'fry.measure.one':
    '{sheltered} alevin sur {fry} à l’abri des plantes : il faut environ {cover} cm² de feuillage à moins de {radius} cm d’un alevin pour le cacher des adultes (approximation de jeu)',
  'fry.measure.many':
    '{sheltered} alevins sur {fry} à l’abri des plantes : il faut environ {cover} cm² de feuillage à moins de {radius} cm d’un alevin pour le cacher des adultes (approximation de jeu)',
  'fry.action':
    'Planter des touffes denses près des alevins ou laisser pousser les plantes (Réglages, Décor)',
} as const;

/** Clé d'un texte du bilan. */
export type ReviewTextKey = keyof typeof REVIEW_TEXTS;

/** Texte du bilan décrit : une clé et ses valeurs. */
export type ReviewText = DescribedText<ReviewTextKey>;

/** Titre, mesure et action d'un point du bilan, décrits. */
export interface ReviewTexts {
  readonly title: ReviewText;
  readonly measure: ReviewText;
  readonly action: ReviewText;
}

/** Composition d'un texte du bilan dans une langue. */
export type ReviewTextTranslate = DescribedTranslate<ReviewTextKey>;

/** Composition française de référence. */
export const FRENCH_REVIEW_TEXT: ReviewTextTranslate = frenchOf(REVIEW_TEXTS);

/** Texte du bilan décrit par `key` et `params`. */
export function reviewText(
  key: ReviewTextKey,
  params?: Readonly<Record<string, DescribedValue<ReviewTextKey>>>,
): ReviewText {
  return describedText(key, params);
}

/** Compose `text` avec `translate`, en français par défaut. */
export function composeReviewText(
  text: ReviewText,
  translate: ReviewTextTranslate = FRENCH_REVIEW_TEXT,
): string {
  return composeDescribed(text, translate);
}

/** Textes liés deux à deux par « ; » ; une liste vide donne `null`. */
export function joinReviewTexts(texts: readonly ReviewText[]): ReviewText | null {
  return texts.reduce<ReviewText | null>(
    (first, second) => (first === null ? second : reviewText('join.semicolon', { first, second })),
    null,
  );
}
