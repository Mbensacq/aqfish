import { aboveKeptBand, BAND_KEEPERS, columnsOf } from './band-keeper';
import { enforceRivalDistance, RIVAL_MIN_DISTANCE } from './compatibility';
import { SIM_DT } from './constants';
import { environmentWater } from './environment';
import type { Obstacle } from './obstacles';
import { BLENNIE, SPECIES, type SpeciesId } from './species';
import { createFish, swimBounds, type Fish } from './swimmer';
import { advanceInPlace, createWorld, feedInPlace } from './world';
import type { MutableWorld } from './world-types';

/** Issue #424, point 3 (ADR 0228) : la blennie reste dans son étage. Graines fixes. */
const water = environmentWater('recif');
const heightOf = (y: number) => (y - water.minY) / (water.maxY - water.minY);

describe('tenue d’étage (#424) : règles', () => {
  const bounds = swimBounds(BLENNIE, water);

  it('réservée à des espèces qui ont un étage : la blennie seulement', () => {
    expect([...BAND_KEEPERS]).toEqual(['blennie']);
    for (const id of BAND_KEEPERS) {
      expect(SPECIES[id].depth, id).toBeDefined();
    }
  });

  it('au-dessus de l’étage : strictement, et jamais pour une autre espèce', () => {
    const y = bounds.preferredMaxY;
    expect(aboveKeptBand({ species: 'blennie', y }, bounds)).toBe(false);
    expect(aboveKeptBand({ species: 'blennie', y: y + 1e-6 }, bounds)).toBe(true);
    expect(aboveKeptBand({ species: 'gramma', y: y + 1 }, bounds)).toBe(false);
  });

  it('colonnes : boîtes prolongées, rochers inchangés, même liste au second appel', () => {
    const box: Obstacle = { id: 0, shape: 'box', x: 1, y: 2, z: 3, halfX: 1, halfY: 1, halfZ: 1 };
    const rock: Obstacle = { id: 1, shape: 'sphere', x: 0, y: 0, z: 0, radius: 1 };
    const obstacles = [box, rock];
    const columns = columnsOf(obstacles);
    expect(columns).toEqual([{ ...box, halfY: 1000 }, rock]);
    expect(columnsOf(obstacles)).toBe(columns);
    expect(box.halfY).toBe(1);
    expect(columnsOf([])).toEqual([]);
  });

  describe('rival du dessous', () => {
    const boundsOf = (f: Fish) => swimBounds(SPECIES[f.species], water);
    const at = (id: number, species: SpeciesId, y: number) => ({
      ...createFish(1, id, species, swimBounds(SPECIES[species], water)),
      x: 0,
      y,
      z: 0,
    });
    const high = bounds.preferredMaxY + 0.12;

    it.each([
      ['blennie en premier', 0, 1],
      ['blennie en second', 1, 0],
    ])('%s : seul le gramma s’écarte, à la distance minimale', (_, blennieId, grammaId) => {
      const blennie = at(blennieId, 'blennie', high);
      const gramma = at(grammaId, 'gramma', high - 0.1);
      enforceRivalDistance(blennieId === 0 ? [blennie, gramma] : [gramma, blennie], boundsOf);
      expect(blennie.y).toBe(high);
      expect(blennie.y - gramma.y).toBeGreaterThanOrEqual(RIVAL_MIN_DISTANCE);
    });

    it('gramma bloqué au sol : la blennie cède, la distance minimale revient en quelques pas', () => {
      const floor = swimBounds(SPECIES.gramma, water).hard.minY;
      const blennie = at(0, 'blennie', bounds.preferredMaxY + 0.01);
      const gramma = at(1, 'gramma', floor);
      // Huit pas : chacun regagne la moitié de l'écart, le gramma ne pouvant pas descendre.
      for (let step = 0; step < 8; step++) {
        enforceRivalDistance([blennie, gramma], boundsOf);
      }
      expect(gramma.y).toBe(floor);
      expect(blennie.y - gramma.y).toBeGreaterThanOrEqual(RIVAL_MIN_DISTANCE - 1e-3);
    });

    it('dans son étage, ou sous le rival : les deux s’écartent comme avant', () => {
      const low = bounds.preferredMaxY;
      const blennie = at(0, 'blennie', low);
      enforceRivalDistance([blennie, at(1, 'gramma', low - 0.04)], boundsOf);
      expect(blennie.y).toBeGreaterThan(low);
      const under = at(0, 'blennie', high);
      enforceRivalDistance([under, at(1, 'gramma', high + 0.1)], boundsOf);
      expect(under.y).toBeLessThan(high);
    });
  });
});

describe('tenue d’étage (#424) : le repas reste possible', () => {
  it.each([3, 5, 7, 42, 99, 1234])(
    'graine %i : la blennie affamée monte vers le granulé et mange',
    (seed) => {
      const world = createWorld(seed, [{ species: 'blennie', count: 1 }], [], [], 'recif');
      const [blennie] = world.entities as unknown as {
        hunger: number;
        x: number;
        y: number;
        z: number;
      }[];
      blennie.hunger = 0.9;
      let highest = 0;
      let fed = false;
      for (let i = 0; i < Math.round(60 / SIM_DT) && !fed; i++) {
        if (i % Math.round(10 / SIM_DT) === 0) {
          feedInPlace(world as MutableWorld, blennie.x, blennie.z);
        }
        advanceInPlace(world as MutableWorld, 1);
        highest = Math.max(highest, heightOf(blennie.y));
        fed = blennie.hunger < 0.9;
      }
      expect(fed).toBe(true);
      expect(highest).toBeGreaterThan(BLENNIE.depth?.maxHeightRatio ?? 1);
      expect(highest).toBeLessThanOrEqual(BLENNIE.feeding.maxHeightRatio);
    },
  );
});
