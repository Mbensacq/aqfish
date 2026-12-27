import { beforeAll, describe, expect, it } from 'vitest';

import { feederTankRun, type FeederTankRun } from './testing/feeder-run';
import { createDefaultWorld } from './world';
import { feederRationPellets } from './world-feeder';

/**
 * Distributeur au bac d'eau froide par défaut. Avant #1333 : 15 paillettes en trois jours, toutes
 * pourries ; de #1333 à #1395 : rien, l'axolotl ne cherchait pas les granulés. Depuis #1395, il
 * aspire ceux du fond : trois granulés par jour pour deux axolotls. Une seule simulation au pas
 * fin (graine 1, trois jours), le job unitaire de la CI étant au bord de son délai (#1313).
 */

const DAYS = 3;
const FINE_STEP_TEST_MS = 400_000;

describe('distributeur au bac d’eau froide par défaut (#1333, #1395)', () => {
  let run: FeederTankRun;

  beforeAll(() => {
    run = feederTankRun('eaufroide', 1, DAYS);
  }, FINE_STEP_TEST_MS);

  it('graines 1 à 3 : deux axolotls, trois granulés par ration', () => {
    for (const seed of [1, 2, 3]) {
      const { entities } = createDefaultWorld(seed, 'eaufroide');
      expect(entities.map((animal) => animal.species)).toEqual(['axolotl', 'axolotl']);
      expect(feederRationPellets(entities)).toBe(3);
    }
  });

  it('graine 1, trois jours au pas fin : presque tout est mangé, aucun axolotl affamé', () => {
    expect(run.dayEnd).toHaveLength(DAYS);
    expect(run.dropped).toBe(3 * DAYS);
    // Au plus un granulé par jour (l'arrondi de la ration) pourrit.
    expect(run.rotten).toBeLessThanOrEqual(DAYS);
    for (const day of run.dayEnd.slice(1)) {
      for (const { hunger } of day) {
        expect(hunger).toBeLessThan(0.8);
      }
    }
  });
});
