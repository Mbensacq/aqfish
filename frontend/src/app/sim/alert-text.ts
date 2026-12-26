import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';

/**
 * Textes des alertes du tableau de bord (#1051, ADR 0212) : chaque message, cause ou action
 * d'une alerte est décrit par une clé de `ALERT_TEXTS` et ses valeurs (`AlertText`), dont la
 * simulation compose son texte français ; l'interface compose le même texte dans sa langue
 * (clé `alerts.<clé>` de son catalogue). Une valeur est un nombre, un texte déjà composé (nom
 * d'espèce, nombre à virgule) ou un autre texte décrit, composé à son tour.
 *
 * Les textes sont des **textes de jeu** (`sim/dashboard-alerts.ts`) ; une variante de phrase ou
 * un accord est une clé entière, jamais du code.
 */
export const ALERT_TEXTS = {
  'invalid.cause': 'mesure invalide (état de l’eau abîmé)',
  changeWater: 'Changer l’eau ({percent} % renouvelés)',
  'join.comma': '{first}, {second}',
  'join.semicolon': '{first} ; {second}',
  'animals.one': '{count} animal',
  'animals.many': '{count} animaux',
  'ammonia.message': 'Ammoniaque trop haute',
  'ammonia.cause': 'déchets des animaux et restes de nourriture, filtre encore jeune',
  'ammonia.action': '{changeWater} et nourrir moins',
  'nitrite.message': 'Nitrites trop hauts',
  'nitrite.cause': 'filtre jeune ou trop de poissons',
  'nitrite.action': '{changeWater}, ne pas ajouter d’animaux',
  'nitrate.message': 'Nitrates trop hauts',
  'nitrate.cause': 'eau pas changée depuis longtemps',
  'chlorine.message': 'Chlore dans l’eau',
  'chlorine.cause': 'eau du robinet versée sans conditionneur',
  'chlorine.action': 'Verser du conditionneur : Réglages, Soins et produits',
  'temperature.abnormal': 'Température anormale',
  'temperature.hot': 'Eau trop chaude',
  'temperature.cold': 'Eau trop froide',
  'temperature.heaterHigh': 'chauffage réglé trop haut',
  'temperature.heaterLow': 'chauffage réglé trop bas',
  'temperature.setHeater': 'Régler le chauffage sur {temperature} °C',
  'temperature.warmerThanSeason': 'eau plus chaude que les {temperature} °C de saison',
  'temperature.colderThanSeason': 'eau plus froide que les {temperature} °C de saison',
  'temperature.heaterLowest': 'Régler le chauffage au plus bas ({temperature} °C)',
  'temperature.heaterHighest': 'Régler le chauffage au plus haut ({temperature} °C)',
  'temperature.waitSeason': 'Attendre que l’eau rejoigne la température de saison',
  'ph.impossible': 'pH impossible à tenir',
  'ph.impossibleCause': 'les espèces présentes n’ont aucun pH en commun',
  'ph.removeSpecies': 'Retirer l’une des espèces',
  'ph.abnormal': 'pH anormal',
  'ph.noIdeal': 'pH sans idéal commun',
  'ph.noIdealCause': 'les espèces présentes n’ont pas de pH idéal commun',
  'ph.watch': 'Surveiller les espèces les plus sensibles',
  'ph.slightlyAcid': 'pH un peu acide',
  'ph.slightlyBasic': 'pH un peu basique',
  'ph.acidifying': 'les déchets acidifient l’eau peu à peu',
  'ph.newWaterBasic': 'eau neuve plus basique que l’idéal de ces espèces',
  'ph.planWaterChange': 'Prévoir un changement d’eau',
  'ph.tooAcid': 'pH trop acide',
  'ph.tooBasic': 'pH trop basique',
  'ph.agedWater': 'eau vieillie : les déchets l’acidifient',
  'ph.tooBasicForSpecies': 'eau trop basique pour les espèces présentes',
  'ph.checkSpecies': 'Vérifier le choix des espèces',
  'hunger.starving': 'Animaux affamés',
  'hunger.starvingCause': '{animals} sans repas depuis longtemps',
  'hunger.feed': 'Nourrir : bouton « Nourrir » ou touche G',
  'hunger.hungry': 'Animaux qui ont faim',
  'hunger.hungryCause': 'dernier repas lointain',
  'hunger.feedSoon': 'Nourrir bientôt : bouton « Nourrir » ou touche G',
  'disease.touched.one': '{cause} ; {count} animal touché',
  'disease.touched.many': '{cause} ; {count} animaux touchés',
  'disease.aggravated': '{cause}, dont {count} au stade aggravé',
  'disease.advanced': '{cause}, dont {count} au stade avancé',
  'ich.message': 'Points blancs',
  'ich.cause': 'parasite (Ichthyophthirius) favorisé par une eau instable',
  'ich.action':
    'Traiter plusieurs jours : Réglages, Soins et produits ; garder l’eau stable (température, ammoniaque, nitrites)',
  'finRot.message': 'Nageoires effilochées',
  'finRot.cause':
    'eau trop chargée (ammoniaque ou nitrites) : bactéries de la pourriture des nageoires',
  'finRot.action':
    '{changeWater} et nourrir moins : les nageoires repoussent une fois l’eau propre',
  'velvet.message': 'Velours (voile doré)',
  'velvet.cause': 'parasite (Oodinium) favorisé par le stress, contagieux',
  'velvet.action':
    'Médicament tous les deux jours jusqu’à la disparition du voile : Réglages, Soins et produits ; le sel et la chaleur n’y font rien',
  'fungus.message': 'Champignons (coton blanc)',
  'fungus.cause': 'Saprolegnia sur un animal blessé ou affaibli',
  'fungus.action':
    'Médicament tous les deux jours et eau propre (changer l’eau) jusqu’à la disparition du coton : Réglages, Soins et produits',
  'dropsy.advancedMessage': 'Hydropisie (écailles hérissées)',
  'dropsy.message': 'Hydropisie (ventre gonflé)',
  'dropsy.cause': 'infection interne d’un animal affaibli par une eau mauvaise longtemps',
  'dropsy.advancedAction':
    'Stade avancé, pronostic réservé : isoler en quarantaine, eau propre ; un vétérinaire peut conseiller une euthanasie sans souffrance',
  'dropsy.action':
    'Isoler en quarantaine et garder l’eau propre (changements d’eau) : seul un cas pris tôt guérit, lentement',
  'treatment.message': 'Traitement en cours',
  'treatment.salt': 'sel {dose} g/L',
  'treatment.medication': 'médicament {dose} dose',
  'treatment.both': '{salt} et {medication}',
  'treatment.cause': '{products} ; points blancs en recul',
  'treatment.action': 'Continuer encore {days} j ; un changement d’eau retire une part du produit',
  'treatment.redoseAction':
    'Continuer encore {days} j ; redoser le médicament avant {medication} j ; un changement d’eau retire une part du produit',
  'carbon.message': 'Charbon actif pendant un traitement',
  'carbon.cause': 'le charbon retire le médicament de l’eau',
  'carbon.action': 'Retirer le charbon : Réglages, Soins et produits',
  'health.distress': 'Animaux en détresse',
  'health.sick': 'Animaux malades',
  'health.causes': 'santé usée par : {causes} ; animaux touchés : {count}',
  'health.pastCause': 'gêne passée, santé encore basse ; animaux touchés : {count}',
  'health.fixOthers': 'Corriger les autres alertes : la santé remonte seule ensuite',
  'health.nothing': 'Rien à faire : la santé remonte seule',
  'health.badWater': 'eau mauvaise',
  'health.hunger': 'faim',
  'health.ph': 'pH hors plage',
  'mix.message': 'Mélange déconseillé',
  'mix.pair': '{first} et {second} ({reason})',
  'mix.action': 'Retirer l’une des espèces : Réglages, Population',
  'feeder.message': 'Distributeur vide',
  'feeder.cause': 'les 14 rations ont été distribuées ; plus aucune ne tombe',
  'feeder.action': 'Remplir le distributeur (Entretien) ou nourrir à la main',
  'sponge.message': 'Filtre encrassé',
  'sponge.cause': 'éponge encrassée à {percent} % : moins d’eau passe vers les bonnes bactéries',
  'sponge.action':
    'Rincer l’éponge dans l’eau du bac : Entretien, « Entretenir le bac », étape « Le filtre »',
  'algae.invasive': 'Algues envahissantes',
  'algae.growing': 'Algues en prolifération',
  'algae.cause': 'éclairage trop long ou nitrates élevés ; vitres couvertes à {percent} %',
  'algae.action': 'Passer la raclette (barre du bas), réduire l’éclairage et changer l’eau',
  'algae.reefCause': 'nitrates élevés ; vitres couvertes à {percent} %',
  'algae.reefAction': 'Passer la raclette (barre du bas) et changer l’eau',
} as const;

