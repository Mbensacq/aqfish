import { beforeAll, describe, expect, it } from 'vitest';

import { feederTankRun, type FeederTankRun } from './testing/feeder-run';
import { createDefaultWorld } from './world';
import { feederRationPellets } from './world-feeder';

/**
 * Distributeur au bac d'eau froide par défaut (#1333). Avant : 15 paillettes lâchées en trois
 * jours, toutes pourries sur le sable, et l'axolotl à 1,00 (il ne cherche pas les granulés).
 * La ration ne dépend que des espèces présentes (`feederRation`) : nulle aux graines 1 à 3 ;
 * une seule simulation au pas fin (graine 1, trois jours) le confirme, le job unitaire de la CI
 * étant au bord de son délai (#1313).
 */

const DAYS = 3;
const FINE_STEP_TEST_MS = 400_000;

describe('distributeur au bac d’eau froide par défaut (#1333)', () => {
  let run: FeederTankRun;

  beforeAll(() => {
    run = feederTankRun('eaufroide', 1, DAYS);
  }, FINE_STEP_TEST_MS);

  it('graines 1 à 3 : axolotls seuls, ration nulle', () => {
    for (const seed of [1, 2, 3]) {
      const { entities } = createDefaultWorld(seed, 'eaufroide');
      expect(entities.every((animal) => animal.species === 'axolotl')).toBe(true);
      expect(feederRationPellets(entities)).toBe(0);
    }
  });

  it('graine 1, trois jours au pas fin : rien n’est lâché, rien ne pourrit', () => {
    expect(run.dayEnd).toHaveLength(DAYS);
    expect(run.dropped).toBe(0);
    expect(run.rotten).toBe(0);
  });
});
