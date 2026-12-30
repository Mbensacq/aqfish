import { obstacleClearance } from './axolotl';
import { SIM_DT } from './constants';
import { environmentWater } from './environment';
import type { SpeciesId } from './species';
import { advanceInPlace, createWorld } from './world';
import type { MutableWorld } from './world-types';

/** Issue #424, point 3 (ADR 0228) : la blennie reste dans son étage. Graines fixes. */
const water = environmentWater('recif');
const heightOf = (y: number) => (y - water.minY) / (water.maxY - water.minY);
const SEEDS = [3, 5, 7, 42, 99, 1234] as const;

function reef(seed: number, blennies: number, others: boolean): MutableWorld {
  const neighbours: { species: SpeciesId; count: number }[] = [
    { species: 'clown', count: 3 },
    { species: 'chirurgien', count: 4 },
    { species: 'chromis', count: 7 },
    { species: 'gobie', count: 2 },
    { species: 'gramma', count: 2 },
    { species: 'crevette', count: 2 },
  ];
  const population = [
    ...(others ? neighbours : []),
    { species: 'blennie' as const, count: blennies },
  ];
  return createWorld(seed, population, [], [], 'recif') as MutableWorld;
}

const blenniesOf = (world: MutableWorld) => world.entities.filter((e) => e.species === 'blennie');

/** Relevé d'une simulation sans repas : hauteurs, distance nagée, zone parcourue, dégagement. */
function observe(world: MutableWorld, seconds: number) {
  const steps = Math.round(seconds / SIM_DT);
  const fishes = blenniesOf(world).length;
  let above = 0;
  let highest = 0;
  let distance = 0;
  let clearance = Infinity;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < steps; i++) {
    advanceInPlace(world, 1);
    for (const e of blenniesOf(world)) {
      above += heightOf(e.y) > 0.3 ? 1 : 0;
      highest = Math.max(highest, heightOf(e.y));
      distance += Math.hypot(e.x - e.px, e.z - e.pz) / fishes;
      clearance = Math.min(clearance, obstacleClearance(e.x, e.y, e.z, world.obstacles));
      minX = Math.min(minX, e.x);
      maxX = Math.max(maxX, e.x);
      minZ = Math.min(minZ, e.z);
      maxZ = Math.max(maxZ, e.z);
    }
  }
  const span = Math.hypot(maxX - minX, maxZ - minZ);
  return { share: above / (steps * fishes), highest, distance, clearance, span };
}

describe('tenue d’étage (#424) : blennie simulée au récif, sans repas', () => {
  const cases = SEEDS.flatMap((seed) =>
    [1, 2].flatMap((count) => [false, true].map((others) => ({ seed, count, others }))),
  );

  it.each(cases)(
    'graine $seed, $count blennie(s), récif peuplé $others : basse, mobile, hors des coraux',
    ({ seed, count, others }) => {
      const seen = observe(reef(seed, count, others), 300);
      expect(seen.share).toBeLessThanOrEqual(0.05);
      expect(seen.highest).toBeLessThanOrEqual(0.4);
      // Ni figée (environ 2 cm/s), ni enfermée sur place, ni dans un corail.
      expect(seen.distance).toBeGreaterThan(4);
      expect(seen.span).toBeGreaterThan(0.2);
      expect(seen.clearance).toBeGreaterThan(0);
    },
    60_000,
  );
});
