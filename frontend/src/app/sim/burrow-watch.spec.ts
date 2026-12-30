import {
  behaviorTarget,
  boutRemaining,
  BURROW_CANDIDATES,
  burrowHome,
  createWatchStep,
  speciesBehavior,
  watchInto,
  type BehaviorContext,
  type BehaviorParams,
} from './behaviors';
import {
  BURROW_REACH,
  burrowEmergence,
  dartPellet,
  holdInBurrowInPlace,
  lookAtNearestInPlace,
  WATCH_DART_RADIUS,
  WATCH_LOOK_RADIUS,
  WATCH_MIN_LIGHT,
  watchLight,
  type BurrowHold,
} from './burrow-watch';
import { SIM_DT } from './constants';
import { environmentWater } from './environment';
import type { FoodPellet } from './food';
import { SPECIES } from './species';
import { swimBounds, type Fish } from './swimmer';
import { advanceInPlace, createWorld, feedInPlace } from './world';
import type { MutableWorld } from './world-types';

const GOBIE = SPECIES.gobie;
const GUET = speciesBehavior('gobie') as BehaviorParams;
const BOUNDS = swimBounds(GOBIE, environmentWater('recif'));
const SEEDS = [0, 1, 42, 777, 4294967295];

function gobie(id: number, x: number, z: number, y = BOUNDS.hard.minY): Fish {
  return {
    id,
    kind: 'fish',
    species: 'gobie',
    x,
    y,
    z,
    yaw: 0,
    pitch: 0,
    speed: GOBIE.cruiseSpeed,
    turn: 0,
    pitchTarget: 0,
    phase: 0,
    ascent: 0,
    hunger: 0.5,
    health: 1,
    rng: 1,
    px: x,
    py: y,
    pz: z,
    pyaw: 0,
    ppitch: 0,
    pphase: 0,
  };
}

function pellet(x: number, y: number, z: number): FoodPellet {
  return { id: 0, x, y, z, vy: 0, age: 0, floatY: 0.5, floatTime: 2, restY: y };
}

function ctx(partial: Partial<BehaviorContext>): BehaviorContext {
  return { seed: 1, time: 0, landedFood: false, fishes: [], obstacles: [], ...partial };
}

/** Premier temps (au pas) d'un épisode de guet du poisson `id`. */
function firstWatch(seed: number, id: number): number {
  for (let t = 0; t < 10 * GUET.period; t += SIM_DT) {
    if (boutRemaining(GUET, seed, id, t) > 0) {
      return t;
    }
  }
  throw new Error('aucun guet');
}

/** Premier temps (au pas) après `from` hors de tout épisode de guet. */
function firstRest(seed: number, id: number, from: number): number {
  for (let t = from; t < from + 10 * GUET.period; t += SIM_DT) {
    if (boutRemaining(GUET, seed, id, t) <= 0) {
      return t;
    }
  }
  throw new Error('guet sans fin');
}

function home(
  seed: number,
  id: number,
  obstacles: MutableWorld['obstacles'] = [],
  near = { x: 0, z: 0 },
) {
  const out = { x: 0, y: 0, z: 0 };
  const found = burrowHome({ id, ...near }, seed, BOUNDS, obstacles, GOBIE.wallMargin, out);
  if (found === null) {
    throw new Error('aucun terrier');
  }
  return out;
}

/** Tenue au terrier de `fish` au pas de contexte `c`, ou `null`. */
function holdOf(fish: Fish, c: BehaviorContext): BurrowHold | null {
  const step = createWatchStep();
  watchInto(fish, GOBIE.wallMargin, BOUNDS, c, step);
  return step.holding ? step.hold : null;
}

const hold = (): BurrowHold => ({ x: 0, y: 0, z: 0, look: false, lookX: 0, lookZ: 0 });

