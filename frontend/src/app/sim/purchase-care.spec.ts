// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { ENVIRONMENT_IDS } from './environment';
import { careLines, weeklyCareMinutes } from './purchase-care';

describe('difficulté, entretien et matériel du bac envisagé (#996)', () => {
  it('temps par semaine : croît avec le volume, plus avec des plantes, arrondi à 5 min', () => {
    expect(weeklyCareMinutes(0, false)).toBe(20);
    expect(weeklyCareMinutes(60, false)).toBe(40);
    expect(weeklyCareMinutes(60, true)).toBe(50);
    expect(weeklyCareMinutes(500, false)).toBe(120);
    expect(weeklyCareMinutes(Number.NaN, false)).toBe(20);
    expect(weeklyCareMinutes(-10, false)).toBe(20);
  });

  it('tropical : facile, gestes et matériel chauffage compris', () => {
    const [difficulty, care, equipment] = careLines({
      liters: 60,
      environment: 'tropical',
      hasPlants: true,
    });

    expect(difficulty.level).toBe('favorable');
    expect(difficulty.text).toMatch(/^difficulté facile/);
    expect(care.text).toBe(
      'environ 50 min par semaine : changer 30 % de l’eau chaque semaine, tester l’eau chaque semaine, rincer l’éponge du filtre dans l’eau retirée du bac chaque mois, tailler les plantes toutes les 2 semaines',
    );
    expect(equipment.text).toMatch(/chauffage à thermostat/);
  });

  it('récif : exigeant, avec précautions', () => {
    const [difficulty] = careLines({ liters: 200, environment: 'recif', hasPlants: false });

    expect(difficulty.level).toBe('precautions');
    expect(difficulty.text).toMatch(/salinité 35 ‰/);
  });

  it.each(ENVIRONMENT_IDS)(
    '« %s » : trois lignes, chacune avec une raison et une source lisible',
    (environment) => {
      const lines = careLines({ liters: 100, environment, hasPlants: false });

      expect(lines.map((l) => l.topic)).toEqual(['difficulte', 'entretien', 'materiel']);
      for (const line of lines) {
        expect(line.text.trim()).not.toBe('');
        expect(line.source.trim()).not.toBe('');
        expect(line.source).not.toMatch(/docs\//);
      }
    },
  );
});
