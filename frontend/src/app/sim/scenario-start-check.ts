import { MAX_LIGHTING_HOURS, MIN_LIGHTING_HOURS, hasAlgae } from './algae';
import type { ScenarioStartTank } from './classroom-scenario';
import { MAX_TOTAL_FISH } from './constants';
import { HOURS_PER_DAY } from './daylight';
import { MAX_FOOD } from './food';
import { countOutOf, outOf } from './scenario-bounds';
import { invalidFragilePlant } from './scenario-grazer-balance';
import { START_HARDNESS_BOUNDS } from './scenario-hardness';
import { invalidStartDay } from './scenario-start-season';
import {
  MAX_HEATER_TEMPERATURE,
  MAX_WATER_TEMPERATURE,
  MIN_HEATER_TEMPERATURE,
  MIN_WATER_TEMPERATURE,
} from './water';
import { MAX_CHLORINE } from './water-conditioner';
import { MAX_PH, MIN_PH } from './water-ph';
import { MAX_CONCENTRATIONS } from './water-units';

/**
 * Bornes du bac de départ d'un scénario guidé (ADR 0214) : à part de `sim/classroom-scenario.ts`,
 * qui atteint la limite de taille des fichiers (#1178), comme les conditions de soin.
 */

/** Raison pour laquelle le bac de départ `start` est hors des bornes de la simulation, `null` sinon. */
export function invalidStart(start: ScenarioStartTank): string | null {
  const checks: readonly (readonly [number | undefined, number, number, string])[] = [
    [start.heater, MIN_HEATER_TEMPERATURE, MAX_HEATER_TEMPERATURE, 'consigne du chauffage (°C)'],
    [start.temperature, MIN_WATER_TEMPERATURE, MAX_WATER_TEMPERATURE, 'température (°C)'],
    [start.ammonia, 0, MAX_CONCENTRATIONS.ammonia, 'ammoniaque (mg/L)'],
    [start.nitrite, 0, MAX_CONCENTRATIONS.nitrite, 'nitrites (mg/L)'],
    [start.nitrate, 0, MAX_CONCENTRATIONS.nitrate, 'nitrates (mg/L)'],
    [start.ph, MIN_PH, MAX_PH, 'pH'],
    [start.lighting, MIN_LIGHTING_HOURS, MAX_LIGHTING_HOURS, 'éclairage (h)'],
    [start.algae, 0, 1, 'couverture des algues'],
    [start.spongeDirt, 0, 1, 'encrassement de l’éponge'],
    [start.chlorine, 0, MAX_CHLORINE, 'chlore (mg/L)'],
    [start.startHour, 0, HOURS_PER_DAY, 'heure de départ (h)'],
    [start.gh, ...START_HARDNESS_BOUNDS, 'dureté générale (°dGH)'],
    [start.kh, ...START_HARDNESS_BOUNDS, 'dureté carbonatée (°dKH)'],
    [start.herbivoreDeficiency, 0, 1, 'carence des herbivores au départ'],
  ];
  for (const [value, min, max, what] of checks) {
    const reason = value === undefined ? null : outOf(value, min, max, what);
    if (reason !== null) {
      return reason;
    }
  }
  if (start.algae !== undefined && start.algae > 0 && !hasAlgae(start.environment)) {
    return `algues dans un bac où elles ne poussent pas (${start.environment})`;
  }
  const leftovers =
    start.leftoverFood === undefined
      ? null
      : countOutOf(start.leftoverFood, 0, MAX_FOOD, 'restes de nourriture');
  if (leftovers !== null) {
    return leftovers;
  }
  const day = invalidStartDay(start.dayOfYear, start.environment);
  if (day !== null) {
    return day;
  }
  return invalidSickAtStart(start) ?? invalidFragilePlant(start);
}

/**
 * Raison pour laquelle les malades de départ de `start` sont hors bornes, `null` sinon : porteurs
 * des points blancs (#1133), nageoires effilochées (#1225) et voile du velours (#1226), coton des champignons (#1227) et ventre gonflé (#1243), et alevins nouveau-nés (#1244), entiers dans [0, `MAX_TOTAL_FISH`].
 */
function invalidSickAtStart(start: ScenarioStartTank): string | null {
  const counts: readonly (readonly [number | undefined, string])[] = [
    [start.ichInfected, 'porteurs des points blancs'],
    [start.finRotVisible, 'nageoires effilochées au départ'],
    [start.velvetVisible, 'voile du velours au départ'],
    [start.fungusVisible, 'coton des champignons au départ'],
    [start.dropsyVisible, 'ventre gonflé au départ'],
    [start.fry, 'alevins au départ'],
  ];
  for (const [value, what] of counts) {
    const reason = value === undefined ? null : countOutOf(value, 0, MAX_TOTAL_FISH, what);
    if (reason !== null) {
      return reason;
    }
  }
  return null;
}
