import { beforeAll, describe, expect, it } from 'vitest';

import { feederRun, type FeederRun } from './feeder-run';

/**
 * Tests de la ration au pas fin pour une autre graine que la graine 1 (#1308). Les graines 2 et
 * 3 et la moyenne des graines 1 à 3 sont dans `world-feeder.spec.ts`, avec la graine 1 : la
 * moyenne lit les deux premières rations de leurs simulations de trois jours, sans en refaire
 * (#1368). Moyenne des graines 4 à 6 : `world-feeder-graines-4-6.spec.ts`. Avec `isolate:
 * false`, le cache des simulations ne se partage qu'entre fichiers d'un même processus
 * (`docs/PIEGES.md`) : une moyenne doit être dans le fichier qui simule ses graines.
 */

/** Jours simulés : trois, comme la graine 1, car le critère 4 de #1308 porte sur trois jours. */
const DAYS = 3;

/** Délai d'un test de trois jours au pas fin (35 à 40 s en local) : au moins dix fois plus. */
const FINE_STEP_TEST_MS = 400_000;

/**
 * Part des paillettes lâchées qui peut pourrir sur trois jours au récif par défaut, par graine
 * (`testing/feeder-reef-suite.ts`). Historique (critère 4 de #1308 au bac tropical,
 * révisé par Planif au cycle 513 à 15 %, puis à 18 % par la revue de la PR #1335, cycle 515).
 * Mesures du cycle 515, graines 1 à 9 : `main` de 9,3 à 17,1 % (moyenne 13,0 %, 17,1 % aux
 * graines 4 et 7), PR #1335 de 10,0 à 17,1 % (moyenne 13,3 %) ; à la seule graine 3, 14 pourris
 * sur 135 sur `main`, 22 avec la remontée d'air, 21 sans. 15 % par graine tombait dans ce bruit ;
 * 18 % attrape encore le comportement d'avant #1308 (28 à 30 sur 135, 21 à 22 %).
 */
export const MAX_ROTTEN_SHARE = 0.18;

/**
 * Garde-fou par graine du bac tropical par défaut : au plus 30 % des granulés lâchés pourrissent,
 * sur trois jours (graines 1 à 3) comme sur les deux premières rations (`describeFeederSeedPool`).
 * Relevé de 25 % (cycle 527) à 30 % au cycle 532 (#1336) : chaque graine bascule de plusieurs
 * points au moindre changement de trajectoire des guppys (qui mange quel granulé). Mesures du
 * cycle 532 sur `main`, trois jours, graines 1 à 9 : de 8,5 à 23,4 % (graine 1 : 32 sur 137) ;
 * deux rations : de 2,1 à 23,7 %. Le comportement d'avant #1308 (paillettes sur la roche du coin)
 * n'est pas attrapé graine par graine (de 18,8 à 32,0 % sur trois jours) : il l'est par la
 * moyenne de trois graines (`MAX_ROTTEN_POOL_SHARE`), la faim des corydoras (1,00 dès le
 * deuxième jour, test voisin) et l'ammoniaque (`world-feeder.spec.ts`). Le récif garde
 * `MAX_ROTTEN_SHARE`.
 */
export const MAX_ROTTEN_SHARE_TROPICAL = 0.3;

/**
 * Rations comptées par la moyenne de graines (`describeFeederSeedPool`) : deux, soit deux jours
 * au pas fin (bac mis en eau à midi, ration à 9 h, granulés mangés ou pourris avant midi). Le
 * deuxième jour sépare mieux les deux comportements que le troisième, pour un tiers de calcul en
 * moins (mesures de `MAX_ROTTEN_POOL_SHARE`).
 */
export const POOL_DAYS = 2;

