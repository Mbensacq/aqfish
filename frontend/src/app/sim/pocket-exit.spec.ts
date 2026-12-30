import { environmentWater } from './environment';
import type { BoxObstacle, Obstacle } from './obstacles';
import {
  LOITER_RADIUS,
  LOITER_SECONDS,
  LOITERERS,
  pocketExit,
  TOUCH_ROOM,
  trackLoiterInPlace,
} from './pocket-exit';
import { parseWorld, serializeWorld } from './save';
import { BLENNIE, SPECIES, type SpeciesId } from './species';
import { FREE_SWIM } from './swim-steering';
import { createFish, stepFish, swimBounds, type Fish } from './swimmer';
import { advanceInPlace, createWorld } from './world';
import type { MutableWorld } from './world-types';

/** Issue #424, point 5 (ADR 0229) : la blennie quitte une poche entre les coraux. */
type Mutable<T> = { -readonly [K in keyof T]: T[K] };

const water = environmentWater('recif');
const bounds = swimBounds(BLENNIE, water);
const LOW = bounds.hard.minY + 0.02;

function blennieAt(x: number, z: number, patch: Partial<Fish> = {}): Mutable<Fish> {
  return { ...createFish(1, 0, 'blennie', bounds), x, y: LOW, z, ...patch };
}

/** Blennie qui attend au même endroit depuis `loiterTime` secondes. */
const waiting = (loiterTime: number, patch: Partial<Fish> = {}) =>
  blennieAt(0, 0, { loiterX: 0, loiterZ: 0, loiterTime, ...patch });

/** Mur vertical, plus haut que l'étage de la blennie. */
const wall = (id: number, x: number, z: number, halfX: number, halfZ: number): BoxObstacle => ({
  id,
  shape: 'box',
  x,
  y: water.minY,
  z,
  halfX,
  halfY: 1,
  halfZ,
});

describe('sortie de poche (#424) : attente', () => {
  it('réservée à des espèces existantes : la blennie seulement', () => {
    expect([...LOITERERS]).toEqual(['blennie']);
  });

  it('une autre espèce n’a ni attente ni sortie', () => {
    const def = SPECIES.gramma;
    const gramma: Mutable<Fish> = createFish(1, 0, 'gramma', swimBounds(def, water));
    trackLoiterInPlace(gramma, 1, []);
    expect(gramma.loiterTime).toBeUndefined();
    const stuck = { ...gramma, loiterX: gramma.x, loiterZ: gramma.z, loiterTime: 99 };
    expect(pocketExit(stuck, bounds, [])).toBeNull();
  });

  it('commence où il est, puis compte le temps tant qu’il reste dans le rayon', () => {
    const fish = blennieAt(0.1, 0.05);
    trackLoiterInPlace(fish, 0.5, []);
    expect([fish.loiterX, fish.loiterZ, fish.loiterTime]).toEqual([0.1, 0.05, 0]);
    fish.x += LOITER_RADIUS * 0.99;
    trackLoiterInPlace(fish, 0.5, []);
    trackLoiterInPlace(fish, 0.25, []);
    expect([fish.loiterX, fish.loiterZ, fish.loiterTime]).toEqual([0.1, 0.05, 0.75]);
  });

  it('repart de zéro au-delà du rayon', () => {
    const fish = waiting(5, { z: LOITER_RADIUS * 1.01 });
    trackLoiterInPlace(fish, 0.5, []);
    expect([fish.loiterX, fish.loiterZ, fish.loiterTime]).toEqual([0, LOITER_RADIUS * 1.01, 0]);
  });

  it('en sortie, ne repart de zéro qu’une fois dégagé des obstacles', () => {
    const near = [wall(0, 0.2, 0, 0.05, 0.2)];
    const fish = waiting(LOITER_SECONDS, { x: 0.11 });
    trackLoiterInPlace(fish, 0.5, near);
    expect(fish.loiterTime).toBe(LOITER_SECONDS + 0.5);
    trackLoiterInPlace(fish, 0.5, []);
    expect(fish.loiterTime).toBe(0);
  });
});

