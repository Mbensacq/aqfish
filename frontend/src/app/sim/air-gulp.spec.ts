import { gulpsAir, SURFACE_TOUCH } from './air-gulp';
import { SIM_DT } from './constants';
import { environmentById, environmentWater } from './environment';
import { obstacleDistance } from './obstacles';
import { CORYDORA, SPECIES } from './species';
import { FREE_SWIM } from './swim-steering';
import { createFish, stepFish, swimBounds, type Fish } from './swimmer';
import { MAX_TANK, TANK_LIMITS, type Box3, type TankDimensions } from './tank';
import { advanceInPlace, createDefaultWorld, createWorld } from './world';
import type { MutableWorld } from './world-types';

/**
 * Issue #1324 : le corydora monte avaler de l'air jusqu'à la surface, puis replonge. Mesures
 * en temps simulé (graines fixes, pas de `SIM_DT`). Une simulation par graine et par bac,
 * partagée par les assertions (`beforeAll`, docs/PIEGES.md : job unitaire au ras de son délai).
 */

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** Une excursion d'un corydora, du pas où `ascent` devient positif à son retour en bas. */
interface Excursion {
  /** Hauteur maximale atteinte, en fraction de la hauteur d'eau. */
  peak: number;
  /** Secondes entre le départ et le premier retour sous 25 % de la hauteur d'eau, après le sommet. */
  backLow: number;
  /** Fin vue (`ascent` revenu à 0) pendant la simulation. */
  ended: boolean;
}

interface Run {
  readonly excursions: readonly Excursion[];
  /** Plus grand nombre de corydoras en excursion (aller et retour) au même pas. */
  readonly maxTogether: number;
  /** Plus grande pénétration d'un centre dans un obstacle du décor, en mètres (0 : aucune). */
  readonly deepestInObstacle: number;
  /** Centre le plus bas et le plus haut, en mètres. */
  readonly minY: number;
  readonly maxY: number;
}

const NORMAL = { x: 0, y: 0, z: 0 };
const SEEDS = [1, 2, 3] as const;
const DEFAULT_WATER = environmentWater('tropical');
/** Critères de l'issue, en fraction de la hauteur d'eau. */
const SURFACE_RATIO = 0.9;
const LOW_RATIO = 0.25;

function heightRatio(y: number, water: Box3): number {
  return (y - water.minY) / (water.maxY - water.minY);
}

function corydoras(world: MutableWorld): readonly Fish[] {
  return world.entities.filter((e): e is Fish => e.species === 'corydora');
}

/** Plus grande pénétration du centre de `f` dans un obstacle de `world`, en mètres. */
function depthInObstacles(world: MutableWorld, f: Fish): number {
  let deepest = 0;
  for (const o of world.obstacles) {
    deepest = Math.max(deepest, -obstacleDistance(o, f.x, f.y, f.z, NORMAL));
  }
  return deepest;
}

/** Excursion de `f` mise à jour pour le pas `i` (ouverte, suivie, puis refermée en bas). */
function follow(
  open: Map<number, Excursion & { start: number }>,
  excursions: Excursion[],
  f: Fish,
  ratio: number,
  i: number,
): void {
  let e = open.get(f.id);
  if (e === undefined && f.ascent > 0) {
    e = { peak: ratio, backLow: Infinity, ended: false, start: i };
    open.set(f.id, e);
    excursions.push(e);
  }
  if (e === undefined) {
    return;
  }
  e.peak = Math.max(e.peak, ratio);
  e.ended ||= f.ascent === 0;
  if (e.peak >= SURFACE_RATIO && ratio < LOW_RATIO) {
    e.backLow = Math.min(e.backLow, (i - e.start) * SIM_DT);
  }
  if (e.ended && ratio < LOW_RATIO) {
    open.delete(f.id);
  }
}

