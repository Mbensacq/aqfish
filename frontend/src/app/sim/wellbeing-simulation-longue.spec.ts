// Simulations longues de `wellbeing.spec.ts`, lancées sans couverture (`scripts/tests-couverture.mjs`, #1350).
import { SIM_DT } from './constants';
import { hungerPerSecond } from './feeding';
import { NEON } from './species';
import { type Fish } from './swimmer';
import { FRESH_PH } from './water-ph';
import { HEALTH_DECAY_RATE } from './wellbeing';
import { HEALTH_FLOOR } from './health-scale';
import { advance, cloneWorld, createDefaultWorld, createWorld } from './world';
import type { MutableWorld, World } from './world-types';

type MutableFish = { -readonly [K in keyof Fish]: Fish[K] };

function steps(seconds: number): number {
  return Math.round(seconds / SIM_DT);
}

function neons(count: number, seed = 42): World {
  return createWorld(seed, [{ species: 'neon', count }]);
}

function healths(world: World): number[] {
  return world.entities.map((fish) => fish.health);
}

describe('pH hors plage et santé (#236)', () => {
  // Délai explicite (#244, docs/PIEGES.md) : ≈ 1 s en local, bien plus en CI lente.
  it('bacs par défaut : pH de l’eau neuve, santé pleine dans chaque environnement', () => {
    for (const id of ['tropical', 'bassin', 'paludarium', 'recif'] as const) {
      const world = createDefaultWorld(42, id);
      expect(world.water.ph).toBe(FRESH_PH[id]);
      const after = advance(world, steps(60));
      for (const fish of after.entities) {
        if (fish.hunger < 1) {
          expect(fish.health).toBe(1);
        }
      }
    }
  }, 15_000);
});

describe('faim et santé dans le monde', () => {
  it('sans repas, la faim atteint son maximum puis la santé baisse', () => {
    // Faim posée pour être maximale à 90 s (la faim recalée sur le jour de jeu, #964, mettrait
    // près d'une heure simulée à monter de 0,5 à 1 : test trop lent au pas fin).
    const start: MutableWorld = cloneWorld(neons(2));
    const hunger0 = 1 - 90 * hungerPerSecond(NEON);
    for (const fish of start.entities as MutableFish[]) {
      fish.hunger = hunger0;
    }
    const at80 = advance(start, steps(80));
    expect(at80.entities[0].hunger).toBeGreaterThan(hunger0);
    expect(healths(at80)).toEqual([1, 1]);
    const at150 = advance(at80, steps(70));
    for (const fish of at150.entities) {
      expect(fish.hunger).toBe(1);
      expect(fish.health).toBeLessThan(1);
      expect(fish.health).toBeCloseTo(1 - 60 * HEALTH_DECAY_RATE, 2);
    }
    // 8 minutes de plus : la durée d'une descente complète de 1 au plancher (une cause),
    // assez pour l'atteindre d'ici, sans simuler une heure (test trop lent sous couverture).
    const later = advance(at150, steps(480));
    expect(healths(later)).toEqual([HEALTH_FLOOR, HEALTH_FLOOR]);
  }, 30_000);
});
