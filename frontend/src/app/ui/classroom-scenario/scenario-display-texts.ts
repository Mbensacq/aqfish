import type { ClassroomScenario } from '../../sim/classroom-scenario';
import type { Translate } from '../i18n/i18n';
import { SCENARIO_KEYS } from './scenario-texts';

/** Textes d'une consigne, prêts à afficher. */
export interface ScenarioStepTexts {
  readonly title: string;
  readonly action: string;
  readonly why: string;
  readonly hint: string;
}

/** Textes d'un scénario, prêts à afficher (panneau et bilan). */
export interface ScenarioDisplayTexts {
  readonly title: string;
  readonly goal: string;
  readonly conclusion: string;
  /** Par identifiant de consigne. */
  readonly steps: Readonly<Record<string, ScenarioStepTexts>>;
}

/**
 * Textes affichés de `scenario` (#1194) : ceux du catalogue dans la langue choisie pour un
 * scénario proposé (`SCENARIO_KEYS`), ceux du scénario lui-même pour un scénario importé d'un
 * fichier (`imported`) ou sans clés. Un texte importé est une donnée non fiable : le gabarit
 * l'insère par interpolation, donc en texte, jamais en HTML.
 */
export function scenarioDisplayTexts(
  scenario: ClassroomScenario,
  options: { readonly imported: boolean; readonly t: Translate },
): ScenarioDisplayTexts {
  const keys = options.imported ? undefined : SCENARIO_KEYS[scenario.id];
  const { t } = options;
  const steps: Record<string, ScenarioStepTexts> = {};
  for (const step of scenario.steps) {
    const stepKeys = keys?.steps[step.id];
    steps[step.id] = stepKeys
      ? {
          title: t(stepKeys.title),
          action: t(stepKeys.action),
          why: t(stepKeys.why),
          hint: t(stepKeys.hint),
        }
      : { title: step.title, action: step.action, why: step.why, hint: step.hint };
  }
  if (!keys) {
    return { title: scenario.title, goal: scenario.goal, conclusion: scenario.conclusion, steps };
  }
  return { title: t(keys.title), goal: t(keys.goal), conclusion: t(keys.conclusion), steps };
}
