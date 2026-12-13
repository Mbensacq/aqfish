import { algaeCoverage } from '../algae';
import { DEFAULT_DAY_LENGTH_SECONDS } from '../daylight';
import {
  advanceEcosystemInPlace,
  ECOSYSTEM_STEP_SECONDS,
  feedAnimalsInPlace,
} from '../ecosystem-step';
import { rinseFilterInPlace } from '../filter-rinse';
import { MAINTENANCE_PERIOD_DAYS } from '../maintenance';
import { changeWaterInPlace, WATER_CHANGE_SHARE, type MutableWaterState } from '../water';
import { WATER_QUALITIES, waterQuality, type WaterQuality } from '../water-quality';
import { cloneWorld } from '../world';
import type { World } from '../world-types';

/**
 * Harnais des scénarios de référence de l'écosystème (issue #799, `docs/ECOSYSTEME.md` § 4) :
 * un bac, un entretien, une durée ; le harnais fait tourner le bac à gros pas
 * (`sim/ecosystem-step.ts`) et relève ce qu'il faut pour juger de l'issue (pics, qualité de
 * l'eau, santé, algues). Ce n'est pas une spec : l'importer n'enregistre aucun test. Hors du
 * build de l'application (`tsconfig.app.json`) et des mutants (`stryker.config.json`).
 */

const NO_PEAK: ScenarioPeak = { value: 0, day: 0 };

/** Durée d'un jour de jeu, en secondes simulées. */
export const SCENARIO_DAY_SECONDS = DEFAULT_DAY_LENGTH_SECONDS;

/** Entretien d'un scénario. */
export interface ScenarioCare {
  /**
   * Période des repas, en secondes simulées, multiple de `ECOSYSTEM_STEP_SECONDS` ; absente :
   * jamais nourri.
   */
  readonly feedEverySeconds?: number;
  /**
   * Période des changements d'eau, en jours de jeu, dont la durée est un multiple de
   * `ECOSYSTEM_STEP_SECONDS` ; absente : jamais.
   */
  readonly waterChangeEveryDays?: number;
  /** Part d'eau changée, dans [0, 1] (défaut : `WATER_CHANGE_SHARE`). */
  readonly waterChangeShare?: number;
  /**
   * Période des rinçages de l'éponge du filtre dans l'eau du bac (#1163), en jours de jeu, dont
   * la durée est un multiple de `ECOSYSTEM_STEP_SECONDS` ; absente : jamais rincée.
   */
  readonly filterRinseEveryDays?: number;
}

/**
 * Rinçage de l'éponge d'un bac « bien entretenu » (#1163) : une fois par quinzaine de jeu, plus souvent
 * que le calendrier d'entretien (`MAINTENANCE_PERIOD_DAYS.filter`, 30 jours).
 */
export const FORTNIGHT_RINSE_DAYS = 14;

/**
 * Entretien normal (`docs/EDITION-GRAND-PUBLIC.md` § 8) : un repas par jour de jeu (faim recalée
 * sur le jour de jeu, issue #964, ADR 0203 ; un repas par minute simulée avant) et changement
 * d'eau à la période du calendrier d'entretien (`MAINTENANCE_PERIOD_DAYS.waterChange`), de la
 * part par défaut ; éponge rincée dans l'eau du bac à la période du calendrier
 * (`MAINTENANCE_PERIOD_DAYS.filter`, #1163).
 */
export const NORMAL_CARE: ScenarioCare = {
  feedEverySeconds: SCENARIO_DAY_SECONDS,
  waterChangeEveryDays: MAINTENANCE_PERIOD_DAYS.waterChange,
  waterChangeShare: WATER_CHANGE_SHARE,
  filterRinseEveryDays: MAINTENANCE_PERIOD_DAYS.filter,
};

/** Scénario : bac de départ (jamais modifié), volume imposé, entretien, durée. */
export interface EcosystemScenario {
  readonly world: World;
  /** Volume d'eau imposé, en litres (défaut : celui du monde). */
  readonly liters?: number;
  readonly care: ScenarioCare;
  /** Durée, en jours de jeu. */
  readonly days: number;
}

/** Pic d'un composé : valeur maximale (mg/L) et jour de jeu où elle est atteinte. */
export interface ScenarioPeak {
  readonly value: number;
  readonly day: number;
}

