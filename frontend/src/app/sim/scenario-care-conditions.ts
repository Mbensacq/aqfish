import type { ScenarioCondition, ScenarioFacts, ScenarioProgress } from './classroom-scenario';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { MAX_FOOD } from './food';
import { isSpeciesId } from './population';
import { countOutOf, MAX_SCENARIO_DAYS } from './scenario-bounds';
import { isNestGoal, nestAtLeast } from './scenario-bubble-nest';
import { MAX_EXUVIAE } from './shrimp-molt';
import { quarantineDaysMet } from './scenario-quarantine-days';
import {
  isProductCondition,
  productConditionMet,
  productUnreachable,
  type ProductCondition,
} from './scenario-catappa';
import { CURRENT_LEVELS, isCurrentLevel, type CurrentLevel } from './water-current';
import { GLASS_TAP_COUNT_BOUNDS, glassTapStressMet } from './scenario-glass-tap';
import { SHRIMP_COUNT_BOUNDS } from './scenario-shrimp-colony';
import { SLUDGE_COUNT_BOUNDS } from './scenario-sludge';
import { SCAVENGER_COUNT_BOUNDS } from './scenario-scavengers';
import { ANEMONE_GUEST_COUNT_BOUNDS } from './scenario-anemone-guests';
import { nightRestObserved, nightRestUnreachable } from './scenario-night-rest';
import { transferAcclimated, transferUnreachable } from './scenario-transfer';
import { grazerBalanced, grazerBalanceUnreachable } from './scenario-grazer-balance';
import { spongeRinsedGently, spongeRinseUnreachable } from './scenario-sponge-rinse';
import { lightingBalanced, lightingBalanceUnreachable } from './scenario-lighting-balance';
import { feederRationsMet, feederRationsUnreachable } from './scenario-feeder-rations';
import { HARDNESS_COUNT_BOUNDS, hardnessCompatible } from './scenario-hardness';
import { SCHOOL_COUNT_BOUNDS, schoolComplete } from './scenario-school';
import { NEIGHBOURS_COUNT_BOUNDS, neighboursCompatible } from './scenario-neighbours';
import { nitrateAlgaeMet, nitrateAlgaeUnreachable } from './scenario-nitrate-algae';
import { deficiencyAtMost, deficiencyUnreachable } from './scenario-deficiency';
import {
  CAPACITY_COUNT_BOUNDS,
  capacityRespectedWithAnimals,
  capacitySpeciesUnreachable,
} from './scenario-capacity';