describe('guet au terrier (#1380) : calendrier', () => {
  it('le gobie guette ; la blennie, non', () => {
    expect(GUET.kind).toBe('guet');
    expect(speciesBehavior('blennie')).toBeNull();
  });

  it('épisodes bornés : au plus un par fenêtre, de 15 à 30 s', () => {
    for (const seed of SEEDS) {
      for (const id of [0, 3, 17]) {
        let start = -1;
        for (let t = 0; t < 20 * GUET.period; t += SIM_DT) {
          const on = boutRemaining(GUET, seed, id, t) > 0;
          if (on && start < 0) {
            start = t;
          } else if (!on && start >= 0) {
            const length = t - start;
            expect(length).toBeGreaterThanOrEqual(GUET.minDuration - 2 * SIM_DT);
            expect(length).toBeLessThanOrEqual(GUET.maxDuration + 2 * SIM_DT);
            start = -1;
          }
        }
      }
    }
  });
});

describe('guet au terrier (#1380) : entre abri et sortie', () => {
  const seed = 42;
  const id = 5;
  const t = firstWatch(seed, id);
  const entry = home(seed, id);

  it('entrée du terrier au ras du sable, hors des obstacles', () => {
    expect(entry.y).toBe(BOUNDS.hard.minY);
    expect(entry.x).toBeGreaterThanOrEqual(BOUNDS.spawn.minX);
    expect(entry.x).toBeLessThanOrEqual(BOUNDS.spawn.maxX);
  });

  it('plusieurs terriers : il gagne le plus proche de lui, toujours le même au même endroit', () => {
    const entries = new Set<string>();
    for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) {
      const a = home(seed, id, [], { x, z: 0 });
      const b = home(seed, id, [], { x, z: 0 });
      expect(a).toEqual(b);
      entries.add(`${a.x},${a.z}`);
    }
    expect(entries.size).toBeGreaterThan(1);
    expect(entries.size).toBeLessThanOrEqual(BURROW_CANDIDATES);
  });

  it('bac plein d’obstacles : aucun terrier, ni guet ni point visé', () => {
    const wall = [{ id: 0, shape: 'sphere' as const, x: 0, y: 0, z: 0, radius: 5 }];
    const c = ctx({ seed, time: t, obstacles: wall });
    const out = { x: 0, y: 0, z: 0 };
    const f = gobie(id, 0, 0);
    expect(burrowHome(f, seed, BOUNDS, wall, GOBIE.wallMargin, out)).toBeNull();
    expect(behaviorTarget(f, GOBIE.bodyLength, GOBIE.wallMargin, BOUNDS, c, out)).toBeNull();
    expect(holdOf(f, c)).toBeNull();
  });

  it('loin du terrier pendant le guet : retour à l’entrée, sans s’y tenir', () => {
    // Hors de portée, mais ce terrier reste le plus proche quel que soit le nombre de candidats.
    const far = gobie(id, entry.x + 2 * BURROW_REACH, entry.z);
    const c = ctx({ seed, time: t });
    const out = { x: 0, y: 0, z: 0 };
    expect(behaviorTarget(far, GOBIE.bodyLength, GOBIE.wallMargin, BOUNDS, c, out)).toEqual(entry);
    expect(holdOf(far, c)).toBeNull();
  });

  it('à l’entrée pendant le guet : il s’y tient, au terrier', () => {
    const near = gobie(id, entry.x + BURROW_REACH / 2, entry.z);
    const got = holdOf(near, ctx({ seed, time: t }));
    expect(got).toMatchObject({ x: entry.x, y: entry.y, z: entry.z, look: false });
  });

  it('juste à `BURROW_REACH` : pas encore au terrier', () => {
    const edge = gobie(id, entry.x + BURROW_REACH, entry.z);
    expect(holdOf(edge, ctx({ seed, time: t }))).toBeNull();
  });

  it('épisode fini : ni guet ni point visé, il ressort nager', () => {
    const after = firstRest(seed, id, t);
    const near = gobie(id, entry.x, entry.z);
    const c = ctx({ seed, time: after });
    expect(holdOf(near, c)).toBeNull();
    const out = { x: 0, y: 0, z: 0 };
    expect(behaviorTarget(near, GOBIE.bodyLength, GOBIE.wallMargin, BOUNDS, c, out)).toBeNull();
  });

  it('la nuit : aucun guet ni sortie, même un granulé tout près', () => {
    const near = gobie(id, entry.x, entry.z);
    const food = [pellet(entry.x + 0.02, entry.y, entry.z)];
    for (const intensity of [0, WATCH_MIN_LIGHT - 0.01]) {
      const c = ctx({ seed, time: t, food, intensity });
      expect(holdOf(near, c)).toBeNull();
      const out = { x: 0, y: 0, z: 0 };
      expect(behaviorTarget(near, GOBIE.bodyLength, GOBIE.wallMargin, BOUNDS, c, out)).toBeNull();
    }
    expect(watchLight(WATCH_MIN_LIGHT)).toBe(true);
    expect(watchLight(undefined)).toBe(true);
    expect(watchLight(Number.NaN)).toBe(true); // valeur non finie : plein jour
  });

  it('les yeux suivent l’animal le plus proche, pas lui-même', () => {
    const near = gobie(id, entry.x, entry.z);
    const other = gobie(9, entry.x + 0.1, entry.z + 0.1);
    const farther = gobie(10, entry.x - 0.2, entry.z);
    const c = ctx({ seed, time: t, fishes: [near, farther, other] });
    const got = holdOf(near, c);
    expect(got).toMatchObject({ look: true, lookX: other.x, lookZ: other.z });
  });
});

