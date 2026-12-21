// @vitest-environment node
import { beforeAll, describe, expect, it } from 'vitest';

import { advanceInPlace, cloneWorld, createDefaultWorld } from './world';
import type { MutableWorld } from './world-types';

/** Dix minutes simulées au gros pas (1/60 s par pas). */
const TEN_MINUTES_STEPS = 36_000;

/**
 * Délai de la préparation : ~6 s en local, jusqu'à ~35 s sur un runner chargé (#1313). Au
 * moins dix fois la durée locale (`docs/PIEGES.md`, tests longs).
 */
const PREPARATION_TIMEOUT_MS = 180_000;

/**
 * Bac par défaut sain (graine 42), dix minutes simulées : aucune maladie ne s'y déclare (#1313).
 *
 * Ces quatre tests vivaient dans `disease`, `velvet`, `dropsy` et `fin-rot.spec.ts` et
 * simulaient chacun le même bac sur la même durée (un quart du temps de ces fichiers). La
 * simulation est déterministe et les tests ne font que lire le monde : elle est calculée une
 * fois et partagée.
 */
describe('bac par défaut, dix minutes simulées : aucun cas', () => {
  let world: MutableWorld;

  beforeAll(() => {
    world = cloneWorld(createDefaultWorld(42));
    advanceInPlace(world, TEN_MINUTES_STEPS);
  }, PREPARATION_TIMEOUT_MS);

  it('points blancs : bac par défaut sans stress, aucun cas en 10 minutes simulées', () => {
    expect(world.entities.length).toBeGreaterThan(0);
    expect(world.entities.every((f) => f.ich === undefined)).toBe(true);
  });

  it('velours : bac par défaut sain, aucun cas en 10 minutes simulées', () => {
    expect(world.entities.every((f) => f.velvet === undefined)).toBe(true);
  });

  it('hydropisie : bac par défaut, aucun cas (eau propre)', () => {
    expect(world.entities.every((f) => f.dropsy === undefined)).toBe(true);
  });

  it('pourriture des nageoires : bac par défaut à l’eau bonne, aucun cas en 10 minutes simulées', () => {
    expect(world.entities.every((f) => f.finRot === undefined)).toBe(true);
  });
});
