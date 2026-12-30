import { beforeAll, describe, expect, it } from 'vitest';

import { MAX_ROTTEN_SHARE } from './feeder-seed-suite';
import { feederTankRun, type FeederTankRun } from './feeder-run';

/**
 * Tests du distributeur au pas fin au récif par défaut (#1333), un fichier par graine
 * (`world-feeder-recif-graine-1.spec.ts` à `-3`, `-5`, `-6`, `-10`, `-21`, `-25`) : trois jours au pas fin coûtent
 * 9 s en local
 * et plus d'une minute sur la CI (couverture) ; un fichier par graine répartit les simulations
 * sur les processus du job unitaire, au bord de son délai (#1313).
 *
 * Mesures sur `main` avant #1333 (graines 1, 2, 3) : 14, 22 et 26 paillettes pourries sur 45 ;
 * aux graines 2 et 3, les trois clowns à 1,00 dès le deuxième jour. Après : 2, 3 et 5 pourries
 * sur 39 ; clowns de 0,12 à 0,75 en fin de jours 2 et 3.
 *
 * Graines 5, 6 et 10 (#1343) : un clown à 1,00 en fin de jour (graine 5 avant #1344, graines 6
 * et 10 sur `main` au cycle 525). Les paillettes posées au pied de l'anémone lui étaient cachées
 * (`sim/anemone-bond.ts`) et le fond repoussait son point visé (`sim/swim-steering.ts`). Après,
 * graines 1 à 20 : clowns sous 0,7 en fin de jours 2 et 3, au plus 5 pourries sur 39.
 *
 * Graines 21 et 25 (#1356) : un clown à 1,00 en fin de jour 2 à la graine 21 ; à la graine 25,
 * les trois clowns nez contre la face d'un corail qui leur cachait l'anémone, à 1,00 dès le
 * deuxième jour (18 paillettes pourries sur 39). Le retour vers l'anémone contourne maintenant
 * l'obstacle du côté de l'anémone (`sim/swim-steering.ts`). Cycle 529, graines 1 à 24, 31, 42,
 * 77, 99, 123 : clowns sous 0,7 en fin de jours 2 et 3, au plus 8 pourries sur 39. Graine 25 :
 * un clown restait coincé après la ration du premier jour (6 pourries sur 39), nez contre un bloc
 * collé à la vitre ; au retour, un clown au contact d'un obstacle s'en écarte maintenant selon la
 * face qu'il touche (`sim/swim-steering.ts`, cycle 530). Graines 1 à 25, 31, 42, 77, 99, 123 :
 * clowns sous 0,7 en fin de jours 2 et 3, au plus 4 pourries sur 39 (graine 25 : 1).
 */

/** Jours simulés : trois (critère 2 de #1333). */
const DAYS = 3;

/** Délai d'une simulation de trois jours au pas fin : large, la CI mesure la couverture. */
const FINE_STEP_TEST_MS = 400_000;

/** Faim des poissons-clowns en fin de jour sous ce seuil, jours 2 et 3 (critère 2 de #1333). */
const MAX_CLOWN_HUNGER = 0.9;

/** Enregistre les tests du distributeur au récif pour la graine `seed`. */
export function describeReefFeederSeed(seed: number): void {
  describe(`distributeur au pas fin au récif par défaut, graine ${seed} (#1333, #1343)`, () => {
    let run: FeederTankRun;

    beforeAll(() => {
      run = feederTankRun('recif', seed, DAYS);
    }, FINE_STEP_TEST_MS);

    it('chaque poisson-clown finit les jours 2 et 3 sous 0,9 de faim', () => {
      expect(run.dayEnd).toHaveLength(DAYS);
      for (const day of run.dayEnd.slice(1)) {
        const clowns = day.filter((animal) => animal.species === 'clown');
        expect(clowns.length).toBe(3);
        for (const clown of clowns) {
          expect(clown.hunger).toBeLessThan(MAX_CLOWN_HUNGER);
        }
      }
    });

    it('au plus 18 % des paillettes lâchées pourrissent sur trois jours', () => {
      // 13 paillettes par ration (`feederRation`), trois rations.
      expect(run.dropped).toBe(39);
      expect(run.rotten).toBeLessThanOrEqual(run.dropped * MAX_ROTTEN_SHARE);
    });
  });
}
