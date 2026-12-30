// Simulations longues de `anemone-bond.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { describe, expect, it } from 'vitest';
import { advanceInPlace, cloneWorld, createDefaultWorld } from './world';
import { worldAnemoneHomes } from './world-features';

describe('retour du poisson-clown vers son anémone (#1356)', () => {
  // Graine 25 : les trois clowns, partis de l'autre côté d'un corail, restaient des jours nez
  // contre sa face (à 24 cm de l'anémone, faim à 1,00), l'évitement et le retour se contrant.
  it('récif, graine 25 : après 5 min, chaque clown est revenu à moins de 15 cm de son anémone', () => {
    const world = cloneWorld(createDefaultWorld(25, 'recif'));
    advanceInPlace(world, 5 * 60 * 60);
    const homes = worldAnemoneHomes(world);
    const clowns = world.entities.filter((animal) => animal.species === 'clown');
    expect(clowns).toHaveLength(3);
    for (const clown of clowns) {
      const nearest = Math.min(...homes.map((h) => Math.hypot(clown.x - h.x, clown.z - h.z)));
      expect(nearest).toBeLessThan(0.15);
    }
  }, 30_000);
});