/**
 * Conditions des scénarios guidés portées sur un geste de soin (#1177, ADR 0214) : traitement des
 * points blancs, amorce de bactéries, distributeur automatique et quarantaine. Vraies seulement
 * après le geste, le temps seul ne les valide jamais. S'y ajoutent les restes de nourriture
 * (#1178), que le siphon ou les poissons retirent ; laissés au fond, ils finissent aussi par
 * disparaître, en pourrissant ; la ration moyenne depuis le début (#1191), seule ou tenue
 * pendant des jours de jeu (#1200) ; et le réglage du courant (#1192), que seul le bouton
 * « Courant » change ; et les nageoires effilochées (#1225), qui ne disparaissent qu'avec l'eau
 * corrigée : aucun médicament ne les soigne ; et le voile du velours (#1226), que seul le
 * médicament fait reculer ; et le coton des champignons (#1227), qui ne recule que sous
 * médicament dans une eau propre ; et les exuvies des crevettes (#1228), qui n'apparaissent qu'avec
 * le temps, une mue après l'autre ; et le nid de bulles du gourami (#1229), qui ne s'achève que
 * dans une eau chaude et calme, le mâle bien nourri ; et le chlore de l'eau du robinet (#1242),
 * que seul le conditionneur retire d'un coup ; et le ventre gonflé de l'hydropisie (#1243), qui
 * ne dégonfle qu'en eau propre, avant le stade avancé ; et les alevins sauvés (#1244), que seules des
 * plantes denses gardent en vie jusqu'au stade juvénile ; et la durée d'une quarantaine (#1245), que
 * seul un animal gardé à part sans interruption remplit ; et les tanins des feuilles de catappa
 * (#1246), que seules des feuilles posées apportent ; et le charbon actif du filtre (#1259), qu'il
 * faut retirer pendant un traitement ; et les doses de régulateur de pH (#1260), une à la fois ; et
 * les tapotements sur la vitre (#1261), qu'il faut garder sous le seuil de stress ; et l'effectif
 * de la colonie de crevettes (#1262), qui ne grandit que par les couvées de femelles nourries ;
 * et les dépôts du sol (#1263), que le siphon aspire ; laissés au fond, ils pourrissent ; et les
 * nettoyeurs du fond (#1274), qu'il faut ajouter au bac ; et les hôtes des anémones du récif
 * (#1275), les poissons-clowns à y installer ; et le repos de nuit des poissons diurnes (#1276),
 * à lire avant de croire à une maladie ; et l'acclimatation avant un transfert (#1277), l'eau du
 * départ rapprochée de celle d'arrivée, l'animal encore au départ ; et le brouteur d'algues qui
 * épargne la plante fragile (#1278) ; et l'éponge rincée dans l'eau du bac, qui garde ses
 * bactéries (#1287) ; et la lampe réglée qui calme les algues sans coucher la plante fragile
 * (#1288) ; et le distributeur réglé sans surdose, réserve gardée (#1289) ; et les espèces
 * choisies selon la dureté de l'eau (#1290) ; et les nitrates et les algues tenus bas ensemble
 * par les plantes (#1291) ; et chaque banc complété jusqu'au groupe minimal de sa fiche
 * (#1302) ; et des voisins choisis sans paire déconseillée (#1303) ; et la carence des herbivores
 * résorbée par une nourriture adaptée (#1304) ; et le bac agrandi jusqu'à respecter sa capacité,
 * les poissons gardés (#1306). À part de `sim/classroom-scenario.ts`, qui atteint la limite de taille des
 * fichiers, comme les conditions sur l'eau y sont à part.
 */

/** Condition portée sur un geste de soin. */
export type CareCondition = Extract<
  ScenarioCondition,
  {
    readonly kind:
      | 'ich-treatment-active'
      | 'bacteria-starter-active'
      | 'feeder-installed-and-filled'
      | 'animal-in-quarantine'
      | 'quarantine-treatment-active'
      | 'leftover-food-at-most'
      | 'ration-at-most'
      | 'ration-kept-days'
      | 'current-at-least'
      | 'fin-rot-visible-at-most'
      | 'velvet-visible-at-most'
      | 'fungus-visible-at-most'
      | 'exuviae-at-least'
      | 'bubble-nest-at-least'
      | 'chlorine-at-most'
      | 'dropsy-visible-at-most'
      | 'fry-alive-at-least'
      | 'quarantine-days-at-least'
      | 'tannins-at-least'
      | 'carbon-absent'
      | 'ph-regulator-doses-at-most'
      | 'glass-tap-stress-at-most'
      | 'shrimp-count-at-least'
      | 'sludge-at-most'
      | 'scavengers-at-least'
      | 'anemone-guests-at-least'
      | 'night-rest-observed'
      | 'transfer-acclimated'
      | 'grazer-balance'
      | 'sponge-clean-bacteria-kept'
      | 'lighting-balance'
      | 'feeder-rations-at-most'
      | 'hardness-compatible-species'
      | 'nitrate-algae-at-most'
      | 'school-complete'
      | 'neighbours-compatible'
      | 'deficiency-at-most'
      | 'capacity-respected-with-animals';
  }
>;

