// @vitest-environment node
import { plantCartelLine } from './plant-cartel';
import { PLANT_SPECIES, plantSpecies } from './plant-species';

describe('plantCartelLine (#948)', () => {
  it('dit le besoin de lumière et les animaux qui mangent la plante, en une ligne', () => {
    expect(plantCartelLine(plantSpecies('egeria-densa'))).toBe(
      'Lumière : moyen · mangée par : koï, poisson rouge.',
    );
    expect(plantCartelLine(plantSpecies('anubias-nana'))).toBe(
      'Lumière : faible, tolère l’ombre · mangée par : aucun animal du jeu.',
    );
    expect(plantCartelLine(plantSpecies('cabomba'))).toBe(
      'Lumière : fort, pousse mal sous un éclairage court · mangée par : poisson rouge.',
    );
  });

  it('une seule ligne pour chaque espèce du catalogue', () => {
    for (const species of PLANT_SPECIES) {
      const line = plantCartelLine(species);
      expect(line).not.toContain('\n');
      expect(line.startsWith('Lumière : ')).toBe(true);
    }
  });
});