describe('guet au terrier (#1380) : sortie vers la nourriture', () => {
  const seed = 42;
  const id = 5;
  const t = firstWatch(seed, id);
  const entry = home(seed, id);

  it('granulé à moins de `WATCH_DART_RADIUS` : il sort vers lui', () => {
    const near = gobie(id, entry.x, entry.z);
    const food = [pellet(entry.x + WATCH_DART_RADIUS * 0.8, entry.y, entry.z)];
    const c = ctx({ seed, time: t, food });
    expect(holdOf(near, c)).toBeNull();
    const out = { x: 0, y: 0, z: 0 };
    expect(behaviorTarget(near, GOBIE.bodyLength, GOBIE.wallMargin, BOUNDS, c, out)).toEqual({
      x: food[0].x,
      y: food[0].y,
      z: food[0].z,
    });
  });

  it('granulé au-delà du rayon : il reste au terrier', () => {
    const near = gobie(id, entry.x, entry.z);
    const food = [pellet(entry.x + WATCH_DART_RADIUS * 1.2, entry.y, entry.z)];
    const c = ctx({ seed, time: t, food });
    expect(holdOf(near, c)).not.toBeNull();
  });

  it('granulé visé : le plus proche de l’entrée, le premier à égalité', () => {
    const a = pellet(entry.x + 0.05, entry.y, entry.z);
    const b = pellet(entry.x - 0.05, entry.y, entry.z);
    const c = pellet(entry.x + 0.02, entry.y, entry.z);
    expect(dartPellet(entry, [a, b], WATCH_DART_RADIUS)).toBe(a);
    expect(dartPellet(entry, [a, b, c], WATCH_DART_RADIUS)).toBe(c);
    expect(dartPellet(entry, [], WATCH_DART_RADIUS)).toBeNull();
    expect(dartPellet(entry, [a], 0)).toBeNull();
  });

  it('même graine, même sortie : deux mondes identiques au bit près', () => {
    const run = (s: number): MutableWorld => {
      const world = createWorld(s, [{ species: 'gobie', count: 1 }], [], [], 'recif');
      const w = world as MutableWorld;
      const fish = w.entities[0];
      const at = firstWatch(s, fish.id);
      advanceInPlace(w, Math.ceil(at / SIM_DT) + Math.round(6 / SIM_DT));
      const entryOf = home(s, fish.id, w.obstacles, fish);
      feedInPlace(w, entryOf.x + 0.08, entryOf.z);
      advanceInPlace(w, Math.round(8 / SIM_DT));
      return w;
    };
    for (const s of [3, 42]) {
      expect(JSON.stringify(run(s))).toBe(JSON.stringify(run(s)));
    }
  });
});

