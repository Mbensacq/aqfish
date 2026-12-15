import type { ClassroomScenario } from '../../sim/classroom-scenario';
import { exportScenario, scenarioFileName } from '../../sim/scenario-import';
import type { Translate } from '../i18n/i18n';
import { scenarioDisplayTexts } from './scenario-display-texts';

/**
 * `scenario` avec ses textes dans la langue de `t` (#1209) : ceux du catalogue
 * (`SCENARIO_KEYS`), résolus en texte brut, à la place de ceux de la simulation. Le reste
 * (bac de départ, conditions, niveau, durée) est repris tel quel.
 */
export function localizedScenario(scenario: ClassroomScenario, t: Translate): ClassroomScenario {
  const texts = scenarioDisplayTexts(scenario, { imported: false, t });
  return {
    ...scenario,
    title: texts.title,
    goal: texts.goal,
    conclusion: texts.conclusion,
    steps: scenario.steps.map((step) => ({ ...step, ...texts.steps[step.id] })),
  };
}

/**
 * « Exporter ce scénario » (#1209) : télécharge `scenario`, textes dans la langue de `t`, en
 * JSON indenté que « Importer un scénario » relit (`parseScenario`), nommé
 * `scenario-<id>.json`. Même mécanisme que l'export des mesures (#1116) : lien vers un `Blob`,
 * cliqué puis libéré. Rien du bac enregistré n'y figure (`exportScenario`). Renvoie `false` si
 * le document n'a pas de fenêtre ou si la création du fichier échoue.
 */
export function downloadScenario(
  doc: Document,
  scenario: ClassroomScenario,
  t: Translate,
): boolean {
  const win = doc.defaultView;
  if (!win) {
    return false;
  }
  try {
    const text = exportScenario(localizedScenario(scenario, t));
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = win.URL.createObjectURL(blob);
    const link = doc.createElement('a');
    link.href = url;
    link.download = scenarioFileName(scenario.id);
    link.click();
    win.setTimeout(() => win.URL.revokeObjectURL(url), 0);
    return true;
  } catch {
    return false;
  }
}