/** Suit les excursions des corydoras de `world` pendant `seconds` secondes simulées. */
function track(world: MutableWorld, water: Box3, seconds: number, decor = false): Run {
  const open = new Map<number, Excursion & { start: number }>();
  const excursions: Excursion[] = [];
  let maxTogether = 0;
  let deepestInObstacle = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  const steps = Math.round(seconds / SIM_DT);
  for (let i = 1; i <= steps; i++) {
    advanceInPlace(world, 1);
    let together = 0;
    for (const f of corydoras(world)) {
      minY = Math.min(minY, f.y);
      maxY = Math.max(maxY, f.y);
      if (decor) {
        deepestInObstacle = Math.max(deepestInObstacle, depthInObstacles(world, f));
      }
      together += f.ascent > 0 ? 1 : 0;
      follow(open, excursions, f, heightRatio(f.y, water), i);
    }
    maxTogether = Math.max(maxTogether, together);
  }
  return { excursions, maxTogether, deepestInObstacle, minY, maxY };
}

/** Part des excursions terminées qui ont atteint `SURFACE_RATIO`. */
function surfacedShare(run: Run): { readonly finished: number; readonly share: number } {
  const finished = run.excursions.filter((e) => e.ended);
  const surfaced = finished.filter((e) => e.peak >= SURFACE_RATIO).length;
  return { finished: finished.length, share: surfaced / finished.length };
}

describe('corydora : remontée d’air jusqu’à la surface (#1324)', () => {
  const runs = new Map<number, Run>();

  // Trois bacs tropicaux par défaut, 10 min simulées chacun (≈ 15 s en local, sans couverture).
  beforeAll(() => {
    for (const seed of SEEDS) {
      runs.set(seed, track(createDefaultWorld(seed) as MutableWorld, DEFAULT_WATER, 600));
    }
  }, 180_000);

  it.each(SEEDS)(
    'graine %s, bac par défaut, 10 min : au moins 9 remontées terminées sur 10 atteignent 90 % de la hauteur d’eau',
    (seed) => {
      const { finished, share } = surfacedShare(runs.get(seed)!);
      // 6 corydoras, une remontée toutes les 240 s en moyenne : ≈ 15 attendues.
      expect(finished).toBeGreaterThanOrEqual(5);
      expect(share).toBeGreaterThanOrEqual(0.9);
    },
  );

  it.each(SEEDS)(
    'graine %s : une remontée est brève, 30 s au plus avant le retour sous 25 % de la hauteur d’eau',
    (seed) => {
      const finished = runs.get(seed)!.excursions.filter((e) => e.ended);
      expect(finished.length).toBeGreaterThan(0);
      for (const e of finished) {
        expect(e.backLow).toBeLessThanOrEqual(30);
      }
    },
  );

  it.each(SEEDS)('graine %s : au plus 3 des 6 corydoras en excursion au même instant', (seed) => {
    expect(runs.get(seed)!.maxTogether).toBeLessThanOrEqual(3);
  });

  it.each(SEEDS)('graine %s : toujours dans les limites de nage en hauteur', (seed) => {
    const hard = swimBounds(CORYDORA, DEFAULT_WATER).hard;
    expect(runs.get(seed)!.maxY).toBeLessThanOrEqual(hard.maxY);
    expect(runs.get(seed)!.minY).toBeGreaterThanOrEqual(hard.minY);
  });
});

describe('corydora : remontée d’air aux hauteurs de bac extrêmes, décor compris (#1324)', () => {
  const tanks: readonly [string, TankDimensions][] = [
    ['minimale', { width: 1.2, height: TANK_LIMITS.height.min, depth: 0.5 }],
    ['maximale', MAX_TANK],
  ];

  // 16 corydoras (population maximale) avec le décor tropical, 3 min : ≈ 12 remontées.
  it.each(tanks)(
    'hauteur %s : dans le volume d’eau, hors du décor, et la surface atteinte',
    (_, dimensions) => {
      const place = { environment: 'tropical' as const, dimensions };
      const water = environmentWater(place);
      const world = createWorld(
        4,
        [{ species: 'corydora', count: CORYDORA.maxPopulation }],
        [],
        environmentById('tropical').decor,
        place,
      ) as MutableWorld;
      const run = track(world, water, 180, true);
      const hard = swimBounds(CORYDORA, water).hard;
      expect(run.minY).toBeGreaterThanOrEqual(hard.minY);
      expect(run.maxY).toBeLessThanOrEqual(hard.maxY);
      expect(run.maxY).toBeGreaterThanOrEqual(hard.maxY - SURFACE_TOUCH);
      expect(run.deepestInObstacle).toBeLessThanOrEqual(1e-9);
      const { finished, share } = surfacedShare(run);
      expect(finished).toBeGreaterThanOrEqual(5);
      expect(share).toBeGreaterThanOrEqual(0.9);
    },
    60_000,
  );
});

