import { ALGAE_PATCH_COUNT, MAX_LIGHTING_HOURS, MIN_LIGHTING_HOURS } from './algae';
import type { ScenarioCompound, ScenarioCondition, ScenarioFacts } from './classroom-scenario';
import { aboveOutOf, atMostOutOf, countOutOf, outOf, strictlyInsideOutOf } from './scenario-bounds';
import {
  MAX_HEATER_TEMPERATURE,
  MAX_WATER_TEMPERATURE,
  MIN_HEATER_TEMPERATURE,
  MIN_WATER_TEMPERATURE,
} from './water';
import { MAX_HARDNESS, MIN_HARDNESS } from './water-hardness';
import { MAX_PH, MIN_PH } from './water-ph';
import { MAX_CONCENTRATIONS } from './water-units';

/**
 * Conditions des scénarios guidés portées sur l'eau (ADR 0214) : composés azotés, température,
 * chauffage, pH, dureté carbonatée, éclairage, algues, éponge et maturité du filtre. Fonctions
 * pures d'un instantané du bac (`ScenarioFacts`). À part de `sim/classroom-scenario.ts`, qui
 * atteignait la limite de taille des fichiers (#1238), comme les conditions de soin
 * (`sim/scenario-care-conditions.ts`).
 */

/** Condition portée sur l'eau. */
export type WaterCondition = Extract<
  ScenarioCondition,
  {
    readonly kind:
      | 'compound-at-least'
      | 'compound-at-most'
      | 'temperature-at-most'
      | 'temperature-at-least'
      | 'heater-at-least'
      | 'ph-at-least'
      | 'ph-at-most'
      | 'kh-at-least'
      | 'lighting-at-most'
      | 'algae-visible-at-most'
      | 'algae-coverage-at-most'
      | 'sponge-dirt-at-most'
      | 'filter-maturity-at-least';
  }
>;

const WATER_KINDS: ReadonlySet<ScenarioCondition['kind']> = new Set<WaterCondition['kind']>([
  'compound-at-least',
  'compound-at-most',
  'temperature-at-most',
  'temperature-at-least',
  'heater-at-least',
  'ph-at-least',
  'ph-at-most',
  'kh-at-least',
  'lighting-at-most',
  'algae-visible-at-most',
  'algae-coverage-at-most',
  'sponge-dirt-at-most',
  'filter-maturity-at-least',
]);

/** Vrai si `condition` porte sur l'eau. */
export function isWaterCondition(condition: ScenarioCondition): condition is WaterCondition {
  return WATER_KINDS.has(condition.kind);
}

/** Vrai si la condition sur l'eau `condition` est remplie par `facts` (bornes incluses). */
export function waterConditionMet(condition: WaterCondition, facts: ScenarioFacts): boolean {
  switch (condition.kind) {
    case 'compound-at-least':
      return facts.compounds[condition.compound] >= condition.mgPerLiter;
    case 'compound-at-most':
      return facts.compounds[condition.compound] <= condition.mgPerLiter;
    case 'temperature-at-most':
      return facts.temperature <= condition.celsius;
    case 'temperature-at-least':
      return facts.temperature >= condition.celsius;
    case 'heater-at-least':
      return facts.heater >= condition.celsius;
    case 'ph-at-least':
      return facts.ph >= condition.ph;
    case 'ph-at-most':
      return facts.ph <= condition.ph;
    case 'kh-at-least':
      return facts.kh >= condition.kh;
    case 'lighting-at-most':
      return facts.lighting <= condition.hours;
    case 'algae-visible-at-most':
      return facts.algaeVisible <= condition.count;
    case 'algae-coverage-at-most':
      return facts.algaeCoverage <= condition.coverage;
    case 'sponge-dirt-at-most':
      return facts.spongeDirt <= condition.dirt;
    case 'filter-maturity-at-least':
      return facts.filterMaturity >= condition.maturity;
  }
}

/**
 * `null` si `mgPerLiter` est une concentration de `compound` qu'une condition peut viser, la raison
 * sinon : dans ]0, max] pour « au moins » (0 serait toujours vrai), dans [0, max[ pour « au plus »
 * (le maximum serait toujours vrai).
 */
function compoundOutOf(
  compound: ScenarioCompound,
  mgPerLiter: number,
  atMost: boolean,
): string | null {
  const max = MAX_CONCENTRATIONS[compound];
  const inside = atMost ? mgPerLiter >= 0 && mgPerLiter < max : mgPerLiter > 0 && mgPerLiter <= max;
  if (Number.isFinite(mgPerLiter) && inside) {
    return null;
  }
  const bounds = atMost ? `[0, ${max}[` : `]0, ${max}]`;
  return `${compound} dans ${bounds} mg/L attendu (reçu : ${mgPerLiter})`;
}

/**
 * `null` si `ph` est un pH qu'une condition peut viser, la raison sinon : dans ]MIN_PH, MAX_PH]
 * pour « au moins » (le minimum serait toujours vrai), dans [MIN_PH, MAX_PH[ pour « au plus ».
 */
function phOutOf(ph: number, atMost: boolean): string | null {
  const inside = atMost ? ph >= MIN_PH && ph < MAX_PH : ph > MIN_PH && ph <= MAX_PH;
  if (Number.isFinite(ph) && inside) {
    return null;
  }
  const bounds = atMost ? `[${MIN_PH}, ${MAX_PH}[` : `]${MIN_PH}, ${MAX_PH}]`;
  return `pH dans ${bounds} attendu (reçu : ${ph})`;
}

/** Raison pour laquelle la condition sur l'eau `condition` ne peut jamais devenir vraie, ou `null`. */
export function waterUnreachable(condition: WaterCondition): string | null {
  switch (condition.kind) {
    case 'temperature-at-most':
    case 'temperature-at-least':
      return outOf(
        condition.celsius,
        MIN_WATER_TEMPERATURE,
        MAX_WATER_TEMPERATURE,
        'température (°C)',
      );
    case 'heater-at-least':
      return outOf(
        condition.celsius,
        MIN_HEATER_TEMPERATURE,
        MAX_HEATER_TEMPERATURE,
        'consigne du chauffage (°C)',
      );
    case 'compound-at-least':
      return compoundOutOf(condition.compound, condition.mgPerLiter, false);
    case 'compound-at-most':
      return compoundOutOf(condition.compound, condition.mgPerLiter, true);
    case 'ph-at-least':
      return phOutOf(condition.ph, false);
    case 'ph-at-most':
      return phOutOf(condition.ph, true);
    case 'kh-at-least':
      return aboveOutOf(condition.kh, MIN_HARDNESS, MAX_HARDNESS, 'KH (°dKH)');
    case 'lighting-at-most':
      return atMostOutOf(condition.hours, MIN_LIGHTING_HOURS, MAX_LIGHTING_HOURS, 'éclairage (h)');
    case 'algae-visible-at-most':
      return countOutOf(condition.count, 0, ALGAE_PATCH_COUNT - 1, 'plaques d’algues visibles');
    case 'algae-coverage-at-most':
      return atMostOutOf(condition.coverage, 0, 1, 'couverture des algues');
    case 'sponge-dirt-at-most':
      return atMostOutOf(condition.dirt, 0, 1, 'encrassement de l’éponge');
    case 'filter-maturity-at-least':
      return strictlyInsideOutOf(condition.maturity, 0, 1, 'maturité du filtre');
  }
}
