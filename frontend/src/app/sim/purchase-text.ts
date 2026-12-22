import {
  composeDescribed,
  describedText,
  frenchOf,
  type DescribedText,
  type DescribedTranslate,
  type DescribedValue,
} from './described-text';

/**
 * Textes du verdict « avant d'acheter » et de ses trois mois en accéléré (#1053, ADR 0212) :
 * le sujet, la raison et la source de chaque ligne (`sim/purchase-line.ts`) sont décrits par une
 * clé de `PURCHASE_TEXTS` et ses valeurs. La simulation en compose son français ; l'interface
 * compose le même texte dans sa langue (clé `purchase.<clé>` de son catalogue). Une variante de
 * phrase ou un accord est une clé entière. Les noms d'espèces et de plantes, les règles de
 * capacité (`sim/tank-capacity.ts`) et les références des sources sont insérés tels quels
 * (`raw`, `reference`).
 */
export const PURCHASE_TEXTS = {
  raw: '{text}',
  reference: '{reference}',
  'join.comma': '{first}, {second}',
  'join.semicolon': '{first} ; {second}',
  'source.approximation': 'approximation de jeu',
  'source.model': 'approximation de jeu ({reference})',
  'source.algae': '{reference} (approximation de jeu)',
  'source.care': 'approximation de jeu (durées et périodes) ; {reference} (rinçage de l’éponge)',
  'subject.tank': 'Bac',
  'subject.species': 'Espèces',
  'subject.pair': '{first} et {second}',
  'subject.care': 'Entretien',
  'subject.equipment': 'Matériel',
  'subject.cycle': 'Cycle de l’azote',
  'subject.water': 'Eau',
  'subject.animals': 'Animaux',
  'subject.algae': 'Algues',
  liters: '{value} L',
  percent: '{value} %',
  'percent.over': 'plus de 100 %',
  'capacity.head': '{liters} : la population demande {need}, soit {percent} de la capacité',
  'milieu.tropical': 'bac tropical',
  'milieu.bassin': 'bassin',
  'milieu.paludarium': 'paludarium',
  'milieu.recif': 'récif',
  'milieu.eaufroide': 'bac d’eau froide',
  'habitat.wrong':
    'ne vit pas dans ce milieu ({milieu}) : choisir un autre milieu ou une autre espèce',
  'group.alone.masculine': 'peut vivre seul : aucun groupe imposé',
  'group.alone.feminine': 'peut vivre seule : aucun groupe imposé',
  'group.counted': '{count} {name}',
  'group.small.masculine': 'groupe trop petit : {counted}, {min} au moins conseillés',
  'group.small.feminine': 'groupe trop petit : {counted}, {min} au moins conseillées',
  'group.ok': '{counted} : groupe d’au moins {min} respecté',
  'reason.actor': '{actor} : {cause} ({level})',
  'reason.plain': '{cause} ({level})',
  'reason.level.incompatible': 'incompatible',
  'reason.level.precautions': 'précautions',
  'cause.salinite': 'eau douce et eau de mer',
  'cause.classeThermique': 'eau froide et eau tropicale',
  'cause.temperature': 'température',
  'cause.ph': 'pH',
  'cause.durete': 'dureté',
  'cause.mangeAdultes': 'mange les adultes',
  'cause.mangeJeunes': 'mange les jeunes',
  'cause.taille': 'mange les plus petits (taille)',
  'cause.territoriaux': 'deux espèces territoriales',
  'cause.nageoires': 'mordille les longues nageoires',
  'cause.vitesse': 'nageur rapide face à un lent',
  'cause.sansPoissons': 'vit sans poissons',
  'compatibility.none':
    'aucune incompatibilité connue (eau, prédation, comportement) entre ces espèces',
  'plant.grows': 'pousse dans ce milieu',
  'plant.wrongMilieu': 'ne pousse pas dans ce milieu',
  'plant.eaten': 'mangée par les {names}',
  'life.size': 'taille adulte : {size} cm',
  'life.span': 'durée de vie : {years}',
  'life.years.one': '{value} ans',
  'life.years.range': '{min} à {max} ans',
  'difficulty.line': 'difficulté {difficulty} : {why}',
  'difficulty.facile': 'facile',
  'difficulty.moyenne': 'moyenne',
  'difficulty.exigeante': 'exigeante',
  'care.why.tropical':
    'eau douce chauffée aux paramètres tolérants ; le plus délicat est le cyclage du filtre neuf, 6 à 8 semaines',
  'care.why.eaufroide':
    'eau douce sans chauffage ; le plus délicat est le cyclage du filtre neuf, 6 à 8 semaines',
  'care.why.bassin':
    'bassin extérieur dont la température suit les saisons (optimum des koïs : 18 à 25 °C, au plus 3 °C d’écart par jour)',
  'care.why.paludarium':
    'amphibiens à la peau qui absorbe les toxiques ; axolotl : eau fraîche, 15 à 18 °C, toujours sous 24 °C',
  'care.why.recif':
    'eau de mer à suivre chaque semaine : salinité 35 ‰, calcium 380 à 450 ppm, alcalinité 7 à 11 dKH',
  'care.weekly': 'environ {minutes} min par semaine : {gestures}',
  'care.waterChange': 'changer {share} % de l’eau {every}',
  'care.waterTest': 'tester l’eau {every}',
  'care.filter': 'rincer l’éponge du filtre dans l’eau retirée du bac {every}',
  'care.prune': 'tailler les plantes {every}',
  'every.week': 'chaque semaine',
  'every.weeks': 'toutes les {count} semaines',
  'every.month': 'chaque mois',
  'every.days': 'tous les {count} jours',
  'equipment.heater': 'chauffage à thermostat',
  'equipment.thermometer': 'thermomètre',
  'equipment.lighting': 'éclairage',
  'equipment.pondPump': 'pompe et filtre de bassin',
  'equipment.longNet': 'épuisette à long manche',
  'equipment.landArea': 'partie terrestre émergée',
  'equipment.seaSalt': 'sel marin',
  'equipment.hydrometer': 'densimètre ou réfractomètre',
  'equipment.filter': 'filtre',
  'equipment.conditioner': 'conditionneur d’eau (déchloreur)',
  'equipment.testKits': 'kits de tests (ammoniaque, nitrites, nitrates, pH)',
  'equipment.bucket': 'seau et tuyau de siphon',
  'equipment.net': 'épuisette',
  'cycle.never':
    'jour 1 : mise en eau avec un filtre neuf ; eau toujours pas prête au jour {days}, aucun animal ajouté',
  'cycle.start': 'jour 1 : mise en eau avec un filtre neuf, sans animal',
  'cycle.ready':
    'jour {day} : eau prête (ammoniaque et nitrites bas, filtre efficace à {percent} au moins), arrivée des animaux',
  'cycle.notMature': 'filtre pas encore mûr au jour {days}',
  'cycle.mature': 'filtre mûr au jour {day}',
  'substance.ammonia': 'ammoniaque',
  'substance.nitrite': 'nitrites',
  'substance.nitrate': 'nitrates',
  'peak.zero': '{name} 0 mg/L',
  'peak.value': '{name} {value} mg/L (jour {day})',
  'quality.bonne': 'bonne',
  'quality.aSurveiller': 'à surveiller',
  'quality.mauvaise': 'mauvaise',
  'water.line': 'pics avec les animaux : {peaks} ; {watch} ; {final}',
  'water.good': 'eau « bonne » tout du long',
  'water.watch': 'eau plus « bonne » dès le jour {day}, pire état « {quality} »',
  'water.final': 'état au jour {days} : « {quality} »',
  'health.lost.one': '{lost} animal mort sur {total}',
  'health.lost.many': '{lost} animaux morts sur {total}',
  'health.good': '{total} sur {total} en bonne santé tout du long',
  'health.weak': 'santé tombée jusqu’à {percent} : animaux affaiblis par l’eau',
  'algae.many': 'jusqu’à {share} des vitres : raclette, éclairage plus court, changements d’eau',
  'algae.few': 'au plus {share} des vitres',
} as const;

