import { obstacleClearance } from './axolotl';
import { SIM_DT } from './constants';
import { environmentWater } from './environment';
import type { SpeciesId } from './species';
import { advanceInPlace, createWorld } from './world';
import type { MutableWorld } from './world-types';

/**
 * Issue #424, point 5 (ADR 0229) : quinze minutes au récif sans repas, la blennie ne reste pas
 * dans une poche. Graines fixes, dont la 101 (relevée par QA) et des graines où elle y passait
 * plusieurs minutes.
 */
const water = environmentWater('recif');
const heightOf = (y: number) => (y - water.minY) / (water.maxY - water.minY);
const NEIGHBOURS: readonly { species: SpeciesId; count: number }[] = [
  { species: 'clown', count: 3 },
  { species: 'chirurgien', count: 4 },
  { species: 'chromis', count: 7 },
  { species: 'gobie', count: 2 },
  { species: 'gramma', count: 2 },
  { species: 'crevette', count: 2 },
];
const SECONDS = 900;
const STEPS_PER_SECOND = Math.round(1 / SIM_DT);
/** Deux positions plus écartées ne tiennent pas dans un cercle de 5 cm de rayon. */
const SPOT_DIAMETER = 0.1;

type Point = readonly [x: number, z: number];

/** Plus longue suite de relevés (un par seconde) tous à `SPOT_DIAMETER` au plus l'un de l'autre. */
function longestStay(track: readonly Point[]): number {
  let start = 0;
  let longest = 0;
  track.forEach(([x, z], end) => {
    for (let i = end - 1; i >= start; i--) {
      if (Math.hypot(track[i][0] - x, track[i][1] - z) > SPOT_DIAMETER) {
        start = i + 1;
        break;
      }
    }
    longest = Math.max(longest, end - start);
  });
  return longest;
}

function observe(seed: number, count: number, others: boolean) {
  const population = [...(others ? NEIGHBOURS : []), { species: 'blennie' as const, count }];
  const world = createWorld(seed, population, [], [], 'recif') as MutableWorld;
  const tracks = Array.from({ length: count }, (): Point[] => []);
  let above = 0;
  let highest = 0;
  let clearance = Infinity;
  for (let step = 0; step < SECONDS * STEPS_PER_SECOND; step++) {
    advanceInPlace(world, 1);
    const blennies = world.entities.filter((e) => e.species === 'blennie');
    blennies.forEach((e, i) => {
      above += heightOf(e.y) > 0.3 ? 1 : 0;
      highest = Math.max(highest, heightOf(e.y));
      clearance = Math.min(clearance, obstacleClearance(e.x, e.y, e.z, world.obstacles));
      if (step % STEPS_PER_SECOND === 0) {
        tracks[i].push([e.x, e.z]);
      }
    });
  }
  const share = above / (SECONDS * STEPS_PER_SECOND * count);
  return { stay: Math.max(...tracks.map(longestStay)), share, highest, clearance };
}

describe('sortie de poche (#424) : mesure du temps passé au même endroit', () => {
  it('compte la plus longue suite groupée, et repart après un écart', () => {
    const still: Point[] = Array.from({ length: 5 }, () => [0, 0]);
    expect(longestStay([])).toBe(0);
    expect(longestStay(still)).toBe(4);
    expect(longestStay([...still, [0.2, 0], [0.2, 0.05]])).toBe(4);
    expect(
      longestStay([
        [0, 0],
        [0.2, 0],
        [0.2, 0.05],
        [0.2, 0.09],
      ]),
    ).toBe(2);
  });
});

describe('sortie de poche (#424) : blennie simulée 15 minutes au récif', () => {
  const cases = [2, 9, 11, 42, 101].flatMap((seed) =>
    [1, 2].flatMap((count) => [false, true].map((others) => ({ seed, count, others }))),
  );

  it.each(cases)(
    'graine $seed, $count blennie(s), récif peuplé $others : change de place, basse, jamais dans un corail',
    ({ seed, count, others }) => {
      const seen = observe(seed, count, others);
      expect(seen.stay).toBeLessThanOrEqual(30);
      expect(seen.share).toBeLessThanOrEqual(0.05);
      expect(seen.highest).toBeLessThanOrEqual(0.4);
      // Son centre touche parfois la surface d'un corail (graine 11), sans jamais y entrer.
      expect(seen.clearance).toBeGreaterThan(-1e-9);
    },
    120_000,
  );
});
