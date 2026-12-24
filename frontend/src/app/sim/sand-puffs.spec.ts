import { activeBehavior, boutRemaining, SPECIES_BEHAVIORS, type BehaviorParams } from './behaviors';
import { ENVIRONMENTS, ENVIRONMENT_IDS } from './environment';
import { SPECIES, type SpeciesId } from './species';
import type { Fish } from './swimmer';
import {
  SAND_PUFF_PERIOD,
  SAND_PUFF_SECONDS,
  SAND_PUFF_TONE,
  sandPuffAge,
  sandPuffTone,
} from './sand-puffs';

const FOUILLE = SPECIES_BEHAVIORS.corydora as BehaviorParams;
/** Pas de la sonde d'instant, en secondes. */
const PROBE = 0.01;

function fish(species: SpeciesId, id: number): Fish {
  return {
    id,
    kind: 'fish',
    species,
    x: 0,
    y: 0.1,
    z: 0,
    yaw: 0,
    pitch: 0,
    speed: SPECIES[species].cruiseSpeed,
    turn: 0,
    pitchTarget: 0,
    phase: 0,
    ascent: 0,
    hunger: 0.5,
    health: 1,
    rng: 1,
    px: 0,
    py: 0.1,
    pz: 0,
    pyaw: 0,
    ppitch: 0,
    pphase: 0,
  };
}

/** Premier instant (pas de `PROBE`) où la fouille est en cours depuis au moins 2 s. */
function deepInBout(seed: number, id: number): number {
  for (let t = 2; t < 10 * FOUILLE.period; t += PROBE) {
    if (boutRemaining(FOUILLE, seed, id, t - 2) > 0 && boutRemaining(FOUILLE, seed, id, t) > 2) {
      return t;
    }
  }
  throw new Error('aucun épisode assez long');
}

describe('nuage de sable du corydora qui fouille (#1364)', () => {
  it('se soulève puis retombe en moins de 2 s (sonde d’instant)', () => {
    expect(SAND_PUFF_SECONDS).toBeLessThan(2);
    expect(SAND_PUFF_SECONDS).toBeLessThan(SAND_PUFF_PERIOD);
    const cory = fish('corydora', 3);
    const start = deepInBout(42, 3);
    // Âges lus pas à pas sur une période : ils croissent de 0 jusqu'à moins de la durée, puis
    // le nuage disparaît (retombé) avant le suivant.
    let born = 0;
    let previous: number | null = null;
    let longest = 0;
    let run = 0;
    for (let t = start; t < start + SAND_PUFF_PERIOD * 1.5; t += PROBE) {
      const age = sandPuffAge(cory, 42, t, true);
      if (age !== null) {
        expect(age).toBeGreaterThanOrEqual(0);
        expect(age).toBeLessThan(SAND_PUFF_SECONDS);
        if (previous === null) {
          born++;
          run = 0;
        } else {
          expect(age).toBeGreaterThan(previous);
        }
        run += PROBE;
        longest = Math.max(longest, run);
      }
      previous = age;
    }
    expect(born).toBeGreaterThanOrEqual(1);
    expect(longest).toBeLessThan(2);
    expect(longest).toBeGreaterThan(SAND_PUFF_SECONDS - 3 * PROBE);
  });

  it('naît seulement pendant la fouille, et finit de retomber après l’épisode', () => {
    for (const seed of [0, 1, 42, 4294967295]) {
      const cory = fish('corydora', 5);
      for (let t = 0; t < 3 * FOUILLE.period; t += PROBE) {
        const age = sandPuffAge(cory, seed, t, true);
        if (age !== null) {
          expect(activeBehavior(cory, seed, t - age, true)).toBe('fouille');
        }
      }
    }
  });

  it('rien sans granulé posé, ni pour une autre espèce, ni pour un temps non fini', () => {
    const cory = fish('corydora', 3);
    const start = deepInBout(42, 3);
    const ages = (f: Fish, landed: boolean): (number | null)[] => {
      const out: (number | null)[] = [];
      for (let t = start; t < start + SAND_PUFF_PERIOD; t += PROBE) {
        out.push(sandPuffAge(f, 42, t, landed));
      }
      return out;
    };
    expect(ages(cory, true).some((age) => age !== null)).toBe(true);
    expect(ages(cory, false).every((age) => age === null)).toBe(true);
    for (const species of ['ancistrus', 'neon', 'gourami', 'guppy'] as const) {
      expect(ages(fish(species, 3), true).every((age) => age === null)).toBe(true);
    }
    expect(sandPuffAge(cory, 42, Number.NaN, true)).toBeNull();
    expect(sandPuffAge(cory, 42, Number.POSITIVE_INFINITY, true)).toBeNull();
  });

  it('ton du nuage : sable des bacs, rien sur un substrat sans sable', () => {
    expect(sandPuffTone(ENVIRONMENTS.tropical)).toBe(SAND_PUFF_TONE);
    expect(sandPuffTone(ENVIRONMENTS.eaufroide)).toBe(SAND_PUFF_TONE);
    // Vase du bassin, sol du récif, berge du paludarium : aucun nuage.
    expect(sandPuffTone(ENVIRONMENTS.bassin)).toBeNull();
    expect(sandPuffTone(ENVIRONMENTS.recif)).toBeNull();
    expect(sandPuffTone(ENVIRONMENTS.paludarium)).toBeNull();
    expect(ENVIRONMENT_IDS.filter((id) => sandPuffTone(ENVIRONMENTS[id]) !== null)).toEqual([
      'tropical',
      'eaufroide',
    ]);
  });
});
