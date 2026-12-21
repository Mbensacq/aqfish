// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { HEALTH_FLOOR } from './health-scale';
import { parseWorld, serializeWorld } from './save';
import { NORMAL_CARE, runScenario } from './testing/ecosystem-scenario';
import { ids, SCENARIO_TIMEOUT_MS } from './testing/starter-tanks';
import { cloneWorld, createDefaultWorld } from './world';
import type { Entity, Mutable } from './world-types';

/**
 * Faim recalée sur le jour de jeu (issue #964, ADR 0203) : un repas par jour de jeu suffit,
 * comme l'entretien normal de `docs/EDITION-GRAND-PUBLIC.md` § 8, et la ration d'azote par jour
 * de jeu reste celle des ADR 0170 et 0201 (`ecosystem-starter-tanks.spec.ts`).
 */

describe('faim sur le jour de jeu (#964)', () => {
  it('l’entretien normal du harnais nourrit une fois par jour de jeu', () => {
    expect(NORMAL_CARE.feedEverySeconds).toBe(DEFAULT_DAY_LENGTH_SECONDS);
  });

  it(
    'bac tropical de départ nourri une fois par jour de jeu, 30 jours : santé ≥ 0,8, aucun mort',
    () => {
      const world = createDefaultWorld(1, 'tropical');
      const record = runScenario({
        world,
        care: { feedEverySeconds: DEFAULT_DAY_LENGTH_SECONDS },
        days: 30,
      });

      expect(record.minHealth).toBeGreaterThanOrEqual(0.8);
      expect(ids(record.world)).toEqual(ids(world));
      for (const animal of record.world.entities) {
        expect(animal.hunger).toBeLessThan(1);
      }
    },
    SCENARIO_TIMEOUT_MS,
  );

  it(
    'jamais nourri : en forme le premier jour de jeu, affaibli avant le sixième',
    () => {
      const world = createDefaultWorld(1, 'tropical');
      const oneDay = runScenario({ world, care: {}, days: 1 });
      expect(oneDay.minHealth).toBe(1);

      const sixDays = runScenario({ world, care: {}, days: 6 });
      expect(sixDays.minHealth).toBe(HEALTH_FLOOR);
    },
    SCENARIO_TIMEOUT_MS,
  );

  it('une sauvegarde d’avant #964 (faim quelconque dans [0, 1]) se relit à l’identique', () => {
    const old = cloneWorld(createDefaultWorld(3, 'tropical'));
    (old.entities as Mutable<Entity>[]).forEach((animal, i) => {
      animal.hunger = (i % 5) / 4;
    });
    const result = parseWorld(serializeWorld(old));

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.world.entities.map((e) => e.hunger)).toEqual(old.entities.map((e) => e.hunger));
  });
});