const CARE_KINDS: ReadonlySet<ScenarioCondition['kind']> = new Set<CareCondition['kind']>([
  'ich-treatment-active',
  'bacteria-starter-active',
  'feeder-installed-and-filled',
  'animal-in-quarantine',
  'quarantine-treatment-active',
  'leftover-food-at-most',
  'ration-at-most',
  'ration-kept-days',
  'current-at-least',
  'fin-rot-visible-at-most',
  'velvet-visible-at-most',
  'fungus-visible-at-most',
  'exuviae-at-least',
  'bubble-nest-at-least',
  'chlorine-at-most',
  'dropsy-visible-at-most',
  'fry-alive-at-least',
  'quarantine-days-at-least',
  'tannins-at-least',
  'carbon-absent',
  'ph-regulator-doses-at-most',
  'glass-tap-stress-at-most',
  'shrimp-count-at-least',
  'sludge-at-most',
  'scavengers-at-least',
  'anemone-guests-at-least',
  'night-rest-observed',
  'transfer-acclimated',
  'grazer-balance',
  'sponge-clean-bacteria-kept',
  'lighting-balance',
  'feeder-rations-at-most',
  'hardness-compatible-species',
  'nitrate-algae-at-most',
  'school-complete',
  'neighbours-compatible',
  'deficiency-at-most',
  'capacity-respected-with-animals',
]);

export function isCareCondition(condition: ScenarioCondition): condition is CareCondition {
  return CARE_KINDS.has(condition.kind);
}

/**
 * Vrai si des granulés ont été donnés depuis le début du scénario (`progress`) et qu'il en est
 * tombé au plus `pellets` par jour de jeu entamé, en moyenne (#1191). Un jour entamé compte
 * entier : le premier repas, même d'un seul granulé, ne vaut que pour un jour.
 */
export function rationMet(
  pellets: number,
  progress: Pick<ScenarioProgress, 'startedAt' | 'foodAtStart'>,
  facts: Pick<ScenarioFacts, 'time' | 'foodDropped'>,
): boolean {
  const given = facts.foodDropped - progress.foodAtStart;
  const days = Math.floor((facts.time - progress.startedAt) / DEFAULT_DAY_LENGTH_SECONDS) + 1;
  return given > 0 && given <= pellets * Math.max(1, days);
}

/**
 * Vrai si `days` jours de jeu au moins sont écoulés depuis le début du scénario et que la ration
 * est tenue (`rationMet` avec `pellets`, #1200). Contrôlée jusqu'au bout : trop nourrir pendant
 * ces jours la laisse fausse, jusqu'à ce que la moyenne repasse sous `pellets`.
 */
export function rationKeptMet(
  pellets: number,
  days: number,
  progress: Pick<ScenarioProgress, 'startedAt' | 'foodAtStart'>,
  facts: Pick<ScenarioFacts, 'time' | 'foodDropped'>,
): boolean {
  const elapsed = facts.time - progress.startedAt >= days * DEFAULT_DAY_LENGTH_SECONDS;
  return elapsed && rationMet(pellets, progress, facts);
}

/**
 * Vrai si le courant réglé `actual` est au moins de la force `wanted`, dans l'ordre du réglage
 * (`CURRENT_LEVELS` : coupé, doux, fort, #1192). Une force inconnue n'est jamais atteinte.
 */
export function currentAtLeast(actual: CurrentLevel, wanted: CurrentLevel): boolean {
  const rank = CURRENT_LEVELS.indexOf(wanted);
  return rank >= 0 && CURRENT_LEVELS.indexOf(actual) >= rank;
}

/** Condition de soin portée sur la quarantaine de la pièce (#1177, #1245). */
type QuarantineCondition = Extract<
  CareCondition,
  { readonly kind: 'animal-in-quarantine' | 'quarantine-days-at-least' }
>;

function isQuarantineCondition(condition: CareCondition): condition is QuarantineCondition {
  return condition.kind === 'animal-in-quarantine' || condition.kind === 'quarantine-days-at-least';
}

/** Avancement du scénario lu par les conditions de soin. */
type CareProgress = Pick<
  ScenarioProgress,
  'startedAt' | 'foodAtStart' | 'quarantineSince' | 'phDoses' | 'tapPeak'