describe('sortie de poche (#424) : point visé', () => {
  it('aucun avant la fin de l’attente, ni sans attente', () => {
    expect(pocketExit(blennieAt(0, 0), bounds, [])).toBeNull();
    expect(pocketExit(waiting(LOITER_SECONDS - 0.01), bounds, [])).toBeNull();
    expect(pocketExit(waiting(LOITER_SECONDS), bounds, [])).not.toBeNull();
  });

  it('poche ouverte d’un seul côté : vise l’ouverture, sans traverser un mur', () => {
    const pocket: Obstacle[] = [
      wall(0, 0.12, 0, 0.02, 0.14),
      wall(1, 0, 0.12, 0.14, 0.02),
      wall(2, 0, -0.12, 0.14, 0.02),
    ];
    const exit = pocketExit(waiting(LOITER_SECONDS), bounds, pocket);
    expect(exit?.x).toBeLessThan(-0.2);
    expect(Math.abs(exit?.z ?? 1)).toBeLessThan(0.05);
  });

  it('coraux bas tout autour : passe au-dessus, sans quitter son étage', () => {
    const top = bounds.preferredMaxY;
    const low = (o: BoxObstacle): BoxObstacle => ({ ...o, y: water.minY, halfY: 0.02 });
    const ring = [
      wall(0, 0.12, 0, 0.02, 0.14),
      wall(1, -0.12, 0, 0.02, 0.14),
      wall(2, 0, 0.12, 0.14, 0.02),
      wall(3, 0, -0.12, 0.14, 0.02),
    ].map(low);
    expect(top - (water.minY + 0.02)).toBeGreaterThan(0.055);
    const fish = waiting(LOITER_SECONDS, { y: water.minY + 0.02 });
    const exit = { ...pocketExit(fish, bounds, ring) };
    expect(exit.y).toBe(top);
    expect(Math.hypot(exit.x ?? 0, exit.z ?? 0)).toBeGreaterThan(0.2);
  });

  it('reste dans les bornes de nage, au coin du bac', () => {
    const { hard } = bounds;
    const corner = { x: hard.maxX, z: hard.maxZ };
    const fish = waiting(LOITER_SECONDS, { ...corner, loiterX: corner.x, loiterZ: corner.z });
    const exit = { ...pocketExit(fish, bounds, []) };
    expect(exit.x).toBeLessThanOrEqual(hard.maxX);
    expect(exit.z).toBeLessThanOrEqual(hard.maxZ);
    expect(Math.hypot(corner.x - (exit.x ?? 0), corner.z - (exit.z ?? 0))).toBeGreaterThan(0.2);
  });

  it('contre un obstacle : s’en écarte tout de suite, à l’horizontale', () => {
    const face = 0.05;
    const obstacles = [wall(0, 0.1, 0, face, 0.2)];
    const touching = blennieAt(0.05 - TOUCH_ROOM + 0.001, 0);
    const exit = { ...pocketExit(touching, bounds, obstacles) };
    expect(exit.x).toBeLessThan(touching.x);
    expect(exit.y).toBe(LOW);
    expect(exit.z).toBe(0);
    expect(pocketExit(blennieAt(0.05 - TOUCH_ROOM - 0.001, 0), bounds, obstacles)).toBeNull();
  });

  it('juste au-dessus d’un obstacle : aucun écart horizontal', () => {
    const under: BoxObstacle = { ...wall(0, 0, 0, 0.1, 0.1), y: LOW - 0.06, halfY: 0.05 };
    expect(pocketExit(blennieAt(0, 0), bounds, [under])).toBeNull();
  });
});

describe('sortie de poche (#424) : quand elle attend sur place', () => {
  /** Vrai si un pas de nage avec `mode` diffère de celui d'une blennie qui n'attend pas. */
  function leaves(hunger: number, mode: Partial<typeof FREE_SWIM>): boolean {
    const step = (fish: Mutable<Fish>) => {
      stepFish(fish, 1 / 60, bounds, 0, 0, 0, [], null, { ...FREE_SWIM, ...mode });
      return [fish.yaw, fish.speed];
    };
    const stuck = step(waiting(LOITER_SECONDS, { hunger }));
    return stuck.join() !== step(blennieAt(0, 0, { hunger })).join();
  }

  it('part en nage libre, ou repue avec de la nourriture dans le bac', () => {
    expect(leaves(0, {})).toBe(true);
    expect(leaves(0.9, {})).toBe(true);
    expect(leaves(0, { foodInTank: true })).toBe(true);
  });

  it('reste la nuit, ou affamée avec de la nourriture dans le bac', () => {
    expect(leaves(0, { rest: 0.5 })).toBe(false);
    expect(leaves(0.9, { foodInTank: true })).toBe(false);
  });
});

describe('sortie de poche (#424) : sauvegarde', () => {
  const reefOf = (species: SpeciesId) =>
    createWorld(101, [{ species, count: 1 }], [], [], 'recif') as MutableWorld;

  it('relue en pleine attente, la blennie nage ensuite au bit près', () => {
    const world = reefOf('blennie');
    advanceInPlace(world, 8 * 60);
    expect((world.entities[0] as Fish).loiterTime).toBeGreaterThan(0);
    const read = parseWorld(serializeWorld(world));
    if (!read.ok) throw new Error(read.error);
    const copy = read.world as MutableWorld;
    advanceInPlace(world, 60 * 60);
    advanceInPlace(copy, 60 * 60);
    expect(copy.entities).toEqual(world.entities);
  });

  /** Relit une sauvegarde dont le premier poisson reçoit les champs `patch`. */
  function reread(species: SpeciesId, patch: Record<string, unknown>) {
    const data = JSON.parse(serializeWorld(reefOf(species))) as { fish: object[] };
    data.fish[0] = { ...data.fish[0], ...patch };
    return parseWorld(JSON.stringify(data));
  }

  it.each([
    ['absente', 'blennie', {}],
    ['incomplète', 'blennie', { loiterX: 0, loiterTime: 3 }],
    ['d’une autre espèce', 'gramma', { loiterX: 0, loiterZ: 0, loiterTime: 3 }],
  ] as const)('attente %s : ignorée', (_, species, patch) => {
    const read = reread(species, patch);
    if (!read.ok) throw new Error(read.error);
    expect((read.world.entities[0] as Fish).loiterTime).toBeUndefined();
  });

  it('attente non numérique : sauvegarde refusée', () => {
    const read = reread('blennie', { loiterX: 0, loiterZ: 'a', loiterTime: 3 });
    expect(read.ok).toBe(false);
  });
});
