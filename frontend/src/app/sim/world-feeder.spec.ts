import { describe, expect, it } from 'vitest';

import { COMPOUND_THRESHOLDS, levelOf } from './water-quality';
import { feederRun } from './testing/feeder-run';
import {
  describeFeederSeed,
  describeFeederSeedPool,
  MAX_ROTTEN_SHARE_TROPICAL,
} from './testing/feeder-seed-suite';

/**
 * Jours de jeu simulés au pas fin par les tests de la ration de la graine 1 (#1296, #1308) : le
 * premier part d'un bac où personne n'a encore mangé ; les deux suivants montrent que chaque
 * ration tient la faim basse, celle des corydoras comprise. Une seule simulation, partagée par
 * les tests (`feederRun`) : le job unitaire de la CI est au bord de son délai (#1313).
 */
const FINE_STEP_DAYS = 3;

/**
 * Délai d'un test qui simule trois jours de jeu au pas fin (25 à 40 s en local sur deux cœurs) :
 * au moins dix fois la durée locale (`docs/PIEGES.md`, tests longs).
 */
const FINE_STEP_TEST_MS = 400_000;

// Tests courts de la ration : `feeder-ration.spec.ts` (#1358), dans la passe avec couverture.
describe('ration du distributeur réglée sur le bac (#1296)', () => {
  it(
    'pas fin, bac tropical par défaut, une ration par jour : faim moyenne sous 0,8 trois jours de suite',
    () => {
      const { ammoniaBefore, dayEndHunger, world } = feederRun(1, FINE_STEP_DAYS);
      // Avant #1296 : 0,9 à 1 dès le premier jour (granulés tombés au coin, pas mangés).
      for (const mean of dayEndHunger) {
        expect(mean).toBeLessThan(0.8);
      }
      expect(dayEndHunger).toHaveLength(FINE_STEP_DAYS);
      expect(world.feeder!.stock).toBe(14 - FINE_STEP_DAYS);
      // Les rations sont mangées ou pourries : aucun granulé ne reste au fond.
      expect(world.food).toHaveLength(0);
      expect(world.water.ammonia).toBeGreaterThan(ammoniaBefore);
    },
    FINE_STEP_TEST_MS,
  );
});

describe('part du fond de la ration au pas fin (#1308)', () => {
  // Avant #1308 : les corydoras à 1,00 dès le deuxième jour, toute la ration mangée en pleine
  // eau ou posée sur la roche du coin, au-dessus de leur tranche de repas.
  it(
    'graine 1 : faim moyenne des corydoras sous 0,9 à chaque heure des jours 2 et 3',
    () => {
      const { coryHunger, dayEndHunger } = feederRun(1, FINE_STEP_DAYS);
      expect(coryHunger).toHaveLength(FINE_STEP_DAYS * 24);
      for (const mean of coryHunger.slice(24)) {
        expect(mean).toBeLessThan(0.9);
      }
      // Les autres poissons ne sont pas affamés en échange (critère de #1296).
      for (const mean of dayEndHunger) {
        expect(mean).toBeLessThan(0.8);
      }
    },
    FINE_STEP_TEST_MS,
  );

  it(
    'graine 1 : granulés pourris sur trois jours, paillettes hors de la roche du coin',
    () => {
      const { dropped, rotten } = feederRun(1, FINE_STEP_DAYS);
      // Sur la roche du coin (avant le glissement du point d'arrivée) : 30 pourris sur 135 ; au
      // sol libre à mi-chemin : 15. Garde-fou par graine (`MAX_ROTTEN_SHARE_TROPICAL`, #1336) :
      // au plus 30 % des granulés lâchés pourrissent sur trois jours ; le critère 4 de #1308
      // porte sur la moyenne de graines (fin de ce fichier, `world-feeder-graines-4-6.spec.ts`).
      // 136 depuis #1315 : la ration suit la faim du jour, et les corydoras prennent mieux la
      // nourriture posée au pied du décor. 137 depuis #1327 : les guppys mâles paradent, les
      // repas du bac se répartissent autrement. 139 depuis #222 : les diurnes se reposent la nuit
      // plus près du fond.
      expect(dropped).toBe(139);
      expect(rotten).toBeLessThanOrEqual(dropped * MAX_ROTTEN_SHARE_TROPICAL);
    },
    FINE_STEP_TEST_MS,
  );

  it(
    'graine 1 : l’ammoniaque reste en zone correcte à chaque heure des trois jours',
    () => {
      for (const value of feederRun(1, FINE_STEP_DAYS).ammonia) {
        expect(levelOf(value, COMPOUND_THRESHOLDS.ammonia)).toBe('bonne');
      }
    },
    FINE_STEP_TEST_MS,
  );
});

// Graines 2 et 3, puis moyenne des graines 1 à 3 sur les deux premières rations des mêmes
// simulations de trois jours (#1368) : aucune simulation de plus que les tests par graine.
describeFeederSeed(2);
describeFeederSeed(3);
describeFeederSeedPool([1, 2, 3], FINE_STEP_DAYS);
