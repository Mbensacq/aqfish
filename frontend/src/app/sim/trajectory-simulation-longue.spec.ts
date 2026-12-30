// Simulations longues de `trajectory.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { CORYDORA, NEON } from './species';
import { waterVolume } from './tank';
import { glassStats, recordTrajectories } from './trajectory';
import { createDefaultWorld } from './world';

/**
 * Issue #43 : les poissons nageaient trop loin des vitres (distance minimale ≥ 10 cm relevée
 * par la QA au cycle 9). Relevé sur 60 s (un point tous les 4 pas), graines 1, 42 et
 * 2³² − 1 : avant réglage (`main`, cycle 12), médiane des distances minimales aux vitres
 * 10,5 / 10,8 / 10,6 cm et 0,1 à 0,2 % des positions à moins de 10 cm d'une vitre ; après
 * (`wallMargin` 4 cm, `AVOID_ZONE` 7 cm, naissance inchangée), 9,0 / 8,8 / 9,0 cm et 9 à
 * 15 %. La distance minimale reste supérieure à `wallMargin` (centre jamais plaqué sur la
 * limite de nage) ; l'absence de demi-tour brusque est gardée par `world.spec.ts`.
 * Durée simulée limitée à 60 s : un test plus long charge le processeur pendant que le test
 * de durée de `flocking.spec.ts` s'exécute en parallèle (CI rouge à 300 puis 120 s, PR #54).
 */
describe('distance aux vitres du monde par défaut (#43)', () => {
  const water = waterVolume();
  const steps = Math.round(60 / SIM_DT);

  it.each([1, 42, 0xffffffff])(
    'graine %s, 60 s : longe les vitres de plus près, sans les toucher',
    (seed) => {
      const traces = recordTrajectories(createDefaultWorld(seed), steps, 4);
      // Mesure de #43 sur les mêmes poissons qu'au cycle 13 (néons et guppys) : les corydoras
      // (#31), ajoutés en fin de peuplement, ne changent ni leurs identifiants ni leurs
      // trajectoires (banc entre congénères) ; ils sont vérifiés à part, avec leur marge.
      const stats = glassStats(
        traces.filter((t) => t.species !== 'corydora'),
        water,
        0.1,
      );
      expect(stats.medianMinimum).toBeLessThan(0.095);
      expect(stats.nearFraction).toBeGreaterThan(0.04);
      expect(stats.overallMinimum).toBeGreaterThan(NEON.wallMargin);
      const corydoras = glassStats(
        traces.filter((t) => t.species === 'corydora'),
        water,
        0.1,
      );
      expect(corydoras.overallMinimum).toBeGreaterThan(CORYDORA.wallMargin);
    },
    30_000,
  );
});
