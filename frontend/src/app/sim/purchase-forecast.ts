import { algaeCoverage } from './algae';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import {
  advanceEcosystemInPlace,
  ecosystemLiters,
  ECOSYSTEM_STEP_SECONDS,
  feedAnimalsInPlace,
} from './ecosystem-step';
import { startFilterCyclingInPlace } from './filter-maturation';
import { rinseFilterInPlace } from './filter-rinse';
import { isWaterCycled } from './first-tank-path';
import { MAINTENANCE_PERIOD_DAYS } from './maintenance';
import { plannedWorld, type PlannedTankInput } from './planned-tank';
import { changeWaterInPlace, WATER_CHANGE_SHARE, type MutableWaterState } from './water';
import { WATER_QUALITIES, waterQuality, type WaterQuality } from './water-quality';
import { cloneWorld } from './world';
import type { MutableWorld } from './world-types';

/**
 * Trois mois en accéléré du verdict « avant d'acheter » (issue #996, ADR 0209,
 * `docs/EDITION-GRAND-PUBLIC.md` § 3) : le bac envisagé est mis en eau avec un filtre neuf
 * (`sim/filter-maturation.ts`), cycle **sans animal** jusqu'à ce que l'eau soit prête
 * (`isWaterCycled`, comme le parcours « Mon premier aquarium »), puis reçoit les animaux et
 * l'entretien normal (un repas par jour de jeu, 30 % d'eau changée chaque semaine,
 * `docs/EDITION-GRAND-PUBLIC.md` § 8 ; éponge du filtre rincée dans l'eau du bac à la période du
 * calendrier, `MAINTENANCE_PERIOD_DAYS.filter`, #1163) jusqu'au 90ᵉ jour. Le pas est celui des scénarios de
 * l'écosystème (`advanceEcosystemInPlace`). Pur et déterministe : aucun hasard hors de la graine
 * fixe du bac, aucune horloge.
 */

/** Durée totale, en jours de jeu (cyclage compris). */
export const FORECAST_DAYS = 90;

/** Durée d'un jour de jeu, en secondes simulées. */
const DAY_SECONDS = DEFAULT_DAY_LENGTH_SECONDS;

/** Pic d'un composé après l'arrivée des animaux : valeur (mg/L) et jour de jeu (1 à 90). */
export interface ForecastPeak {
  readonly value: number;
  readonly day: number;
}

/** Ce qui s'est passé pendant les trois mois. */
export interface PurchaseForecast {
  /** Jour de jeu où l'eau est prête et les animaux arrivent ; `null` : jamais dans les 90 jours. */
  readonly animalsDay: number | null;
  /** Jour de jeu où le filtre est mûr (fin du cyclage) ; `null` : pas dans les 90 jours. */
  readonly filterMatureDay: number | null;
  /** Nombre d'animaux arrivés, et encore vivants au 90ᵉ jour. */
  readonly animalsIn: number;
  readonly animalsLeft: number;
  readonly ammonia: ForecastPeak;
  readonly nitrite: ForecastPeak;
  readonly nitrate: ForecastPeak;
  /** Pire qualité de l'eau avec les animaux (« bonne » s'il n'y en a pas). */
  readonly worstQuality: WaterQuality;
  /** Premier jour où l'eau n'est plus « bonne » avec les animaux ; `null` : jamais. */
  readonly firstWatchDay: number | null;
  /** Santé la plus basse d'un animal, dans [0, 1] (1 sans animal). */
  readonly minHealth: number;
  /** Couverture d'algues la plus haute, dans [0, 1]. */
  readonly maxAlgae: number;
  /** Qualité de l'eau au 90ᵉ jour. */
  readonly finalQuality: WaterQuality;
}

function higherPeak(peak: ForecastPeak, value: number, day: number): ForecastPeak {
  return value > peak.value ? { value, day } : peak;
}

/** Relevé des jours avec animaux. */
class ForecastRecorder {
  ammonia: ForecastPeak = { value: 0, day: 0 };
  nitrite: ForecastPeak = { value: 0, day: 0 };
  nitrate: ForecastPeak = { value: 0, day: 0 };
  worst = 0;
  firstWatchDay: number | null = null;
  minHealth = 1;
  maxAlgae = 0;

