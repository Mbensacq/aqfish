import type {
  ScenarioCompound,
  ScenarioFacts,
  ScenarioProgress,
  ScenarioView,
} from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS, HOURS_PER_DAY } from './daylight';
import type { ScenarioCurve } from './scenario-curve';

/**
 * Bilan imprimable d'un scénario guidé (#1134, ADR 0214, lot 8) : ce qu'un élève rend une fois le
 * scénario terminé. Fonctions pures : les pics se suivent relevé après relevé, et le bilan ne
 * contient que le scénario, ses consignes réussies, la durée de jeu, ces pics et la courbe de la
 * grandeur suivie (`sim/scenario-curve.ts`, #1148). Ni nom de bac,
 * ni date, ni rien qui désigne l'élève : rien n'est envoyé, la page s'imprime telle quelle.
 *
 * Les pics viennent de la session et non de l'historique de l'eau (`sim/water-history.ts`) :
 * l'historique ne couvre que 24 h de jeu, un scénario peut durer plusieurs jours.
 */

/** Plus petite et plus grande valeur relevées. */
export interface ScenarioRange {
  readonly min: number;
  readonly max: number;
}

/** Valeurs extrêmes relevées depuis le début du scénario. */
export interface ScenarioPeaks {
  /** Plus forte concentration de chaque composé azoté, en mg/L. */
  readonly compounds: Readonly<Record<ScenarioCompound, number>>;
  /** Température de l'eau, en °C. */
  readonly temperature: ScenarioRange;
  readonly ph: ScenarioRange;
}

/** Contenu du bilan : uniquement des données du scénario et des mesures du bac. */
export interface ScenarioReport {
  /** Identifiant du scénario. */
  readonly scenario: string;
  /** Identifiants des consignes réussies, dans l'ordre. */
  readonly steps: readonly string[];
  /**
   * Heures de jeu écoulées depuis le début du scénario (jamais négatives), à la longueur de
   * journée de l'horloge du bac (`DEFAULT_DAY_LENGTH_SECONDS`).
   */
  readonly gameHours: number;
  readonly peaks: ScenarioPeaks;
  /** Courbe de la grandeur suivie par le scénario (#1148). */
  readonly curve: ScenarioCurve;
}

/** Valeur prise en compte : une mesure non finie est ignorée. */
function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

/** Pics d'un scénario qui commence à l'instantané `facts` (non finie : 0). */
export function startPeaks(facts: ScenarioFacts): ScenarioPeaks {
  const temperature = finiteOr(facts.temperature, 0);
  const ph = finiteOr(facts.ph, 0);
  return {
    compounds: {
      ammonia: finiteOr(facts.compounds.ammonia, 0),
      nitrite: finiteOr(facts.compounds.nitrite, 0),
      nitrate: finiteOr(facts.compounds.nitrate, 0),
    },
    temperature: { min: temperature, max: temperature },
    ph: { min: ph, max: ph },
  };
}

/** Intervalle `range` élargi à `value` ; le même objet s'il la contient déjà ou si elle n'est pas finie. */
function widen(range: ScenarioRange, value: number): ScenarioRange {
  if (!Number.isFinite(value) || (value >= range.min && value <= range.max)) {
    return range;
  }
  return { min: Math.min(range.min, value), max: Math.max(range.max, value) };
}

/**
 * Pics `peaks` mis à jour par le relevé `facts`. Renvoie le même objet si rien ne change (la
 * session évite ainsi de notifier ses lecteurs à chaque relevé).
 */
export function updatePeaks(peaks: ScenarioPeaks, facts: ScenarioFacts): ScenarioPeaks {
  const ammonia = Math.max(peaks.compounds.ammonia, finiteOr(facts.compounds.ammonia, 0));
  const nitrite = Math.max(peaks.compounds.nitrite, finiteOr(facts.compounds.nitrite, 0));
  const nitrate = Math.max(peaks.compounds.nitrate, finiteOr(facts.compounds.nitrate, 0));
  const temperature = widen(peaks.temperature, facts.temperature);
  const ph = widen(peaks.ph, facts.ph);
  const compoundsSame =
    ammonia === peaks.compounds.ammonia &&
    nitrite === peaks.compounds.nitrite &&
    nitrate === peaks.compounds.nitrate;
  if (compoundsSame && temperature === peaks.temperature && ph === peaks.ph) {
    return peaks;
  }
  return {
    compounds: compoundsSame ? peaks.compounds : { ammonia, nitrite, nitrate },
    temperature,
    ph,
  };
}

/** Ce que le bilan lit du scénario en cours. */
export interface ScenarioReportInput {
  readonly view: ScenarioView;
  readonly progress: ScenarioProgress;
  readonly peaks: ScenarioPeaks;
  readonly curve: ScenarioCurve;
  /** Temps simulé du dernier relevé, en secondes. */
  readonly time: number;
}

/**
 * Bilan du scénario, ou `null` tant qu'il n'est pas terminé (une consigne reste à faire) : le
 * bouton d'impression n'existe qu'une fois toutes les consignes réussies.
 */
export function scenarioReport(input: ScenarioReportInput): ScenarioReport | null {
  const { view, progress, peaks, curve, time } = input;
  if (view.current !== null) {
    return null;
  }
  const elapsed = time - progress.startedAt;
  return {
    scenario: view.scenario.id,
    steps: view.scenario.steps.slice(0, view.done).map((step) => step.id),
    gameHours:
      Number.isFinite(elapsed) && elapsed > 0
        ? (elapsed * HOURS_PER_DAY) / DEFAULT_DAY_LENGTH_SECONDS
        : 0,
    peaks,
    curve,
  };
}
