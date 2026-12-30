import { MIDNIGHT_HOUR } from './daylight';
import { nightRestFacts } from './scenario-night-rest';

const NEONS = [
  { species: 'neon', health: 0.9 },
  { species: 'neon', health: 0.4 },
] as const;

describe('nightRestFacts : relevé du repos de nuit', () => {
  it('pleine nuit : repos complet, plus basse santé des poissons diurnes', () => {
    expect(nightRestFacts(NEONS, MIDNIGHT_HOUR)).toEqual({ nightRest: 1, diurnalHealth: 0.4 });
  });

  it('heure absente ou non finie : plein jour, aucun repos', () => {
    for (const hour of [null, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(nightRestFacts(NEONS, hour)).toEqual({ nightRest: 0, diurnalHealth: 0.4 });
    }
  });

  it('aucun poisson diurne : relevé nul, même la nuit', () => {
    expect(nightRestFacts([], MIDNIGHT_HOUR)).toEqual({ nightRest: 0, diurnalHealth: 0 });
    expect(nightRestFacts([{ species: 'corydora', health: 1 }], MIDNIGHT_HOUR)).toEqual({
      nightRest: 0,
      diurnalHealth: 0,
    });
  });
});