  record(world: MutableWorld, day: number): void {
    const { water } = world;
    this.ammonia = higherPeak(this.ammonia, water.ammonia, day);
    this.nitrite = higherPeak(this.nitrite, water.nitrite, day);
    this.nitrate = higherPeak(this.nitrate, water.nitrate, day);
    const quality = waterQuality(water, world.environment);
    this.worst = Math.max(this.worst, WATER_QUALITIES.indexOf(quality));
    if (this.firstWatchDay === null && quality !== 'bonne') {
      this.firstWatchDay = day;
    }
    for (const animal of world.entities) {
      this.minHealth = Math.min(this.minHealth, animal.health);
    }
    this.maxAlgae = Math.max(this.maxAlgae, algaeCoverage(water.algae));
  }
}

/** Avance `world` d'un jour de jeu au volume `liters` ; repas en début de journée si `fed`. */
function advanceDay(world: MutableWorld, liters: number, fed: boolean): void {
  if (fed) {
    feedAnimalsInPlace(world, liters);
  }
  advanceEcosystemInPlace(world, DAY_SECONDS, { stepSeconds: ECOSYSTEM_STEP_SECONDS, liters });
}

/** Volume du plan, ou celui du monde si le plan n'en donne pas d'utilisable. */
function forecastLiters(plan: PlannedTankInput, world: MutableWorld): number {
  return Number.isFinite(plan.liters) && plan.liters > 0 ? plan.liters : ecosystemLiters(world);
}

/** Cyclage sans animal : jour où l'eau est prête (au plus `FORECAST_DAYS`), et l'eau d'alors. */
function cycleEmptyTank(plan: PlannedTankInput): { day: number; world: MutableWorld } {
  const world = cloneWorld(plannedWorld(plan, { withAnimals: false }));
  const liters = forecastLiters(plan, world);
  startFilterCyclingInPlace(world.water as MutableWaterState);
  let day = 0;
  while (day < FORECAST_DAYS && !isWaterCycled(world.water)) {
    advanceDay(world, liters, false);
    day++;
  }
  return { day, world };
}

/**
 * Trois mois en accéléré du bac `plan` (voir l'en-tête du module). Sans animal, le relevé
 * s'arrête au cyclage (`animalsIn` 0, eau « bonne »).
 * @throws RangeError si une plante n'est pas du catalogue.
 */
export function purchaseForecast(plan: PlannedTankInput): PurchaseForecast {
  const cycled = cycleEmptyTank(plan);
  const world = cloneWorld(plannedWorld(plan));
  world.water = { ...cycled.world.water };
  const ready = isWaterCycled(world.water);
  const animalsIn = ready ? world.entities.length : 0;
  if (!ready) {
    world.entities = [];
  }
  const liters = forecastLiters(plan, world);
  const recorder = new ForecastRecorder();
  let filterMatureDay: number | null = world.water.cycling === true ? null : cycled.day;
  for (let day = cycled.day + 1; day <= FORECAST_DAYS; day++) {
    if (ready && (day - cycled.day) % MAINTENANCE_PERIOD_DAYS.waterChange === 0) {
      changeWaterInPlace(world.water as MutableWaterState, world.environment, WATER_CHANGE_SHARE);
    }
    if (ready && (day - cycled.day) % MAINTENANCE_PERIOD_DAYS.filter === 0) {
      rinseFilterInPlace(world.water as MutableWaterState, 'bac');
    }
    advanceDay(world, liters, ready);
    if (filterMatureDay === null && world.water.cycling !== true) {
      filterMatureDay = day;
    }
    if (ready) {
      recorder.record(world, day);
    }
  }
  return Object.freeze({
    animalsDay: ready ? cycled.day : null,
    filterMatureDay,
    animalsIn,
    animalsLeft: world.entities.length,
    ammonia: recorder.ammonia,
    nitrite: recorder.nitrite,
    nitrate: recorder.nitrate,
    worstQuality: WATER_QUALITIES[recorder.worst],
    firstWatchDay: recorder.firstWatchDay,
    minHealth: recorder.minHealth,
    maxAlgae: recorder.maxAlgae,
    finalQuality: waterQuality(world.water, world.environment),
  });
}
