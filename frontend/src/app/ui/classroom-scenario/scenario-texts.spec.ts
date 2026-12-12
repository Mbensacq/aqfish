import { describe, expect, it } from 'vitest';

import { CLASSROOM_SCENARIOS } from '../../sim/classroom-scenarios';
import { FR } from '../i18n/catalog-fr';
import { SCENARIO_KEYS } from './scenario-texts';

/**
 * Textes venus de la simulation (#1117, ADR 0212) : en français, le catalogue reprend mot pour
 * mot le titre, les consignes et la conclusion de chaque scénario.
 */
describe('textes des scénarios guidés passés au catalogue', () => {
  it('chaque scénario a ses clés, et mêmes textes en français que la simulation', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      const keys = SCENARIO_KEYS[scenario.id];
      expect(FR[keys.title]).toBe(scenario.title);
      expect(FR[keys.conclusion]).toBe(scenario.conclusion);
      // Fiche de l'enseignant (#1146) : un scénario sans but traduit fait échouer ce test.
      expect(keys.goal, scenario.id).toBeDefined();
      expect(FR[keys.goal], scenario.id).toBe(scenario.goal);
      expect(Object.keys(keys.steps)).toEqual(scenario.steps.map((step) => step.id));
      for (const step of scenario.steps) {
        expect(FR[keys.steps[step.id].title]).toBe(step.title);
        expect(FR[keys.steps[step.id].action]).toBe(step.action);
        expect(FR[keys.steps[step.id].why]).toBe(step.why);
      }
    }
  });

  it('chaque consigne a ses propres clés', () => {
    const keys = Object.values(SCENARIO_KEYS).flatMap((scenario) =>
      Object.values(scenario.steps).flatMap((step) => [step.title, step.action, step.why]),
    );
    expect(new Set(keys).size).toBe(keys.length);
  });
});
