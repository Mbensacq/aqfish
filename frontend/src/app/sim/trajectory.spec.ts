import { type Box3 } from './tank';
import {
  glassClearance,
  glassStats,
  median,
  recordTrajectories,
  type Trajectory,
} from './trajectory';
import { advance, createDefaultWorld, createWorld } from './world';

const BOX: Box3 = { minX: -1, maxX: 1, minY: 0, maxY: 1, minZ: -0.5, maxZ: 0.5 };

describe('recordTrajectories', () => {
  it('un point au départ, puis un tous les `every` pas, et au dernier pas', () => {
    const world = createWorld(42, [{ species: 'neon', count: 3 }]);
    const traces = recordTrajectories(world, 10, 4);
    expect(traces.map((t) => t.id)).toEqual(world.entities.map((f) => f.id));
    expect(traces.every((t) => t.species === 'neon')).toBe(true);
    // Départ, pas 4, pas 8, pas 10.
    expect(traces[0].points).toHaveLength(4);
    const end = advance(world, 10);
    expect(traces[1].points[0]).toEqual({ x: world.entities[1].x, z: world.entities[1].z });
    expect(traces[1].points[3]).toEqual({ x: end.entities[1].x, z: end.entities[1].z });
    expect(traces[1].points[1]).toEqual({
      x: advance(world, 4).entities[1].x,
      z: advance(world, 4).entities[1].z,
    });
  });

  it('ne modifie pas le monde donné', () => {
    const world = createDefaultWorld(7);
    const snapshot = JSON.stringify(world);
    recordTrajectories(world, 30, 5);
    expect(JSON.stringify(world)).toBe(snapshot);
  });

  it('0 pas : seulement les positions de départ ; monde vide : aucune trajectoire', () => {
    const world = createWorld(1, [{ species: 'guppy', count: 2 }]);
    const traces = recordTrajectories(world, 0);
    expect(traces.map((t) => t.points.length)).toEqual([1, 1]);
    expect(recordTrajectories(createWorld(1, []), 20)).toEqual([]);
  });

  it('refuse un nombre de pas ou un intervalle invalide', () => {
    const world = createWorld(1, [{ species: 'neon', count: 1 }]);
    for (const steps of [-1, 1.5, Number.NaN]) {
      expect(() => recordTrajectories(world, steps)).toThrow(RangeError);
    }
    for (const every of [0, -2, 0.5, Number.POSITIVE_INFINITY]) {
      expect(() => recordTrajectories(world, 10, every)).toThrow(RangeError);
    }
  });
});

describe('glassClearance', () => {
  it('distance à la vitre la plus proche, dans le plan horizontal', () => {
    expect(glassClearance(0, 0, BOX)).toBeCloseTo(0.5);
    expect(glassClearance(0.9, 0, BOX)).toBeCloseTo(0.1);
    expect(glassClearance(-0.95, 0.45, BOX)).toBeCloseTo(0.05);
    expect(glassClearance(0, -0.5, BOX)).toBe(0);
  });

  it('négative hors du volume', () => {
    expect(glassClearance(1.2, 0, BOX)).toBeCloseTo(-0.2);
    expect(glassClearance(0, -0.6, BOX)).toBeCloseTo(-0.1);
  });
});

describe('median', () => {
  it('impair, pair, non trié, un seul élément', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([5])).toBe(5);
  });

  it('ne trie pas la liste donnée ; liste vide refusée', () => {
    const values = [3, 1, 2];
    median(values);
    expect(values).toEqual([3, 1, 2]);
    expect(() => median([])).toThrow(RangeError);
  });
});

describe('glassStats', () => {
  const trace = (points: [number, number][]): Trajectory => ({
    id: 0,
    species: 'neon',
    points: points.map(([x, z]) => ({ x, z })),
  });

  it('minimum par trajectoire, médiane, minimum global, fraction proche', () => {
    const stats = glassStats(
      [
        trace([
          [0, 0],
          [0.95, 0],
        ]),
        trace([[0, 0.3]]),
        trace([
          [0, 0.45],
          [0, 0],
        ]),
      ],
      BOX,
      0.1,
    );
    expect(stats.minimums.map((m) => Number(m.toFixed(6)))).toEqual([0.05, 0.2, 0.05]);
    expect(stats.medianMinimum).toBeCloseTo(0.05);
    expect(stats.overallMinimum).toBeCloseTo(0.05);
    expect(stats.nearFraction).toBeCloseTo(2 / 5);
  });

  it('ignore les trajectoires vides ; aucune position : refusé', () => {
    expect(glassStats([trace([]), trace([[0, 0]])], BOX, 0.1).minimums).toHaveLength(1);
    expect(() => glassStats([], BOX, 0.1)).toThrow(RangeError);
    expect(() => glassStats([trace([])], BOX, 0.1)).toThrow(RangeError);
  });
});
