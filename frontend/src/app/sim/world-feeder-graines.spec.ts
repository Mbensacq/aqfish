import { describe, expect, it } from 'vitest';

import { feederRun } from './testing/feeder-run';

/**
 * Jours de jeu simulés au pas fin pour les graines 2 et 3 (#1308) : deux, le premier part d'un
 * bac où personne n'a encore mangé, le second est le premier jour nourri. La graine 1 en
 * simule trois (`world-feeder.spec.ts`) ; trois jours ici aussi dépassaient le délai de
 * 20 min du job unitaire de la CI (#1313).
 */
const DAYS = 2;

/** Délai d'un test de deux jours au pas fin (15 à 25 s en local) : au moins dix fois plus. */
const FINE_STEP_TEST_MS = 300_000;

describe('part du fond de la ration au pas fin, autres graines (#1308)', () => {
  // Avant #1308 : les corydoras à 1,00 dès le deuxième jour à toutes les graines essayées.
  it.each([2, 3])(
    'graine %i : faim moyenne des corydoras sous 0,9 à chaque heure du jour 2 ; bac sous 0,8',
    (seed) => {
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

  // Relevés exacts des granulés pourris sur deux jours (critère 4 de #1308 pas encore tenu,
  // voir `world-feeder.spec.ts`).
  it.each([
    [2, 90, 14],
    [3, 90, 9],
  ])(
    'graine %i : %i granulés lâchés, %i pourris sur deux jours',
    (seed, dropped, rotten) => {
      const run = feederRun(seed, DAYS);
      expect({ dropped: run.dropped, rotten: run.rotten }).toEqual({ dropped, rotten });
    },
    FINE_STEP_TEST_MS,
  );
});
