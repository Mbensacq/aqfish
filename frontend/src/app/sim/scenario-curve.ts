import type { ClassroomScenario, ScenarioCondition, ScenarioFacts } from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS, HOURS_PER_DAY } from './daylight';

/**
 * Courbe de l'eau du bilan de scénario (#1148, ADR 0214) : une seule grandeur, celle que les
 * consignes du scénario font suivre, relevée sur toute la durée du scénario. Fonctions pures,
 * appelées par la session au rythme des relevés de l'interface : rien n'est écrit dans le monde
 * ni calculé au pas de simulation.
 *
 * L'historique de l'eau (`sim/water-history.ts`) ne couvre que 24 h de jeu ; un scénario peut
 * durer des jours. La courbe garde donc au plus `SCENARIO_CURVE_CAPACITY` points : quand elle
 * est pleine, un point sur deux est retiré et l'écart entre deux points double. Le premier
 * point (départ) et le plus récent sont toujours gardés.
 */

/** Grandeur tracée : un composé azoté, la température ou le pH. */
export type ScenarioCurveSeries = 'ammonia' | 'nitrite' | 'nitrate' | 'temperature' | 'ph';

/** Point de la courbe : heures de jeu depuis le début du scénario, et valeur mesurée. */
export interface ScenarioCurvePoint {
  readonly hours: number;
  readonly value: number;
}

/** Courbe d'une grandeur, du départ au relevé le plus récent. */
export interface ScenarioCurve {
  readonly series: ScenarioCurveSeries;
  /** Écart minimal entre deux points, en heures de jeu. */
  readonly intervalHours: number;
  readonly points: readonly ScenarioCurvePoint[];
}

/** Nombre de points gardés au plus (pair : l'éclaircissement garde toujours le plus récent). */
export const SCENARIO_CURVE_CAPACITY = 48;

/** Écart de départ entre deux points : un quart d'heure de jeu, comme l'historique de l'eau. */
export const SCENARIO_CURVE_START_INTERVAL_HOURS = 0.25;

/**
 * Grandeur suivie par une condition ; `null` si elle ne porte sur aucune mesure de l'eau (le
 * chauffage compte pour la température : c'est elle qu'il fait monter ; la maturité du filtre pour
 * l'ammoniaque : c'est elle qu'il élimine, #1172 ; le distributeur aussi : ses rations la font
 * monter, #1176 ; les restes de nourriture aussi, en pourrissant, #1178, et la ration, #1191,
 * #1200 ; la dureté carbonatée, non tracée, pour le pH : la roche calcaire relève l'un avec
 * l'autre, #1190 ; les œufs pour la température : la ponte n'a lieu que dans sa plage, #1210).
 */
function seriesOfCondition(condition: ScenarioCondition): ScenarioCurveSeries | null {
  switch (condition.kind) {
    case 'compound-at-least':
    case 'compound-at-most':
      return condition.compound;
    case 'temperature-at-least':
    case 'temperature-at-most':
    case 'heater-at-least':
    case 'eggs-at-least':
      return 'temperature';
    case 'ph-at-least':
    case 'ph-at-most':
    case 'kh-at-least':
      return 'ph';
    case 'filter-maturity-at-least':
    case 'feeder-installed-and-filled':
    case 'leftover-food-at-most':
    case 'ration-at-most':
    case 'ration-kept-days':
      return 'ammonia';
    default:
      return null;
  }
}

/**
 * Grandeur tracée pour `scenario` : celle de la première consigne qui porte sur une mesure de
 * l'eau. Sans consigne de ce genre (algues, éclairage), les nitrates, que les algues consomment.
 */
export function scenarioCurveSeries(scenario: ClassroomScenario): ScenarioCurveSeries {
  for (const step of scenario.steps) {
    const series = seriesOfCondition(step.condition);
    if (series !== null) {
      return series;
    }
  }
  return 'nitrate';
}

/** Valeur de `series` dans le relevé `facts`. */
export function curveValue(series: ScenarioCurveSeries, facts: ScenarioFacts): number {
  switch (series) {
    case 'temperature':
      return facts.temperature;
    case 'ph':
      return facts.ph;
    default:
      return facts.compounds[series];
  }
}

/** Heures de jeu entre `startedAt` et `time` (secondes simulées), à la journée de l'horloge. */
function hoursSince(startedAt: number, time: number): number {
  return ((time - startedAt) * HOURS_PER_DAY) / DEFAULT_DAY_LENGTH_SECONDS;
}

/** Courbe de `scenario` au départ : le relevé `facts`, s'il est fini, à 0 h. */
export function startCurve(scenario: ClassroomScenario, facts: ScenarioFacts): ScenarioCurve {
  const series = scenarioCurveSeries(scenario);
  const value = curveValue(series, facts);
  return {
    series,
    intervalHours: SCENARIO_CURVE_START_INTERVAL_HOURS,
    points: Number.isFinite(value) ? [{ hours: 0, value }] : [],
  };
}

/**
 * Courbe `curve` complétée par le relevé `facts` d'un scénario commencé à `startedAt` (secondes
 * simulées). Renvoie le même objet si le relevé n'ajoute rien : valeur ou temps non fini, ou
 * moins de `intervalHours` depuis le dernier point (la session ne notifie alors personne).
 */
export function updateCurve(
  curve: ScenarioCurve,
  facts: ScenarioFacts,
  startedAt: number,
): ScenarioCurve {
  const value = curveValue(curve.series, facts);
  const hours = hoursSince(startedAt, facts.time);
  if (!Number.isFinite(value) || !Number.isFinite(hours) || hours < 0) {
    return curve;
  }
  const last = curve.points[curve.points.length - 1];
  if (last !== undefined && hours < last.hours + curve.intervalHours) {
    return curve;
  }
  const points = [...curve.points, { hours, value }];
  if (points.length <= SCENARIO_CURVE_CAPACITY) {
    return { ...curve, points };
  }
  return {
    series: curve.series,
    intervalHours: curve.intervalHours * 2,
    points: points.filter((_, rank) => rank % 2 === 0),
  };
}
