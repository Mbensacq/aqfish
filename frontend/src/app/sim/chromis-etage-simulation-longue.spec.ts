import { SIM_DT } from './constants';
import { environmentWater } from './environment';
import { CHIRURGIEN, CHROMIS } from './species';
import type { Fish } from './swimmer';
import { advanceInPlace, createWorld, feedInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Issue #424, point 2 (ADR 0230) : les chromis nagent au-dessus des chirurgiens. Graines fixes. */
const water = environmentWater('recif');
const heightOf = (y: number) => (y - water.minY) / (water.maxY - water.minY);
const SEEDS = [1, 2, 3, 5, 7, 42, 99, 101] as const;

/** Demi-somme des longueurs de corps ; un corps est environ moitié moins haut que long. */
const REACH_X = (CHROMIS.bodyLength + CHIRURGIEN.bodyLength) / 2;
const REACH_Y = REACH_X / 2;

/** Part moyenne relevée avant l'ADR 0230 (étage de 45 à 75 %), mêmes graines, même mesure. */
const SHARE_BEFORE = 0.216;

/** Peuplement des captures `recif-*-lot3` (`e2e/captures.spec.ts`). */
function reef(seed: number): MutableWorld {
  const population = [
    { species: 'clown' as const, count: 3 },
    { species: 'chirurgien' as const, count: 4 },
    { species: 'chromis' as const, count: 7 },
    { species: 'gobie' as const, count: 2 },
    { species: 'gramma' as const, count: 2 },
    { species: 'crevette' as const, count: 2 },
    { species: 'blennie' as const, count: 1 },
  ];
  return createWorld(seed, population, [], [], 'recif') as MutableWorld;
}

const only = (world: MutableWorld, species: string) =>
  world.entities.filter((e) => e.species === species) as readonly Fish[];

const overlaps = (a: Fish, b: Fish) =>
  Math.abs(a.x - b.x) < REACH_X && Math.abs(a.y - b.y) < REACH_Y;

const nearest = (a: Fish, school: readonly Fish[]) =>
  Math.min(
    ...school.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)),
  );

/** Relevé de 300 s sans repas, dix fois par seconde. */
function observe(world: MutableWorld) {
  const stride = Math.round(0.1 / SIM_DT);
  let samples = 0;
  let overlapping = 0;
  let inBand = 0;
  let spacing = 0;
  for (let i = 0; i < Math.round(300 / SIM_DT / stride); i++) {
    advanceInPlace(world, stride);
    const school = only(world, 'chromis');
    const tangs = only(world, 'chirurgien');
    for (const fish of school) {
      const height = heightOf(fish.y);
      samples++;
      overlapping += tangs.some((tang) => overlaps(fish, tang)) ? 1 : 0;
      inBand += height > 0.6 && height < 0.85 ? 1 : 0;
      spacing += nearest(fish, school);
    }
  }
  return {
    overlapping: overlapping / samples,
    inBand: inBand / samples,
    spacing: spacing / samples,
  };
}

describe('étage des chromis (#424) : récif du lot 3', () => {
  it('chevauchent les chirurgiens, vus de face, au moins un tiers de moins qu’avant', () => {
    const seen = SEEDS.map((seed) => observe(reef(seed)));
    const share = seen.reduce((sum, s) => sum + s.overlapping, 0) / seen.length;
    expect(share).toBeLessThanOrEqual((SHARE_BEFORE * 2) / 3);
    for (const { inBand, spacing } of seen) {
      // Toujours un banc, dans son étage (à 5 points près) : voisin à moins d'un corps et demi.
      expect(inBand).toBeGreaterThan(0.9);
      expect(spacing).toBeLessThan(1.5 * CHROMIS.bodyLength);
    }
  }, 120_000);

  it('l’étage commence au-dessus de celui des chirurgiens et des coraux', () => {
    const floor = CHROMIS.depth?.minHeightRatio ?? 0;
    expect(floor).toBeGreaterThan(CHIRURGIEN.depth?.maxHeightRatio ?? 1);
    const corals = reef(42).obstacles.filter((o) => o.shape === 'box');
    expect(corals.length).toBeGreaterThan(0);
    for (const coral of corals) {
      expect(heightOf(coral.y + coral.halfY)).toBeLessThan(floor);
    }
  });

  it.each(SEEDS)('graine %i : les chromis affamés atteignent les granulés', (seed) => {
    const world = reef(seed);
    const school = only(world, 'chromis') as unknown as { hunger: number; x: number; z: number }[];
    for (const fish of school) {
      fish.hunger = 0.9;
    }
    const eaten = new Set<object>();
    for (let i = 0; i < Math.round(120 / SIM_DT); i++) {
      if (i % Math.round(10 / SIM_DT) === 0) {
        feedInPlace(world, school[0].x, school[0].z);
      }
      advanceInPlace(world, 1);
      for (const fish of school.filter((f) => f.hunger < 0.9)) {
        eaten.add(fish);
      }
    }
    expect(eaten.size).toBe(school.length);
  });
});
