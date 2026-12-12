import { describe, expect, it } from 'vitest';

import {
  ALGAE_LIGHT_SCENARIO,
  ALGAE_LIGHT_START_NITRATE,
  CLASSROOM_SCENARIOS,
} from '../../sim/classroom-scenarios';
import { EN } from '../i18n/catalog-en';
import { FR } from '../i18n/catalog-fr';
import type { MessageKey } from '../i18n/catalog-fr';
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

/** Nombres d'un texte, virgule ou point décimal ramenés au point, triés. */
function numbersOf(text: string): string[] {
  return (text.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(',', '.')).sort();
}

/** Toutes les clés de texte d'un scénario : titre, but, conclusion, puis chaque consigne. */
function scenarioTextKeys(id: string): MessageKey[] {
  const keys = SCENARIO_KEYS[id];
  return [
    keys.title,
    keys.goal,
    keys.conclusion,
    ...Object.values(keys.steps).flatMap((step) => [step.title, step.action, step.why]),
  ];
}

describe('valeurs des scénarios guidés dans les deux langues (#1153)', () => {
  it('« Trop de lumière » cite les nitrates de départ de sa constante, en français et en anglais', () => {
    const key = SCENARIO_KEYS['trop-de-lumiere'].steps['note'].why;
    const note = ALGAE_LIGHT_SCENARIO.steps.find((step) => step.id === 'note');
    expect(note?.why).toContain(`(${ALGAE_LIGHT_START_NITRATE} mg/L)`);
    expect(FR[key]).toContain(`(${ALGAE_LIGHT_START_NITRATE} mg/L)`);
    expect(EN[key]).toContain(`(${ALGAE_LIGHT_START_NITRATE} mg/L)`);
  });

  it('chaque texte anglais cite les mêmes nombres que le texte français', () => {
    for (const scenario of CLASSROOM_SCENARIOS) {
      for (const key of scenarioTextKeys(scenario.id)) {
        expect(numbersOf(EN[key]), key).toEqual(numbersOf(FR[key]));
      }
    }
  });
});
