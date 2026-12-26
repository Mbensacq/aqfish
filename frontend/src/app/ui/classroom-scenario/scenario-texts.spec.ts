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
        expect(FR[keys.steps[step.id].hint], `${scenario.id}/${step.id}`).toBe(step.hint);
      }
    }
  });

  it('chaque consigne a ses propres clés', () => {
    const keys = Object.values(SCENARIO_KEYS).flatMap((scenario) =>
      Object.values(scenario.steps).flatMap((step) => [
        step.title,
        step.action,
        step.why,
        step.hint,
      ]),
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
    ...Object.values(keys.steps).flatMap((step) => [step.title, step.action, step.why, step.hint]),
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

describe('indices des consignes (#1180)', () => {
  const steps = CLASSROOM_SCENARIOS.flatMap((scenario) =>
    scenario.steps.map((step) => ({
      scenario: scenario.id,
      step,
      key: SCENARIO_KEYS[scenario.id].steps[step.id].hint,
    })),
  );

  it('chaque consigne de chaque scénario a un indice, en français et en anglais', () => {
    expect(steps.length).toBeGreaterThan(0);
    for (const { scenario, step, key } of steps) {
      const label = `${scenario}/${step.id}`;
      expect(step.hint.trim(), label).not.toBe('');
      expect(FR[key].trim(), label).not.toBe('');
      expect(EN[key].trim(), label).not.toBe('');
      // Un indice n'est pas une copie de la consigne.
      expect(step.hint, label).not.toBe(step.action);
    }
  });

  it('aucun indice ne contient de valeur numérique de réglage : aucun chiffre', () => {
    for (const { scenario, step, key } of steps) {
      const label = `${scenario}/${step.id}`;
      expect(FR[key], label).not.toMatch(/\d/);
      expect(EN[key], label).not.toMatch(/\d/);
    }
  });

  it('le test des chiffres repère bien une valeur, entière ou décimale', () => {
    expect('Réglez le chauffage à 24 °C.').toMatch(/\d/);
    expect('Up to 6.8.').toMatch(/\d/);
  });
});

describe('textes de « Le courant de la rivière » (#1202)', () => {
  const keys = SCENARIO_KEYS['courant-riviere'];
  const promised: readonly MessageKey[] = [keys.goal, keys.conclusion, keys.steps['strong'].title];

  it('ne promettent pas une tête tournée vers l’amont, que la simulation ne montre pas', () => {
    for (const key of promised) {
      expect(FR[key], key).not.toMatch(/face au courant|se tourne/);
      expect(EN[key], key).not.toMatch(/fac(e|es|ing) the current|turns? upstream/);
    }
  });

  it('promettent ce qui se voit : le banc remonte et se tient côté amont', () => {
    expect(FR[keys.goal]).toContain('remonte vers l’amont');
    expect(EN[keys.goal]).toContain('moves upstream');
    expect(FR[keys.conclusion]).toContain('en amont');
    expect(EN[keys.conclusion]).toContain('keep upstream');
  });

  it('le repas : donné le courant réglé à fort, un repas plus tôt coche déjà la consigne', () => {
    const action = keys.steps['food'].action;
    expect(FR[action]).toContain('courant réglé à fort');
    expect(FR[action]).toContain('plus tôt');
    expect(EN[action]).toContain('current set to strong');
    expect(EN[action]).toContain('earlier');
  });

  it('le test repère bien la promesse retirée', () => {
    expect('nagent face au courant').toMatch(/face au courant|se tourne/);
    expect('it turns upstream').toMatch(/fac(e|es|ing) the current|turns? upstream/);
  });
});

describe('indice de « La feuille de catappa », consigne des feuilles (#1256)', () => {
  const key = SCENARIO_KEYS['catappa'].steps['leaves'].hint;

  it('dit que deux feuilles posées avant le test s’épuisent, et d’en poser une troisième', () => {
    expect(FR[key]).toContain('avant le test de l’eau');
    expect(FR[key]).toContain('un jour et demi de jeu');
    expect(FR[key]).toContain('une troisième');
    expect(EN[key]).toContain('before the water test');
    expect(EN[key]).toContain('a day and a half of play');
    expect(EN[key]).toContain('a third one');
  });

  it('garde le chemin du bouton, dans les deux langues', () => {
    expect(FR[key]).toContain('Réglages, partie Soins et produits');
    expect(EN[key]).toContain('Settings, Care and products');
  });
});

describe('textes de « Chacun son régime » : gestes conseillés (#1316)', () => {
  const { steps } = SCENARIO_KEYS['chacun-son-regime'];
  const keys = scenarioTextKeys('chacun-son-regime');
  const feedingKeys: readonly MessageKey[] = [steps['relief'].action, steps['check'].hint];

  it('aucun texte ne conseille de nourrir à l’écart du centre', () => {
    for (const key of keys) {
      expect(FR[key], key).not.toMatch(/nourri\w* (près|à côté) d/i);
      expect(EN[key], key).not.toMatch(/feed\w* (near|next to|close to)/i);
    }
  });

  it('les repas répétés renvoient au bouton « Nourrir » ou à la touche G', () => {
    for (const key of feedingKeys) {
      expect(FR[key], key).toContain('le bouton « Nourrir » ou la touche G');
      expect(EN[key], key).toContain('the “Feed” button or the G key');
    }
  });

  it('la première consigne ne promet pas de vérifier la nourriture ; les paillettes sont lentes', () => {
    expect(FR[steps['read'].action]).toContain('Tout repas coche cette consigne');
    expect(EN[steps['read'].action]).toContain('Any meal ticks this step');
    expect(FR[steps['relief'].hint]).toContain('plus lentement');
    expect(EN[steps['relief'].hint]).toContain('more slowly');
  });

  it('le test repère bien le conseil retiré', () => {
    expect('nourrissez près des otocinclus').toMatch(/nourri\w* (près|à côté) d/i);
    expect('feed near the otocinclus').toMatch(/feed\w* (near|next to|close to)/i);
  });
});