/** Clé d'un texte d'alerte. */
export type AlertTextKey = keyof typeof ALERT_TEXTS;

/** Texte décrit : une clé et ses valeurs. */
export type AlertText = DescribedText<AlertTextKey>;

/** Valeur insérée dans un texte décrit. */
export type AlertTextValue = DescribedValue<AlertTextKey>;

/** Message, cause et action d'une alerte, décrits. */
export interface AlertTexts {
  readonly message: AlertText;
  readonly cause: AlertText;
  readonly action: AlertText;
}

/** Composition d'une clé et de ses valeurs (déjà composées) dans une langue. */
export type AlertTextTranslate = DescribedTranslate<AlertTextKey>;

/** Composition française de référence. */
export const FRENCH_ALERT_TEXT: AlertTextTranslate = frenchOf(ALERT_TEXTS);

/** Texte décrit par `key` et `params`. */
export function alertText(
  key: AlertTextKey,
  params?: Readonly<Record<string, AlertTextValue>>,
): AlertText {
  return describedText(key, params);
}

/** Compose `text` (et ses valeurs décrites) avec `translate`, en français par défaut. */
export function composeAlertText(
  text: AlertText,
  translate: AlertTextTranslate = FRENCH_ALERT_TEXT,
): string {
  return composeDescribed(text, translate);
}

/** Textes liés deux à deux par `join` (« a ; b ; c ») ; une liste vide donne `null`. */
export function joinAlertTexts(
  texts: readonly AlertText[],
  join: 'join.comma' | 'join.semicolon',
): AlertText | null {
  return texts.reduce<AlertText | null>(
    (first, second) => (first === null ? second : alertText(join, { first, second })),
    null,
  );
}

/** « 1 animal », « 3 animaux », décrit. */
export function animalCountText(count: number): AlertText {
  return alertText(count > 1 ? 'animals.many' : 'animals.one', { count });
}