>;

/** Condition de soin d'un genre donné. */
type CareOf<K extends CareCondition['kind']> = Extract<CareCondition, { readonly kind: K }>;

/** Prédicat d'un genre de condition de soin. */
type CarePredicate<K extends CareCondition['kind']> = (
  condition: CareOf<K>,
  progress: CareProgress,
  facts: ScenarioFacts,
) => boolean;

/** Faits vrais ou faux du relevé. */
type FlagFact = {
  readonly [F in keyof ScenarioFacts]: ScenarioFacts[F] extends boolean ? F : never;
}[keyof ScenarioFacts];

/** Faits comptés du relevé. */
type CountFact = {
  readonly [F in keyof ScenarioFacts]: ScenarioFacts[F] extends number ? F : never;
}[keyof ScenarioFacts];

/** Prédicat d'une condition sans paramètre, vraie quand le fait `fact` l'est (#1177). */
function flag(fact: FlagFact) {
  return (_condition: unknown, _progress: unknown, facts: ScenarioFacts): boolean => facts[fact];
}

/**
 * Prédicat d'une condition « au plus `count` » lue sur le fait compté `fact` : malades visibles,
 * restes de nourriture, dépôts du sol. Un compte non fini ne la rend jamais vraie
 * (`NaN <= n` est faux).
 */
function atMost(fact: CountFact) {
  return (condition: { readonly count: number }, _progress: unknown, facts: ScenarioFacts) =>
    facts[fact] <= condition.count;
}

/** Prédicat d'une condition « au moins `count` » lue sur le fait compté `fact`. */
function atLeast(fact: CountFact) {
  return (condition: { readonly count: number }, _progress: unknown, facts: ScenarioFacts) =>
    facts[fact] >= condition.count;
}

/** Prédicat des conditions sur un produit versé dans l'eau (`sim/scenario-catappa.ts`). */
const product = (condition: ProductCondition, progress: CareProgress, facts: ScenarioFacts) =>
  productConditionMet(condition, facts, progress);

/**
 * Prédicat de chaque genre de condition de soin (#1271) : un genre ajouté à `CareCondition` sans
 * son prédicat ici ne compile pas, comme `CONDITION_WRITERS` pour les textes.
 */
const CARE_PREDICATES: { readonly [K in CareCondition['kind']]: CarePredicate<K> } = {
  'ich-treatment-active': flag('ichTreatment'),
  'bacteria-starter-active': flag('bacteriaStarter'),
  'feeder-installed-and-filled': flag('feederFilled'),
  'quarantine-treatment-active': flag('quarantineTreatment'),
  'animal-in-quarantine': (c, _p, f) => f.quarantined.includes(c.species),
  'quarantine-days-at-least': (c, p, f) => quarantineDaysMet(c.species, c.days, p, f),
  'leftover-food-at-most': atMost('leftoverFood'),
  'ration-at-most': (c, p, f) => rationMet(c.pellets, p, f),
  'ration-kept-days': (c, p, f) => rationKeptMet(c.pellets, c.days, p, f),
  'current-at-least': (c, _p, f) => currentAtLeast(f.current, c.level),
  'fin-rot-visible-at-most': atMost('finRotVisible'),
  'velvet-visible-at-most': atMost('velvetVisible'),
  'fungus-visible-at-most': atMost('fungusVisible'),
  'dropsy-visible-at-most': atMost('dropsyVisible'),
  'exuviae-at-least': atLeast('exuviae'),
  'bubble-nest-at-least': (c, _p, f) => nestAtLeast(f.bubbleNest, c.phase),
  'fry-alive-at-least': atLeast('fryAlive'),
  'chlorine-at-most': product,
  'tannins-at-least': product,
  'carbon-absent': product,
  'ph-regulator-doses-at-most': product,
  'glass-tap-stress-at-most': (c, p) => glassTapStressMet(c.count, p),
  'shrimp-count-at-least': atLeast('shrimp'),
  'sludge-at-most': atMost('sludge'),
  'scavengers-at-least': atLeast('scavengers'),
  'anemone-guests-at-least': atLeast('anemoneGuests'),
  'night-rest-observed': (c, _p, f) => nightRestObserved(c, f),
  'transfer-acclimated': (c, _p, f) => transferAcclimated(c, f),
  'grazer-balance': (c, _p, f) => grazerBalanced(c, f),
  'sponge-clean-bacteria-kept': (c, _p, f) => spongeRinsedGently(c, f),
  'lighting-balance': (c, _p, f) => lightingBalanced(c, f),
  'feeder-rations-at-most': (c, _p, f) => feederRationsMet(c, f),
  'hardness-compatible-species': (c, _p, f) => hardnessCompatible(c.count, f),
  'nitrate-algae-at-most': (c, _p, f) => nitrateAlgaeMet(c, f),
  'school-complete': (c, _p, f) => schoolComplete(c.count, f),
  'neighbours-compatible': (c, _p, f) => neighboursCompatible(c.count, f),
  'deficiency-at-most': (c, _p, f) => deficiencyAtMost(c.deficiency, f),
  'capacity-respected-with-animals': (c, _p, f) => capacityRespectedWithAnimals(c, f),
};

