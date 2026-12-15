import {
  conditionMet,
  scenarioFacts,
  scenarioStartWorld,
  startScenario,
  unreachable,
  type ClassroomScenario,
  type ScenarioCondition,
} from './classroom-scenario';
import {
  invalidLevelOrDuration,
  isScenarioLevel,
  MAX_SCENARIO_MINUTES,
  MIN_SCENARIO_MINUTES,
} from './scenario-level';
import { invalidStart } from './scenario-start-check';

/**
 * Validation d'un scénario guidé (#1117, ADR 0214), à part de `sim/classroom-scenario.ts` : un
 * scénario proposé est vérifié par les tests (`validateScenario`, message français des journaux
 * de test), un scénario importé par `parseScenario` (`scenarioProblem`, défaut sans texte que
 * l'interface compose dans sa langue, #1204). Pur, ne lève jamais.
 */

/** Résultat de la validation d'un scénario. */
export type ScenarioValidation =
  { readonly ok: true } | { readonly ok: false; readonly error: string };

/**
 * Défaut d'un scénario relevé par `validateScenario`, sous forme de clés et de valeurs (#1204) :
 * l'interface en compose le message dans sa langue (refus d'un scénario importé).
 */
export type ScenarioProblem =
  | { readonly kind: 'level'; readonly received: string }
  | {
      readonly kind: 'duration';
      readonly min: number;
      readonly max: number;
      readonly received: number;
    }
  | { readonly kind: 'missing-goal' }
  | { readonly kind: 'no-step' }
  | { readonly kind: 'duplicate-step-ids' }
  | { readonly kind: 'invalid-start' }
  | {
      readonly kind: 'unreachable';
      readonly step: string;
      readonly condition: ScenarioCondition['kind'];
    }
  | { readonly kind: 'already-met'; readonly step: string };

/** Défaut et message français de `validateScenario` (journaux des tests, jamais affiché). */
interface ScenarioDefect {
  readonly problem: ScenarioProblem;
  readonly error: string;
}

function metaDefect(scenario: ClassroomScenario): ScenarioDefect | null {
  const meta = invalidLevelOrDuration(scenario.level, scenario.durationMinutes);
  if (meta === null) {
    return null;
  }
  const problem: ScenarioProblem = isScenarioLevel(scenario.level)
    ? {
        kind: 'duration',
        min: MIN_SCENARIO_MINUTES,
        max: MAX_SCENARIO_MINUTES,
        received: scenario.durationMinutes,
      }
    : { kind: 'level', received: String(scenario.level).slice(0, 40) };
  return { problem, error: `${scenario.id} : ${meta}` };
}

function shapeDefect(scenario: ClassroomScenario): ScenarioDefect | null {
  if (scenario.goal.trim() === '') {
    const error = `${scenario.id} : but de la fiche de l’enseignant manquant`;
    return { problem: { kind: 'missing-goal' }, error };
  }
  if (scenario.steps.length === 0) {
    return { problem: { kind: 'no-step' }, error: `${scenario.id} : aucune consigne` };
  }
  const ids = scenario.steps.map((step) => step.id);
  if (new Set(ids).size !== ids.length) {
    const error = `${scenario.id} : identifiants de consignes en double`;
    return { problem: { kind: 'duplicate-step-ids' }, error };
  }
  const start = invalidStart(scenario.start);
  if (start !== null) {
    const error = `${scenario.id} : bac de départ invalide, ${start}`;
    return { problem: { kind: 'invalid-start' }, error };
  }
  return null;
}

function stepsDefect(scenario: ClassroomScenario): ScenarioDefect | null {
  const facts = scenarioFacts(scenarioStartWorld(scenario));
  const progress = startScenario(scenario, facts);
  for (const step of scenario.steps) {
    const where = `${scenario.id}, ${step.id}`;
    const reason = unreachable(step.condition);
    if (reason !== null) {
      const problem = {
        kind: 'unreachable',
        step: step.id,
        condition: step.condition.kind,
      } as const;
      return { problem, error: `${where} : impossible à atteindre, ${reason}` };
    }
    if (conditionMet(step.condition, progress, facts)) {
      const problem = { kind: 'already-met', step: step.id } as const;
      return { problem, error: `${where} : déjà vraie sur le bac de départ` };
    }
  }
  return null;
}

function scenarioDefect(scenario: ClassroomScenario): ScenarioDefect | null {
  return metaDefect(scenario) ?? shapeDefect(scenario) ?? stepsDefect(scenario);
}

/** Défaut de `scenario` (`validateScenario`), `null` s'il est valide (#1204). Ne lève jamais. */
export function scenarioProblem(scenario: ClassroomScenario): ScenarioProblem | null {
  return scenarioDefect(scenario)?.problem ?? null;
}

/**
 * Valide `scenario` : niveau connu et durée estimée dans les bornes (#1147), au moins une consigne,
 * identifiants uniques, bac de départ dans les bornes
 * (consigne du chauffage, température de l'eau, ammoniaque, nitrites, nitrates, pH, éclairage,
 * algues, porteurs des points blancs, encrassement de l'éponge, restes de nourriture),
 * chaque condition atteignable (bornes de la simulation) et **fausse** sur le bac de départ
 * (sinon la consigne se cocherait seule). Ne lève jamais.
 */
export function validateScenario(scenario: ClassroomScenario): ScenarioValidation {
  const defect = scenarioDefect(scenario);
  return defect === null ? { ok: true } : { ok: false, error: defect.error };
}
