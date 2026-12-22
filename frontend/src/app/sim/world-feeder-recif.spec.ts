import { beforeAll, describe, expect, it } from 'vitest';

import { MAX_ROTTEN_SHARE } from './testing/feeder-seed-suite';
import { feederTankRun, type FeederTankRun } from './testing/feeder-run';

/**
 * Distributeur au pas fin au récif par défaut (#1333) : trois jours, une ration à 9 h (bac d'eau
 * froide : `world-feeder-eaufroide.spec.ts`). Fichier séparé de `world-feeder.spec.ts` (délai du job unitaire de la CI, #1313) ;
 * une simulation par bac et par graine, partagée par `beforeAll` (9 s environ chacune en local).
 *
 * Mesures sur `main` avant #1333 (graines 1, 2, 3) : au récif, 14, 22 et 26 paillettes
 * pourries sur 45 ; aux graines 2 et 3, les trois clowns à 1,00 dès le deuxième jour ; à l'eau
 * froide, 15 paillettes lâchées en trois jours, toutes pourries, et l'axolotl à 1,00. Après :
 * 2, 3 et 5 pourries sur 39 ; clowns de 0,12 à 0,75 en fin de jours 2 et 3 ; à l'eau froide,
 * rien n'est lâché.
 */

/** Jours simulés : trois (critères 2 et 3 de #1333). */
const DAYS = 3;

/** Délai d'une simulation de trois jours au pas fin : large, la CI mesure la couverture. */
const FINE_STEP_TEST_MS = 400_000;

/** Faim des poissons-clowns en fin de jour sous ce seuil, jours 2 et 3 (critère 2 de #1333). */
const MAX_CLOWN_HUNGER = 0.9;

const SEEDS = [1, 2, 3] as const;

describe('distributeur au pas fin au récif par défaut (#1333)', () => {
  const runs = new Map<number, FeederTankRun>();

  beforeAll(() => {
    for (const seed of SEEDS) {
      runs.set(seed, feederTankRun('recif', seed, DAYS));
    }
  }, FINE_STEP_TEST_MS);

  for (const seed of SEEDS) {
    it(`graine ${seed} : chaque poisson-clown finit les jours 2 et 3 sous 0,9 de faim`, () => {
      const { dayEnd } = runs.get(seed)!;
      expect(dayEnd).toHaveLength(DAYS);
      for (const day of dayEnd.slice(1)) {
        const clowns = day.filter((animal) => animal.species === 'clown');
        expect(clowns.length).toBe(3);
        for (const clown of clowns) {
          expect(clown.hunger).toBeLessThan(MAX_CLOWN_HUNGER);
        }
      }
    });

    it(`graine ${seed} : au plus 18 % des paillettes lâchées pourrissent sur trois jours`, () => {
      const { dropped, rotten } = runs.get(seed)!;
      // 13 paillettes par ration (`feederRation`), trois rations.
      expect(dropped).toBe(39);
      expect(rotten).toBeLessThanOrEqual(dropped * MAX_ROTTEN_SHARE);
    });
  }
});
