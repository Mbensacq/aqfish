import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
} from './described-text';

/**
 * Textes de la séance d'entretien guidée (#1054, ADR 0212) : titre et « pourquoi » de chaque
 * étape (`sim/care-session.ts`), consignes des vitres, du siphon, de l'eau neuve et de la taille,
 * avertissements de l'eau neuve (`sim/siphon.ts`). Chaque consigne est décrite par une clé de
 * `CARE_TEXTS` et ses valeurs ; la simulation en compose son français, l'interface le même texte
 * dans sa langue (clé `careText.<clé>` de son catalogue). Un accord est une clé entière.
 */
export const CARE_TEXTS = {
  'step.vitres.title': 'Les vitres',
  'step.vitres.why':
    'Des vitres propres laissent passer la lumière et montrent mieux les poissons.',
  'step.siphon.title': 'Le siphon',
  'step.siphon.why': 'Aspirer les restes sur le sol évite qu’ils pourrissent et salissent l’eau.',
  'step.filtre.title': 'Le filtre',
  'step.filtre.why':
    'Un filtre rincé dans l’eau du bac garde ses bonnes bactéries et filtre mieux.',
  'step.eau.title': 'L’eau neuve',
  'step.eau.why': 'Remplacer un peu d’eau fait baisser les nitrates qui s’accumulent.',
  'step.taille.title': 'La taille',
  'step.taille.why':
    'Couper les feuilles abîmées et les tiges trop hautes limite les déchets qui chargent l’eau en nitrates.',
  'step.bilan.title': 'Le bilan',
  'step.bilan.why': 'Voici ce qui a été fait pendant cette séance.',
  'glass.clean': 'Les vitres sont propres : rien à racler.',
  'glass.one': 'Passez la raclette sur la tache verte qui reste.',
  'glass.many': 'Passez la raclette sur les vitres : {count} taches vertes.',
  'prune.start': 'Cliquez ou touchez une tige trop haute pour la couper.',
  'prune.none': 'Aucune tige ne dépasse : rien à tailler pour l’instant, passez l’étape.',
  'prune.one':
    'Une coupe : la partie coupée tombe et se décompose. Coupez-en une autre ou terminez.',
  'prune.many':
    '{count} coupes : chaque partie coupée tombe et se décompose. Coupez-en une autre ou terminez.',
  'siphon.start': 'Promenez le tuyau sur le sol : il aspire les restes et un peu d’eau.',
  'siphon.tooMuch':
    '{percent} % de l’eau retirée : c’est trop, au-delà de 50 % le changement choque les poissons.',
  'siphon.ok': '{percent} % de l’eau retirée (25 à 50 % conseillés).',
  'fresh.chlorine': 'Sans conditionneur, le chlore du robinet passe dans le bac.',
  'fresh.colder': 'Eau plus froide que le bac de {degrees} °C : un choc pour les poissons.',
  'fresh.warmer': 'Eau plus chaude que le bac de {degrees} °C : un choc pour les poissons.',
  'fresh.none': 'Aucune eau retirée : rien à remplacer, passez cette étape.',
  'fresh.full': 'Le bac est plein : l’eau retirée est remplacée.',
  'fresh.pour': 'Versez l’eau neuve au seau : {poured} % sur {siphoned} %.',
  'filter.hint': 'Bactéries du filtre : {percent} %. Où rincer l’éponge\u00a0?',
  'filter.sponge.clean': 'Avant : éponge propre.',
  'filter.sponge.dirty': 'Avant : éponge encrassée à {percent} %.',
  'filter.sponge.after': 'Après le rinçage : éponge propre (0 %).',
  'rinse.bac.label': 'Dans l’eau du bac',
  'rinse.bac.why':
    'L’eau du bac n’a pas de chlore : l’éponge est propre et garde ses bonnes bactéries.',
  'rinse.robinet.label': 'À l’eau du robinet',
  'rinse.robinet.why':
    'Le chlore du robinet tue une partie des bonnes bactéries : le filtre devra se repeupler, et l’ammoniaque montera les jours suivants.',
} as const;

/** Clé d'un texte de la séance. */
export type CareTextKey = keyof typeof CARE_TEXTS;

/** Texte de la séance décrit par sa clé et ses valeurs. */
export type CareText = DescribedText<CareTextKey>;

/** Texte décrit par `key` et `params`. */
export function careText(
  key: CareTextKey,
  params?: Readonly<Record<string, string | number>>,
): CareText {
  return describedText(key, params);
}

/** Compose `text` avec `translate` (clé et valeurs déjà composées). */
export function composeCareText(
  text: CareText,
  translate: DescribedTranslate<CareTextKey>,
): string {
  return composeDescribed(text, translate);
}

const FRENCH = frenchOf(CARE_TEXTS);

/** Texte français de `text`. */
export function frenchCareText(text: CareText): string {
  return composeCareText(text, FRENCH);
}
