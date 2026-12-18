import type { ScenarioCondition, ScenarioFacts, ScenarioProgress } from './classroom-scenario';
import { MAX_TOTAL_FISH } from './constants';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { MAX_FOOD } from './food';
import { isSpeciesId } from './population';
import { countOutOf, MAX_SCENARIO_DAYS } from './scenario-bounds';
import { isNestGoal, nestAtLeast } from './scenario-bubble-nest';
import { MAX_EXUVIAE } from './shrimp-molt';
import { quarantineDaysMet } from './scenario-quarantine-days';
import { isProductCondition, productConditionMet, productUnreachable } from './scenario-catappa';
import { CURRENT_LEVELS, isCurrentLevel, type CurrentLevel } from './water-current';
import { GLASS_TAP_COUNT_BOUNDS, glassTapStressMet } from './scenario-glass-tap';
import { SHRIMP_COUNT_BOUNDS } from './scenario-shrimp-colony';
import { SLUDGE_COUNT_BOUNDS } from './scenario-sludge';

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
 * et les dépôts du sol (#1263), que le siphon aspire ; laissés au fond, ils pourrissent. À part de `sim/classroom-scenario.ts`, qui atteint la limite de taille des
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
      | 'sludge-at-most';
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

/**
 * Condition de soin « au plus `count` » lue sur un seul fait compté : animaux montrant une
 * maladie, restes de nourriture et dépôts du sol.
 */
type AtMostCountCondition = Extract<
  CareCondition,
  {
    readonly kind:
      | 'fin-rot-visible-at-most'
      | 'velvet-visible-at-most'
      | 'fungus-visible-at-most'
      | 'dropsy-visible-at-most'
      | 'leftover-food-at-most'
      | 'sludge-at-most';
  }
>;

/**
 * Fait compté par chaque condition « au plus » : malades visibles (#1225, #1226, #1227, #1243),
 * restes de nourriture (#1178) et dépôts du sol (#1263). Regroupées pour tenir la limite de
 * complexité de `careConditionMet` (#1263, comme `FLAG_FACTS`).
 */
const AT_MOST_FACTS: Readonly<
  Record<
    AtMostCountCondition['kind'],
    | 'finRotVisible'
    | 'velvetVisible'
    | 'fungusVisible'
    | 'dropsyVisible'
    | 'leftoverFood'
    | 'sludge'
  >
> = {
  'fin-rot-visible-at-most': 'finRotVisible',
  'velvet-visible-at-most': 'velvetVisible',
  'fungus-visible-at-most': 'fungusVisible',
  'dropsy-visible-at-most': 'dropsyVisible',
  'leftover-food-at-most': 'leftoverFood',
  'sludge-at-most': 'sludge',
};

/**
 * Vrai si `condition` est une condition « au plus » lue sur un seul fait compté. Un compte non
 * fini dans le relevé ne la rend jamais vraie (`NaN <= n` est faux).
 */
function isAtMostCount(condition: CareCondition): condition is AtMostCountCondition {
  return Object.hasOwn(AT_MOST_FACTS, condition.kind);
}

/** Condition de soin sans paramètre, lue sur un fait vrai ou faux (#1177). */
type FlagCondition = Extract<
  CareCondition,
  {
    readonly kind:
      | 'ich-treatment-active'
      | 'bacteria-starter-active'
      | 'feeder-installed-and-filled'
      | 'quarantine-treatment-active';
  }
>;

/**
 * Fait lu par chaque condition sans paramètre ; regroupées pour tenir la limite de complexité de
 * `careConditionMet` (#1261).
 */
const FLAG_FACTS: Readonly<
  Record<
    FlagCondition['kind'],
    'ichTreatment' | 'bacteriaStarter' | 'feederFilled' | 'quarantineTreatment'
  >
> = {
  'ich-treatment-active': 'ichTreatment',
  'bacteria-starter-active': 'bacteriaStarter',
  'feeder-installed-and-filled': 'feederFilled',
  'quarantine-treatment-active': 'quarantineTreatment',
};

/** Vrai si `condition` est vraie ou fausse selon un seul fait, sans paramètre. */
function isFlag(condition: CareCondition): condition is FlagCondition {
  return Object.hasOwn(FLAG_FACTS, condition.kind);
}

/** Condition de soin portée sur la quarantaine de la pièce (#1177, #1245). */
type QuarantineCondition = Extract<
  CareCondition,
  { readonly kind: 'animal-in-quarantine' | 'quarantine-days-at-least' }
>;

function isQuarantineCondition(condition: CareCondition): condition is QuarantineCondition {
  return condition.kind === 'animal-in-quarantine' || condition.kind === 'quarantine-days-at-least';
}

/**
 * Vrai si la condition de quarantaine `condition` est remplie : l'espèce est isolée et, pour la
 * durée (#1245), depuis assez longtemps sans interruption (`quarantineDaysMet`).
 */
function quarantineConditionMet(
  condition: QuarantineCondition,
  progress: Pick<ScenarioProgress, 'quarantineSince'>,
  facts: ScenarioFacts,
): boolean {
  return condition.kind === 'animal-in-quarantine'
    ? facts.quarantined.includes(condition.species)
    : quarantineDaysMet(condition.species, condition.days, progress, facts);
}

/** Vrai si la condition de soin `condition` est remplie par `facts`, pour `progress`. */
export function careConditionMet(
  condition: CareCondition,
  progress: Pick<
    ScenarioProgress,
    'startedAt' | 'foodAtStart' | 'quarantineSince' | 'phDoses' | 'tapPeak'
  >,
  facts: ScenarioFacts,
): boolean {
  if (isFlag(condition)) {
    return facts[FLAG_FACTS[condition.kind]];
  }
  if (isAtMostCount(condition)) {
    return facts[AT_MOST_FACTS[condition.kind]] <= condition.count;
  }
  if (isQuarantineCondition(condition)) {
    return quarantineConditionMet(condition, progress, facts);
  }
  if (isProductCondition(condition)) {
    return productConditionMet(condition, facts, progress);
  }
  switch (condition.kind) {
    case 'ration-at-most':
      return rationMet(condition.pellets, progress, facts);
    case 'ration-kept-days':
      return rationKeptMet(condition.pellets, condition.days, progress, facts);
    case 'current-at-least':
      return currentAtLeast(facts.current, condition.level);
    case 'exuviae-at-least':
      return facts.exuviae >= condition.count;
    case 'bubble-nest-at-least':
      return nestAtLeast(facts.bubbleNest, condition.phase);
    case 'fry-alive-at-least':
      return facts.fryAlive >= condition.count;
    case 'glass-tap-stress-at-most':
      return glassTapStressMet(condition.count, progress);
    case 'shrimp-count-at-least':
      return facts.shrimp >= condition.count;
  }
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
 * dépôts au fond, entier sous `MAX_FOOD` (#1263 ; au maximum, la condition serait toujours vraie).
 */
export function careUnreachable(condition: CareCondition): string | null {
  if ('count' in condition) {
    const [min, max, what] = COUNT_BOUNDS[condition.kind];
    return countOutOf(condition.count, min, max, what);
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
  return null;
}