describe('remontée d’air : un seul corydora, pas à pas (#1324)', () => {
  const bounds = swimBounds(CORYDORA, DEFAULT_WATER);
  const duration = CORYDORA.depth!.ascentDuration;

  function climbing(): Mutable<Fish> {
    const fish = structuredClone(createFish(11, 0, 'corydora', bounds)) as Mutable<Fish>;
    fish.ascent = duration;
    return fish;
  }

  it('monte jusqu’à la surface en moins de la moitié de l’excursion, puis redescend', () => {
    const fish = climbing();
    let t = 0;
    while (fish.ascent > duration / 2) {
      stepFish(fish, SIM_DT, bounds);
      t += SIM_DT;
    }
    expect(t).toBeLessThan(duration / 2);
    expect(fish.y).toBeGreaterThanOrEqual(bounds.hard.maxY - SURFACE_TOUCH);
    // Le temps de basculer (tangage borné) : redescendu sous le point de contact en 3 s.
    const top = fish.y;
    for (let i = 0; i < Math.round(3 / SIM_DT); i++) {
      stepFish(fish, SIM_DT, bounds);
    }
    expect(fish.y).toBeLessThan(top);
    expect(fish.pitch).toBeLessThan(0);
  });

  it('vitesse toujours dans [minSpeed, maxSpeed] pendant l’excursion', () => {
    const fish = climbing();
    while (fish.ascent > 0) {
      stepFish(fish, SIM_DT, bounds);
      expect(fish.speed).toBeGreaterThanOrEqual(CORYDORA.minSpeed);
      expect(fish.speed).toBeLessThanOrEqual(CORYDORA.maxSpeed);
    }
  });

  it('la nourriture en vue garde la priorité : l’excursion s’arrête, aucune ne commence', () => {
    const fish = climbing();
    const food = { x: fish.x, y: bounds.hard.minY, z: fish.z };
    stepFish(fish, SIM_DT, bounds, 0, 0, 0, [], food);
    expect(fish.ascent).toBe(0);
    // Sans la nourriture, ≈ 4 remontées commenceraient en 1 000 s.
    let started = 0;
    for (let i = 0; i < Math.round(1000 / SIM_DT); i++) {
      stepFish(fish, SIM_DT, bounds, 0, 0, 0, [], food);
      started += fish.ascent > 0 ? 1 : 0;
    }
    expect(started).toBe(0);
  });

  it('nourriture dans le bac, en chute ou posée : aucune excursion ne commence', () => {
    const fish = structuredClone(createFish(11, 0, 'corydora', bounds)) as Mutable<Fish>;
    const mode = { ...FREE_SWIM, foodInTank: true };
    let started = 0;
    for (let i = 0; i < Math.round(1000 / SIM_DT); i++) {
      stepFish(fish, SIM_DT, bounds, 0, 0, 0, [], null, mode);
      started += fish.ascent > 0 ? 1 : 0;
    }
    expect(started).toBe(0);
  });

  it('déterministe : même poisson, mêmes pas ⇒ même état au bit près', () => {
    const a = climbing();
    const b = climbing();
    for (let i = 0; i < Math.round(duration / SIM_DT); i++) {
      stepFish(a, SIM_DT, bounds);
      stepFish(b, SIM_DT, bounds);
    }
    expect(b).toEqual(a);
  });

  it('le corydora et les gouramis (#1325) seuls avalent de l’air : les autres gardent leur remontée', () => {
    expect(
      Object.values(SPECIES)
        .filter(gulpsAir)
        .map((def) => def.id)
        .sort(),
    ).toEqual(['corydora', 'gourami', 'miel']);
  });
});
