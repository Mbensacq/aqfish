// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  SCENARIO_SEED,
  scenarioFacts,
  scenarioStartWorld,
  unreachable,
  type ClassroomScenario,
  type ScenarioStartTank,
} from './classroom-scenario';
import { MAX_TOTAL_FISH } from './constants';
import { createDefaultWorld } from './world';

/** Scénario minimal autour du bac de départ `start`. */
function scenarioWith(start: ScenarioStartTank): ClassroomScenario {
  return {
    id: 'essai',
    title: 'Essai',
    level: 'decouverte',
    durationMinutes: 10,
    goal: 'Essai.',
    start,
    steps: [],
    conclusion: 'Fin.',
  };
}

describe('bac de départ d’un scénario : caractérisation (#1238, #1232)', () => {
  it('sans réglage de départ, l’eau est exactement celle du bac par défaut', () => {
    const world = scenarioStartWorld(scenarioWith({ environment: 'tropical', newFilter: false }));
    expect(world.water).toStrictEqual(createDefaultWorld(SCENARIO_SEED, 'tropical').water);
  });

  it('une éponge à 0 reste un champ absent, comme dans le bac par défaut', () => {
    const world = scenarioStartWorld(
      scenarioWith({ environment: 'tropical', newFilter: false, spongeDirt: 0 }),
    );
    expect('spongeDirt' in world.water).toBe(false);
  });

  it('sans plantes : retire les plantes et garde le reste du décor, dans l’ordre', () => {
    const decor = createDefaultWorld(SCENARIO_SEED, 'tropical').decor;
    const others = decor.filter((item) => item.kind !== 'plant');
    expect(others.length).toBeGreaterThan(0);
    expect(others.length).toBeLessThan(decor.length);
    const world = scenarioStartWorld(
      scenarioWith({ environment: 'tropical', newFilter: false, withoutPlants: true }),
    );
    expect(world.decor.map((item) => item.kind)).toEqual(others.map((item) => item.kind));
  });

  it('un bac sans journal d’entretien donne un journal vide', () => {
    const world = scenarioStartWorld(scenarioWith({ environment: 'tropical', newFilter: false }));
    expect(world.maintenance).toBeUndefined();
    expect(scenarioFacts(world).log).toEqual([]);
  });
});

describe('unreachable : messages des effectifs (#1232)', () => {
  it('nomme la grandeur hors bornes', () => {
    expect(unreachable({ kind: 'animals-at-least', count: 0 })).toBe(
      `effectif dans [1, ${MAX_TOTAL_FISH}] attendu (reçu : 0)`,
    );
    expect(unreachable({ kind: 'animals-at-most', count: -1 })).toBe(
      `effectif dans [0, ${MAX_TOTAL_FISH}] attendu (reçu : -1)`,
    );
    expect(unreachable({ kind: 'plants-at-least', count: 0 })).toContain('nombre de plantes');
  });
});