/** Vrai si la condition de soin `condition` est remplie par `facts`, pour `progress`. */
export function careConditionMet(
  condition: CareCondition,
  progress: CareProgress,
  facts: ScenarioFacts,
): boolean {
  const predicate = CARE_PREDICATES[condition.kind] as CarePredicate<CareCondition['kind']>;
  return predicate(condition, progress, facts);
}

/** Condition de soin portée sur un nombre (`count`). */
type CountCareCondition = Extract<CareCondition, { readonly count: number }>;

/**
 * Bornes entières de `count` de chaque condition de soin portée sur un nombre, et ce qu'il compte
 * (texte des tests) : un seuil « au plus » s'arrête sous le maximum, où il serait toujours vrai ;
 * un seuil « au moins » part de 1, où 0 le rendrait toujours vrai.
 */
const COUNT_BOUNDS: Readonly<
  Record<CountCareCondition['kind'], readonly [min: number, max: number, what: string]>
> = {
  'leftover-food-at-most': [0, MAX_FOOD - 1, 'restes de nourriture'],
  'fin-rot-visible-at-most': [0, MAX_TOTAL_FISH - 1, 'nageoires effilochées'],
  'velvet-visible-at-most': [0, MAX_TOTAL_FISH - 1, 'voile du velours'],
  'fungus-visible-at-most': [0, MAX_TOTAL_FISH - 1, 'coton des champignons'],
  'dropsy-visible-at-most': [0, MAX_TOTAL_FISH - 1, 'ventre gonflé de l’hydropisie'],
  'exuviae-at-least': [1, MAX_EXUVIAE, 'exuvies au sol'],
  'fry-alive-at-least': [1, MAX_TOTAL_FISH, 'alevins sauvés'],
  'glass-tap-stress-at-most': [
    ...GLASS_TAP_COUNT_BOUNDS,
    'tapotements sur la vitre dans la fenêtre de stress',
  ],
  'shrimp-count-at-least': [...SHRIMP_COUNT_BOUNDS, 'crevettes de la colonie'],
  'sludge-at-most': [...SLUDGE_COUNT_BOUNDS, 'dépôts au fond'],
  'scavengers-at-least': [...SCAVENGER_COUNT_BOUNDS, 'nettoyeurs du fond'],
  'anemone-guests-at-least': [...ANEMONE_GUEST_COUNT_BOUNDS, 'hôtes des anémones'],
  'hardness-compatible-species': [...HARDNESS_COUNT_BOUNDS, 'animaux adaptés à la dureté'],
  'school-complete': [...SCHOOL_COUNT_BOUNDS, 'espèces de groupe complètes'],
  'neighbours-compatible': [...NEIGHBOURS_COUNT_BOUNDS, 'espèces sans voisin déconseillé'],
  'capacity-respected-with-animals': [...CAPACITY_COUNT_BOUNDS, 'animaux de l’espèce gardés'],
};

