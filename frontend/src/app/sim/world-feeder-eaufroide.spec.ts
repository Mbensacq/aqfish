import { beforeAll, describe, expect, it } from 'vitest';

import { feederTankRun, type FeederTankRun } from './testing/feeder-run';

/**
 * Distributeur au pas fin au bac d'eau froide par défaut (#1333), trois jours, graines 1 à 3 :
 * fichier séparé du récif (`world-feeder-recif.spec.ts`) pour répartir les simulations sur les
 * processus du job unitaire de la CI (#1313). Avant #1333 : 15 paillettes lâchées en trois
 * jours, toutes pourries sur le sable, et l'axolotl à 1,00 (il ne cherche pas les granulés).
 */

const DAYS = 3;
const FINE_STEP_TEST_MS = 400_000;
const SEEDS = [1, 2, 3] as const;

describe('distributeur au pas fin au bac d’eau froide par défaut (#1333)', () => {
  let runs: FeederTankRun[] = [];

  beforeAll(() => {
    runs = SEEDS.map((seed) => feederTankRun('eaufroide', seed, DAYS));
  }, FINE_STEP_TEST_MS);

  it('axolotl seul, qui ne cherche pas les granulés : rien n’est lâché, rien ne pourrit', () => {
    for (const { dropped, rotten, dayEnd } of runs) {
      expect(dayEnd.at(-1)!.every((animal) => animal.species === 'axolotl')).toBe(true);
      expect(dropped).toBe(0);
      expect(rotten).toBe(0);
    }
  });
});
