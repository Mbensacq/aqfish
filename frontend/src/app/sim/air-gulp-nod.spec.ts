import { describe, expect, it } from 'vitest';

import { airGulpNod, GULP_NOD } from './air-gulp';
import { CORYDORA, GOURAMI, MIEL } from './species';

/**
 * Geste de rendu de la montée à l'air (#1325) : fonction pure, sans simulation. Séparée de
 * `air-gulp-gourami.spec.ts`, qui tourne sans couverture (`scripts/tests-couverture.mjs`,
 * #1313) : ces tests sont les seuls à couvrir le hochement de `air-gulp.ts`.
 */

describe('geste de rendu de la montée à l’air (#1325)', () => {
  const climbing = { id: 3, ascent: GOURAMI.depth!.ascentDuration - 1 };
  const times = Array.from({ length: 40 }, (_, i) => i * 0.05);

  it('hochement museau vers le haut pendant la montée, borné par GULP_NOD', () => {
    const nods = times.map((t) => airGulpNod(GOURAMI, climbing, t, 1));
    expect(Math.max(...nods)).toBeGreaterThan(GULP_NOD / 2);
    for (const nod of nods) {
      expect(nod).toBeGreaterThanOrEqual(0);
      expect(nod).toBeLessThanOrEqual(GULP_NOD);
    }
  });

  it('« Réduire les mouvements » l’atténue (moitié) puis le coupe (0)', () => {
    for (const t of times) {
      const full = airGulpNod(MIEL, climbing, t, 1);
      expect(airGulpNod(MIEL, climbing, t, 0.5)).toBeCloseTo(full / 2, 12);
      expect(airGulpNod(MIEL, climbing, t, 0)).toBe(0);
    }
  });

  it('nul hors montée (descente, nage), et pour le corydora', () => {
    const half = GOURAMI.depth!.ascentDuration / 2;
    for (const t of times) {
      expect(airGulpNod(GOURAMI, { id: 3, ascent: half }, t, 1)).toBe(0);
      expect(airGulpNod(GOURAMI, { id: 3, ascent: 0 }, t, 1)).toBe(0);
      expect(airGulpNod(CORYDORA, { id: 3, ascent: 20 }, t, 1)).toBe(0);
    }
  });

  it('sans effet sur la simulation : le poisson lu n’est pas modifié', () => {
    const fish = Object.freeze({ ...climbing });
    expect(() => airGulpNod(GOURAMI, fish, 1, 1)).not.toThrow();
    expect(fish).toEqual(climbing);
  });
});
