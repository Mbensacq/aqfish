import { describe, expect, it } from 'vitest';

import { ENVIRONMENT_IDS, ENVIRONMENTS } from '../../sim/environment';
import { FIRST_TANK_STEPS } from '../../sim/first-tank-path';
import { FR } from '../i18n/catalog-fr';
import { MILIEU_NAMES } from '../welcome/welcome';
import { FIRST_TANK_STEP_KEYS } from './step-texts';

/**
 * Textes venus de la simulation (#1010, ADR 0212) : en français, le catalogue reprend mot pour
 * mot les étapes du parcours et les noms des milieux, pour que l'interface française reste
 * identique au pixel près.
 */
describe('textes de la simulation passés au catalogue', () => {
  it('étapes du parcours : mêmes textes en français que la simulation', () => {
    for (const step of FIRST_TANK_STEPS) {
      const keys = FIRST_TANK_STEP_KEYS[step.id];
      expect(FR[keys.title]).toBe(step.title);
      expect(FR[keys.action]).toBe(step.action);
      expect(FR[keys.why]).toBe(step.why);
      expect(FR[keys.link]).toBe(step.link.label);
    }
  });

  it('chaque étape a ses propres clés', () => {
    const keys = Object.values(FIRST_TANK_STEP_KEYS).flatMap((step) => [
      step.title,
      step.action,
      step.why,
    ]);
    expect(new Set(keys).size).toBe(keys.length);
    expect(Object.keys(FIRST_TANK_STEP_KEYS)).toEqual(FIRST_TANK_STEPS.map((step) => step.id));
  });

  it('noms des milieux : mêmes textes en français que la simulation', () => {
    for (const id of ENVIRONMENT_IDS) {
      expect(FR[MILIEU_NAMES[id]]).toBe(ENVIRONMENTS[id].name);
    }
  });
});