/**
 * Raison pour laquelle une condition de quarantaine ne peut jamais devenir vraie, `null` si elle
 * le peut : espèce du catalogue et, pour la durée (#1245), un nombre de jours entier dans
 * [1, `MAX_SCENARIO_DAYS`] (à 0, la condition serait vraie dès l'isolement).
 */
function quarantineUnreachable(condition: QuarantineCondition): string | null {
  if (!isSpeciesId(condition.species)) {
    return `espèce inconnue (${String(condition.species)})`;
  }
  return condition.kind === 'quarantine-days-at-least'
    ? countOutOf(condition.days, 1, MAX_SCENARIO_DAYS, 'jours de quarantaine')
    : null;
}

/**
 * Raison pour laquelle la condition de soin `condition` ne peut jamais devenir vraie, `null` si
 * elle le peut : l'espèce de « animal en quarantaine » (catalogue), le nombre de restes, entier
 * sous `MAX_FOOD` (au maximum, la condition serait toujours vraie), et la ration, entier dans
 * [1, `MAX_FOOD`] (à 0, aucun repas ne la remplirait), tenue pendant un nombre de jours entier dans
 * [1, `MAX_SCENARIO_DAYS`] (#1200), et la force du courant, `doux` ou `fort` (coupé, la condition
 * serait toujours vraie), et le nombre d'animaux aux nageoires effilochées, entier sous
 * `MAX_TOTAL_FISH` (#1225 ; au maximum, la condition serait toujours vraie), de même que le
 * nombre d'animaux au voile du velours (#1226), au coton des champignons (#1227) et au ventre
 * gonflé de l'hydropisie (#1243), et le nombre
 * d'exuvies au sol, entier dans [1, `MAX_EXUVIAE`] (#1228 ; à 0, la condition serait toujours vraie),
 * de même que le nombre d'alevins sauvés, dans [1, `MAX_TOTAL_FISH`] (#1244),
 * et l'état visé du nid de bulles, `construction` ou `acheve` (#1229), et le seuil de chlore, dans
 * [0, `MAX_CHLORINE`[ (#1242 ; au maximum, la condition serait toujours vraie), et la durée d'une
 * quarantaine (`quarantineUnreachable`, #1245), et la réserve de tanins, dans
 * ]0, `MAX_CATAPPA_LEAVES`] (#1246, `productUnreachable`) ; le retrait du charbon (#1259), sans
 * paramètre, peut toujours se faire, et le nombre de doses de régulateur de pH, entier dans
 * [1, `MAX_SCENARIO_PH_DOSES`] (#1260, `productUnreachable`), et le nombre de tapotements sur la
 * vitre, entier dans [1, `TAP_STRESS_COUNT`] (#1261 ; à 0, aucun tapotement ne la remplirait ;
 * au-delà, les poissons seraient stressés), et l'effectif de la colonie de crevettes, entier dans
 * [1, `MAX_TOTAL_FISH`] (#1262 ; à 0, la condition serait toujours vraie), et le nombre de
 * dépôts au fond, entier sous `MAX_FOOD` (#1263 ; au maximum, la condition serait toujours vraie), et
 * le nombre de nettoyeurs du fond, entier dans [1, `MAX_TOTAL_FISH`] (#1274 ; à 0, la condition
 * serait toujours vraie), et le nombre d'hôtes des anémones, entier dans [1, `MAX_TOTAL_FISH`]
 * (#1275 ; à 0, la condition serait toujours vraie), et le repos de nuit, dans ]0, 1], avec une
 * santé dans [0, 1] (#1276, `nightRestUnreachable`), et l'acclimatation avant un transfert :
 * espèce du catalogue, écarts de température et de pH strictement positifs et bornés (#1277,
 * `transferUnreachable`), et le brouteur et la plante fragile : brouteurs entiers, couverture et
 * pousse bornées (#1278, `grazerBalanceUnreachable`), et l'éponge rincée en douceur :
 * encrassement dans [0, 1[, maturité dans ]0, 1] (#1287, `spongeRinseUnreachable`), et la
 * lampe réglée : durées bornées et ordonnées, couverture et pousse bornées (#1288,
 * `lightingBalanceUnreachable`), et le distributeur réglé : rations et réserve entières et
 * bornées (#1289, `feederRationsUnreachable`), et le nombre d'animaux adaptés à la dureté, entier
 * dans [1, `MAX_TOTAL_FISH`] (#1290 ; à 0, un bac vide la remplirait), et les nitrates et les
 * algues tenus bas : nitrates dans [0, max[, couverture dans [0, 1] (#1291,
 * `nitrateAlgaeUnreachable`), et le nombre d'espèces de groupe complètes, entier dans
 * [1, `GROUP_SPECIES.length`] (#1302 ; à 0, un bac sans banc la remplirait), et le nombre
 * d'espèces sans voisin déconseillé, entier dans [1, `SPECIES_IDS.length`] (#1303 ; à 0, un bac
 * vide la remplirait), et la carence des herbivores au plus, dans [0, 1[ (#1304,
 * `deficiencyUnreachable` ; à 1, toute carence la remplirait), et la capacité respectée : espèce
 * du catalogue, animaux gardés entiers dans [1, `MAX_TOTAL_FISH`] (#1306 ; à 0, vider le bac la
 * remplirait).
 */
