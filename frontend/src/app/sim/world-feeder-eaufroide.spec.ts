import { beforeAll, describe, expect, it } from 'vitest';

import { feederTankRun, type FeederTankRun } from './testing/feeder-run';
import { createDefaultWorld } from './world';
import { feederRationPellets } from './world-feeder';
import { STARVING_HUNGER } from './wellbeing';

/**
 * Distributeur au bac d'eau froide par défaut. Avant #1333 : 15 paillettes en trois jours, toutes
 * pourries ; de #1333 à #1395 : rien, l'axolotl ne cherchait pas les granulés. Depuis #1395, il
 * aspire ceux du fond : trois granulés par jour pour deux axolotls. Depuis #1411, leur faim compte
 * dans leur santé : les graines 10, 12 et 27 avaient un axolotl affamé un à quatre jours. Peu de
 * graines et de jours, le job unitaire de la CI étant au bord de son délai (#1313).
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

  it.each([10, 12, 27])(
    'graine %i, quatre jours au pas fin : aucun axolotl affamé, affaibli ni mort (#1411)',
    (seed) => {
      const { dayEnd } = feederTankRun('eaufroide', seed, 4);
      expect(dayEnd).toHaveLength(4);
      for (const day of dayEnd) {
        expect(day).toHaveLength(2);
        for (const { hunger, health } of day) {
          expect(hunger).toBeLessThan(STARVING_HUNGER);
          // Une faim maximale entre deux relevés laisserait une santé entamée.
          expect(health).toBe(1);
        }
      }
    },
    FINE_STEP_TEST_MS,
  );
});