/**
 * Part des granulés lâchés qui peut pourrir sur les deux premières rations, tous granulés de
 * trois graines ensemble (#1336) : 18 %. Mesures du cycle 532, pourris sur lâchés :
 *
 * | Graines | `main`          | avant #1308 (roche du coin) |
 * |---------|-----------------|-----------------------------|
 * | 1 à 3   | 42/274 (15,3 %) | 65/278 (23,4 %)             |
 * | 4 à 6   | 38/277 (13,7 %) | 58/273 (21,2 %)             |
 * | 7 à 9   | 39/285 (13,7 %) | 66/283 (23,3 %)             |
 *
 * Par graine, `main` va de 2,1 à 23,7 % et l'ancien comportement de 15,6 à 31,5 % : les deux se
 * recouvrent. Trois graines ensemble ne se recouvrent plus, avec trois points de marge de chaque
 * côté. Une moyenne de trois graines par fichier, et non de six : un fichier tourne dans un seul
 * processus, et ses simulations s'enchaînent (`docs/PIEGES.md`, job unitaire).
 */
export const MAX_ROTTEN_POOL_SHARE = 0.18;

/** Délai de la moyenne : une simulation de deux jours au pas fin par graine. */
const POOL_TEST_MS = 3 * FINE_STEP_TEST_MS;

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

    // Garde-fou par graine (`MAX_ROTTEN_SHARE_TROPICAL`, #1336) : au plus 30 % de pourris sur
    // trois jours. Le critère 4 de #1308 porte sur la moyenne de graines (`describeFeederSeedPool`).
    it(
      'au plus 30 % des granulés lâchés pourrissent sur trois jours',
      () => {
        const { dropped, rotten } = feederRun(seed, DAYS);
        expect(dropped).toBeGreaterThan(0);
        expect(rotten).toBeLessThanOrEqual(dropped * MAX_ROTTEN_SHARE_TROPICAL);
      },
      FINE_STEP_TEST_MS,
    );
  });
}

/** Granulés lâchés et pourris pendant les `POOL_DAYS` premiers jours d'une simulation. */
interface PoolCounts {
  readonly dropped: number;
  readonly rotten: number;
}

/**
 * Enregistre le critère 4 de #1308 sur la moyenne des graines `seeds` (#1336) : tous granulés
 * des deux premières rations ensemble, au plus `MAX_ROTTEN_POOL_SHARE` pourrissent ; chaque
 * graine reste sous le garde-fou `MAX_ROTTEN_SHARE_TROPICAL`. `runDays` (au moins
 * `POOL_DAYS`) : durée des simulations lues, celle des autres tests du fichier pour reprendre
 * leurs simulations (#1368) ; les deux premières rations y sont les mêmes, au granulé près.
 */
export function describeFeederSeedPool(seeds: readonly number[], runDays = POOL_DAYS): void {
  if (!Number.isInteger(runDays) || runDays < POOL_DAYS) {
    throw new RangeError(`moyenne de graines : au moins ${POOL_DAYS} jours (reçu : ${runDays})`);
  }
  describe(`part pourrie de deux rations au pas fin, graines ${seeds.join(', ')} (#1336)`, () => {
    let runs: readonly PoolCounts[];

    beforeAll(
      () => {
        runs = seeds.map((seed) => poolCounts(feederRun(seed, runDays)));
      },
      (runDays / POOL_DAYS) * POOL_TEST_MS,
    );

    it('au plus 18 % des granulés des trois graines pourrissent', () => {
      const rotten = runs.reduce((sum, run) => sum + run.rotten, 0);
      const dropped = runs.reduce((sum, run) => sum + run.dropped, 0);
      // Une ration de 45 granulés par jour et par graine au moins (`feederRation`).
      expect(dropped).toBeGreaterThanOrEqual(seeds.length * POOL_DAYS * 45);
      expect(rotten).toBeLessThanOrEqual(dropped * MAX_ROTTEN_POOL_SHARE);
    });

    it('au plus 30 % des granulés de chaque graine pourrissent', () => {
      for (const run of runs) {
        expect(run.rotten).toBeLessThanOrEqual(run.dropped * MAX_ROTTEN_SHARE_TROPICAL);
      }
    });
  });
}

/** Granulés des `POOL_DAYS` premiers jours de `run`. */
function poolCounts(run: FeederRun): PoolCounts {
  return {
    dropped: run.dayEndDropped[POOL_DAYS - 1],
    rotten: run.dayEndRotten[POOL_DAYS - 1],
  };
}