describe('guet au terrier (#1380) : immobilité au terrier', () => {
  it('glisse vers l’entrée, à plat, à vitesse minimale, sans tirage', () => {
    const fish = { ...gobie(1, 0.01, 0.01, BOUNDS.hard.minY + 0.02), pitch: 0.2 };
    const target: BurrowHold = { ...hold(), x: 0, y: BOUNDS.hard.minY, z: 0 };
    for (let i = 0; i < 600; i++) {
      holdInBurrowInPlace(fish, GOBIE, SIM_DT, BOUNDS.hard, target);
    }
    expect(fish.x).toBeCloseTo(0, 6);
    expect(fish.z).toBeCloseTo(0, 6);
    expect(fish.y).toBeCloseTo(BOUNDS.hard.minY, 6);
    expect(fish.pitch).toBeCloseTo(0, 6);
    expect(fish.speed).toBe(GOBIE.minSpeed);
    expect(fish.rng).toBe(1);
  });

  it('tourne la tête vers l’animal suivi, au plus `WATCH_TURN_RATE`', () => {
    const fish = gobie(1, 0, 0);
    const target: BurrowHold = { x: 0, y: BOUNDS.hard.minY, z: 0, look: true, lookX: 0, lookZ: 1 };
    holdInBurrowInPlace(fish, GOBIE, SIM_DT, BOUNDS.hard, target);
    expect(fish.yaw).toBeGreaterThan(0);
    expect(fish.yaw).toBeLessThan(Math.PI / 2);
    for (let i = 0; i < 200; i++) {
      holdInBurrowInPlace(fish, GOBIE, SIM_DT, BOUNDS.hard, target);
    }
    expect(fish.yaw).toBeCloseTo(Math.PI / 2, 6);
  });

  it('reste dans ses bornes de nage, même visé hors d’elles', () => {
    const fish = gobie(1, 0, 0);
    const target: BurrowHold = { ...hold(), x: 99, y: -1, z: -99 };
    holdInBurrowInPlace(fish, GOBIE, 1, BOUNDS.hard, target);
    expect(fish.x).toBe(BOUNDS.hard.maxX);
    expect(fish.y).toBe(BOUNDS.hard.minY);
    expect(fish.z).toBe(BOUNDS.hard.minZ);
  });

  it('voisin suivi : le plus proche, strictement dans `WATCH_LOOK_RADIUS`', () => {
    const self = gobie(1, 0, 0);
    const out = hold();
    lookAtNearestInPlace(self, [self, gobie(2, WATCH_LOOK_RADIUS, 0)], out);
    expect(out.look).toBe(false);
    lookAtNearestInPlace(self, [gobie(2, 0.1, 0), gobie(3, 0.05, 0)], out);
    expect(out).toMatchObject({ look: true, lookX: 0.05 });
  });

  it('dans un monde : le gobie gagne son terrier pendant le guet et s’y tient', () => {
    const w = createWorld(25, [{ species: 'gobie', count: 1 }], [], [], 'recif') as MutableWorld;
    const fish = w.entities[0];
    const start = firstWatch(25, fish.id);
    const end = firstRest(25, fish.id, start);

    advanceInPlace(w, Math.ceil(start / SIM_DT));
    let held = false;
    while (w.time < end - SIM_DT) {
      advanceInPlace(w, 1);
      const f = w.entities[0];
      const entry = home(25, f.id, w.obstacles, f);
      if (Math.hypot(f.x - entry.x, f.z - entry.z) < BURROW_REACH && f.speed === GOBIE.minSpeed) {
        held = true;
        break;
      }
    }
    expect(held).toBe(true);
  });
});

describe('guet au terrier (#1380) : posture du rendu', () => {
  it('rentré à l’entrée, sorti à `BURROW_REACH`', () => {
    expect(burrowEmergence(0)).toBe(1);
    expect(burrowEmergence(BURROW_REACH / 2)).toBeCloseTo(0.5, 12);
    expect(burrowEmergence(BURROW_REACH)).toBe(0);
    expect(burrowEmergence(1)).toBe(0);
    expect(burrowEmergence(Number.NaN)).toBe(0);
    expect(burrowEmergence(-1)).toBe(0);
  });
});