/** Relevé d'un scénario, après chaque pas long. */
export interface ScenarioRecord {
  readonly ammonia: ScenarioPeak;
  readonly nitrite: ScenarioPeak;
  readonly nitrate: ScenarioPeak;
  /** Pire qualité de l'eau rencontrée. */
  readonly worstQuality: WaterQuality;
  /**
   * Premier jour de jeu (fractionnaire) où l'eau n'est plus « bonne » (« à surveiller » ou
   * pire, #962) ; `null` : jamais.
   */
  readonly firstWatchDay: number | null;
  /** Premier jour de jeu (fractionnaire) où l'eau est « mauvaise » ; `null` : jamais. */
  readonly firstBadDay: number | null;
  /** Santé la plus basse d'un animal. */
  readonly minHealth: number;
  /** Couverture d'algues la plus haute (`algaeCoverage`). */
  readonly maxAlgae: number;
  /** Bac à la fin du scénario. */
  readonly world: World;
}

/**
 * Fait tourner `scenario` et renvoie son relevé. Déterministe : aucun hasard.
 * @throws RangeError si une période d'entretien ne tombe pas sur un pas long (`ScenarioCare`).
 */
export function runScenario(scenario: EcosystemScenario): ScenarioRecord {
  const world = cloneWorld(scenario.world);
  const { care, liters } = scenario;
  const step = ECOSYSTEM_STEP_SECONDS;
  const total = Math.round((scenario.days * SCENARIO_DAY_SECONDS) / step);
  const feedEvery = periodInSteps('feedEverySeconds', care.feedEverySeconds ?? 0);
  const changeEvery = periodInSteps(
    'waterChangeEveryDays',
    (care.waterChangeEveryDays ?? 0) * SCENARIO_DAY_SECONDS,
  );
  const rinseEvery = periodInSteps(
    'filterRinseEveryDays',
    (care.filterRinseEveryDays ?? 0) * SCENARIO_DAY_SECONDS,
  );
  const share = care.waterChangeShare ?? WATER_CHANGE_SHARE;
  const recorder = new Recorder();
  for (let i = 0; i < total; i++) {
    if (feedEvery > 0 && i % feedEvery === 0) {
      feedAnimalsInPlace(world, liters);
    }
    if (changeEvery > 0 && i > 0 && i % changeEvery === 0) {
      changeWaterInPlace(world.water as MutableWaterState, world.environment, share);
    }
    if (rinseEvery > 0 && i > 0 && i % rinseEvery === 0) {
      rinseFilterInPlace(world.water as MutableWaterState, 'bac');
    }
    advanceEcosystemInPlace(world, step, { liters });
    recorder.record(world, ((i + 1) * step) / SCENARIO_DAY_SECONDS);
  }
  return recorder.result(world);
}

/**
 * Période `seconds` en nombre de pas longs (0 : jamais). Une période qui ne tombe pas sur un
 * pas ne déclencherait l'action qu'au premier pas, en silence : elle est refusée.
 * @throws RangeError si `seconds` est négative, non finie, ou pas un multiple de
 * `ECOSYSTEM_STEP_SECONDS`.
 */
function periodInSteps(name: string, seconds: number): number {
  const steps = seconds / ECOSYSTEM_STEP_SECONDS;
  if (!(steps >= 0) || !Number.isInteger(steps)) {
    throw new RangeError(
      `${name} doit donner un multiple positif de ${ECOSYSTEM_STEP_SECONDS} s (reçu : ${seconds} s)`,
    );
  }
  return steps;
}

/** Relevé en cours d'un scénario. */
class Recorder {
  private readonly peaks = { ammonia: NO_PEAK, nitrite: NO_PEAK, nitrate: NO_PEAK };
  private worst = 0;
  private firstWatchDay: number | null = null;
  private firstBadDay: number | null = null;
  private minHealth = 1;
  private maxAlgae = 0;

  record(world: World, day: number): void {
    for (const compound of ['ammonia', 'nitrite', 'nitrate'] as const) {
      if (world.water[compound] > this.peaks[compound].value) {
        this.peaks[compound] = { value: world.water[compound], day };
      }
    }
    const quality = waterQuality(world.water, world.environment);
    this.worst = Math.max(this.worst, WATER_QUALITIES.indexOf(quality));
    if (this.firstWatchDay === null && quality !== 'bonne') {
      this.firstWatchDay = day;
    }
    if (this.firstBadDay === null && quality === 'mauvaise') {
      this.firstBadDay = day;
    }
    for (const animal of world.entities) {
      this.minHealth = Math.min(this.minHealth, animal.health);
    }
    this.maxAlgae = Math.max(this.maxAlgae, algaeCoverage(world.water.algae));
  }

  result(world: World): ScenarioRecord {
    return {
      ...this.peaks,
      worstQuality: WATER_QUALITIES[this.worst],
      firstWatchDay: this.firstWatchDay,
      firstBadDay: this.firstBadDay,
      minHealth: this.minHealth,
      maxAlgae: this.maxAlgae,
      world,
    };
  }
}