/** Clé d'un texte du verdict « avant d'acheter ». */
export type PurchaseTextKey = keyof typeof PURCHASE_TEXTS;

/** Texte du verdict décrit : une clé et ses valeurs. */
export type PurchaseText = DescribedText<PurchaseTextKey>;

/** Composition d'un texte du verdict dans une langue. */
export type PurchaseTextTranslate = DescribedTranslate<PurchaseTextKey>;

/** Composition française de référence. */
export const FRENCH_PURCHASE_TEXT: PurchaseTextTranslate = frenchOf(PURCHASE_TEXTS);

/** Texte du verdict décrit par `key` et `params`. */
export function purchaseText(
  key: PurchaseTextKey,
  params?: Readonly<Record<string, DescribedValue<PurchaseTextKey>>>,
): PurchaseText {
  return describedText(key, params);
}

/** Texte déjà composé, inséré tel quel (nom d'espèce, règle de capacité). */
export function rawText(text: string): PurchaseText {
  return purchaseText('raw', { text });
}

/** Compose `text` avec `translate`, en français par défaut. */
export function composePurchaseText(
  text: PurchaseText,
  translate: PurchaseTextTranslate = FRENCH_PURCHASE_TEXT,
): string {
  return composeDescribed(text, translate);
}

/** Textes liés deux à deux par `join`, dans l'ordre. @throws RangeError si `texts` est vide. */
export function joinPurchaseTexts(
  texts: readonly PurchaseText[],
  join: 'join.comma' | 'join.semicolon',
): PurchaseText {
  if (texts.length === 0) {
    throw new RangeError('Aucun texte à joindre');
  }
  return texts.slice(1).reduce((first, second) => purchaseText(join, { first, second }), texts[0]);
}

/** Source décrite : « approximation de jeu » ou une référence insérée telle quelle. */
export function sourceText(source: string): PurchaseText {
  return source === PURCHASE_TEXTS['source.approximation']
    ? purchaseText('source.approximation')
    : purchaseText('reference', { reference: source });
}

/** Pourcentage arrondi d'une part (0,35 → « 35 % »). */
export function percentText(share: number): PurchaseText {
  return purchaseText('percent', { value: Math.round(share * 100) });
}

/**
 * Pourcentage d'occupation d'un bac : comme `percentText`, mais au-delà de la capacité
 * (`ratio > 1`) jamais moins de 101 %, pour ne pas annoncer « 100 % » sur une ligne
 * défavorable (#1331, même règle que `tank-capacity-limits`, #1320).
 */
export function loadPercentText(ratio: number): PurchaseText {
  const rounded = Math.round(ratio * 100);
  return purchaseText('percent', { value: ratio > 1 ? Math.max(101, rounded) : rounded });
}