export function careUnreachable(condition: CareCondition): string | null {
  if ('count' in condition) {
    const [min, max, what] = COUNT_BOUNDS[condition.kind];
    const species = 'species' in condition ? capacitySpeciesUnreachable(condition.species) : null;
    return species ?? countOutOf(condition.count, min, max, what);
  }
  if (isProductCondition(condition)) {
    return productUnreachable(condition);
  }
  if (condition.kind === 'bubble-nest-at-least') {
    return isNestGoal(condition.phase)
      ? null
      : `état de nid construction ou acheve attendu (reçu : ${String(condition.phase)})`;
  }
  if (condition.kind === 'current-at-least') {
    return isCurrentLevel(condition.level) && condition.level !== 'coupe'
      ? null
      : `force de courant doux ou fort attendue (reçu : ${String(condition.level)})`;
  }
  if (condition.kind === 'ration-at-most' || condition.kind === 'ration-kept-days') {
    const days =
      condition.kind === 'ration-kept-days'
        ? countOutOf(condition.days, 1, MAX_SCENARIO_DAYS, 'jours de jeu')
        : null;
    return countOutOf(condition.pellets, 1, MAX_FOOD, 'granulés par jour') ?? days;
  }
  if (isQuarantineCondition(condition)) {
    return quarantineUnreachable(condition);
  }
  return observationUnreachable(condition);
}

/**
 * Raison des conditions d'observation (#1276 à #1278, #1287 à #1289, #1291, #1304), `null`
 * sinon.
 */
function observationUnreachable(condition: CareCondition): string | null {
  if (condition.kind === 'deficiency-at-most') {
    return deficiencyUnreachable(condition);
  }
  if (condition.kind === 'nitrate-algae-at-most') {
    return nitrateAlgaeUnreachable(condition);
  }
  if (condition.kind === 'feeder-rations-at-most') {
    return feederRationsUnreachable(condition);
  }
  if (condition.kind === 'lighting-balance') {
    return lightingBalanceUnreachable(condition);
  }
  if (condition.kind === 'night-rest-observed') {
    return nightRestUnreachable(condition);
  }
  if (condition.kind === 'sponge-clean-bacteria-kept') {
    return spongeRinseUnreachable(condition);
  }
  if (condition.kind === 'grazer-balance') {
    return grazerBalanceUnreachable(condition);
  }
  return condition.kind === 'transfer-acclimated' ? transferUnreachable(condition) : null;
}
