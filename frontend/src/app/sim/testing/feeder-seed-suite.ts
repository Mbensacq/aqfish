import { describe, expect, it } from 'vitest';

import { feederRun } from './feeder-run';

/**
 * Tests de la ration au pas fin pour une autre graine que la graine 1 (#1308), un fichier par
 * graine (`world-feeder-graine-2.spec.ts`, `world-feeder-graine-3.spec.ts`) : une simulation de
 * trois jours coûte 35 à 40 s en local, et deux dans un même fichier pesaient sur un seul
 * processus du job unitaire de la CI, au bord de son délai (#1313).
 */

/** Jours simulés : trois, comme la graine 1, car le critère 4 de #1308 porte sur trois jours. */
const DAYS = 3;

/** Délai d'un test de trois jours au pas fin (35 à 40 s en local) : au moins dix fois plus. */
const FINE_STEP_TEST_MS = 400_000;

/**
 * Part des granulés lâchés qui peut pourrir sur trois jours, par graine (critère 4 de #1308,
 * révisé par Planif au cycle 513 à 15 %, puis à 18 % par la revue de la PR #1335, cycle 515).
 * Mesures du cycle 515, graines 1 à 9 : `main` de 9,3 à 17,1 % (moyenne 13,0 %, 17,1 % aux
 * graines 4 et 7), PR #1335 de 10,0 à 17,1 % (moyenne 13,3 %) ; à la seule graine 3, 14 pourris
 * sur 135 sur `main`, 22 avec la remontée d'air, 21 sans. 15 % par graine tombait dans ce bruit ;
 * 18 % attrape encore le comportement d'avant #1308 (28 à 30 sur 135, 21 à 22 %).
 */
export const MAX_ROTTEN_SHARE = 0.18;

/**
 * Part des granulés lâchés qui peut pourrir sur trois jours dans le bac tropical par défaut, par
 * graine : 25 %, révisé au cycle 527 (revue de la PR #1357, commentaire sur #1308). Mesures du
 * cycle 527, graines 1 à 9 : `main` de 7,2 à 29,8 % (graine 5 : 42 sur 141), 214 pourris sur
 * 1 249 au total (17,1 %) ; avec la parade du guppy (#1327), de 8,5 à 23,4 %, 214 sur 1 250
 * (17,1 %). Le total ne bouge pas, mais chaque graine bascule de plusieurs points au moindre
 * changement de trajectoire des guppys (qui mange quel granulé) : 18 % par graine mesurait ce
 * bruit. Le comportement d'avant #1308 (21 à 22 %) n'est plus attrapé ici ; il l'est par la faim
 * des corydoras (1,00 dès le deuxième jour, test voisin) et l'ammoniaque (`world-feeder.spec.ts`).
 * Le récif garde `MAX_ROTTEN_SHARE`.
 */
export const MAX_ROTTEN_SHARE_TROPICAL = 0.25;

/** Enregistre les tests de la ration au pas fin pour la graine `seed`. */
export function describeFeederSeed(seed: number): void {
  describe(`part du fond de la ration au pas fin, graine ${seed} (#1308)`, () => {
    // Avant #1308 : les corydoras à 1,00 dès le deuxième jour à toutes les graines essayées.
    it(
      'faim moyenne des corydoras sous 0,9 à chaque heure des jours 2 et 3 ; bac sous 0,8',
      () => {
        const { coryHunger, dayEndHunger } = feederRun(seed, DAYS);
        expect(coryHunger).toHaveLength(DAYS * 24);
        for (const mean of coryHunger.slice(24)) {
          expect(mean).toBeLessThan(0.9);
        }
        for (const mean of dayEndHunger) {
          expect(mean).toBeLessThan(0.8);
        }
      },
      FINE_STEP_TEST_MS,
    );

    // Critère 4 de #1308, révisé (cycles 513, 515 et 527, `MAX_ROTTEN_SHARE_TROPICAL`) : au plus
    // 25 % de pourris sur trois jours.
    it(
      'au plus 25 % des granulés lâchés pourrissent sur trois jours',
      () => {
        const { dropped, rotten } = feederRun(seed, DAYS);
        expect(dropped).toBeGreaterThan(0);
        expect(rotten).toBeLessThanOrEqual(dropped * MAX_ROTTEN_SHARE_TROPICAL);
      },
      FINE_STEP_TEST_MS,
    );
  });
}
