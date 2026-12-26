import {
  DIG_DIVE_PITCH,
  DIG_PITCH,
  DIG_REACH,
  digPitchGoal,
  digShare,
  digsHeadDown,
  steepestDive,
} from './floor-dig';
import { hasLandedFood } from './behaviors';
import { ENVIRONMENTS, environmentWater, type EnvironmentId } from './environment';
import { parseWorld, serializeWorld } from './save';
import { SPECIES } from './species';
import type { DecorItem } from './decor';
import { advanceInPlace, boundsFor, createWorld, feedInPlace } from './world';
import type { Entity, MutableWorld } from './world-types';

const DEGREES = Math.PI / 180;
/** Bascule demandée par l'issue #1396 : 25 degrés au moins. */
const TIPPED = -25 * DEGREES;
const PITCH_EPSILON = 1e-9;

/** Fond couvert de roches, une tous les 30 cm environ. */
const ROCKY_FLOOR: readonly DecorItem[] = [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].flatMap((x, i) =>
  [-0.4, 0, 0.4].map((z, j) => ({
    kind: 'rock' as const,
    x,
    z,
    rotation: i + j,
    scale: 1,
    seed: 10 * i + j,
  })),
);

function pond(seed: number, place: EnvironmentId, decor: readonly DecorItem[]): MutableWorld {
  const population =
    place === 'bassin'
      ? ([
          { species: 'koi', count: 3 },
          { species: 'rouge', count: 4 },
        ] as const)
      : ([{ species: 'rouge', count: 3 }] as const);
  return createWorld(seed, population, [], decor, place) as MutableWorld;
}

/** Avance de `seconds` après quatre dépôts, `visit` appelé sur chaque poisson à chaque pas. */
function feedAndWatch(
  world: MutableWorld,
  seconds: number,
  visit: (fish: Entity, landed: boolean) => void,
): void {
  for (const [x, z] of [
    [0, 0],
    [0.3, 0.1],
    [-0.3, 0.1],
    [0.1, -0.1],
  ]) {
    feedInPlace(world, x, z);
  }
  for (let k = 0; k < 60 * seconds; k++) {
    advanceInPlace(world, 1);
    const landed = hasLandedFood(world.food);
    world.entities.forEach((fish) => visit(fish, landed));
  }
}

describe('fouille tête en bas : règles (#1396)', () => {
  it('koï et poisson rouge seulement, le corydora garde sa pose', () => {
    expect(digsHeadDown('koi')).toBe(true);
    expect(digsHeadDown('rouge')).toBe(true);
    expect(digsHeadDown('corydora')).toBe(false);
    expect(steepestDive(SPECIES.koi)).toBe(DIG_PITCH);
    expect(steepestDive(SPECIES.corydora)).toBe(SPECIES.corydora.maxPitch);
  });

  it('inclinaison visée : descente de loin, bascule de plus de 25 degrés au plancher', () => {
    expect(digPitchGoal(1)).toBe(-DIG_DIVE_PITCH);
    expect(digPitchGoal(DIG_REACH)).toBe(-DIG_DIVE_PITCH);
    expect(digPitchGoal(0)).toBeCloseTo(-DIG_PITCH, 12);
    expect(digPitchGoal(-0.01)).toBeCloseTo(-DIG_PITCH, 12);
    expect(digPitchGoal(0)).toBeLessThan(TIPPED);
  });

  it('part de la bascule : 0 en nage et en descente, 1 au plus fort, 0 pour les autres', () => {
    expect(digShare({ species: 'koi', pitch: 0.2 })).toBe(0);
    expect(digShare({ species: 'koi', pitch: -DIG_DIVE_PITCH })).toBe(0);
    expect(digShare({ species: 'koi', pitch: -DIG_PITCH })).toBeCloseTo(1, 12);
    expect(digShare({ species: 'rouge', pitch: -2 })).toBe(1);
    expect(digShare({ species: 'koi', pitch: Number.NaN })).toBe(0);
    expect(digShare({ species: 'corydora', pitch: -DIG_PITCH })).toBe(0);
  });
});

describe('fouille tête en bas : dans le monde (#1396)', () => {
  for (const place of ['bassin', 'eaufroide'] as const) {
    it(`${place} : au fond, basculé d’au moins 25 degrés, seulement avec un granulé posé`, () => {
      const tipped = new Set<string>();
      for (const seed of [1, 3, 42]) {
        const world = pond(seed, place, ENVIRONMENTS[place].decor);
        const floors = { koi: 0, rouge: 0 };
        floors.rouge = boundsFor('rouge', place).hard.minY;
        floors.koi = boundsFor('koi', place).hard.minY;
        advanceInPlace(world, 60);
        feedAndWatch(world, 60, (fish) => {
          expect(fish.pitch).toBeGreaterThanOrEqual(-DIG_PITCH - PITCH_EPSILON);
          if (fish.pitch <= TIPPED) {
            tipped.add(fish.species);
            const height = fish.y - floors[fish.species as 'koi' | 'rouge'];
            expect(height).toBeLessThan(2 * DIG_REACH);
          }
        });
      }
      expect([...tipped].sort()).toEqual(place === 'bassin' ? ['koi', 'rouge'] : ['rouge']);
    }, 60_000);
  }

  it('sans nourriture, aucun poisson ne bascule', () => {
    const world = pond(42, 'bassin', ENVIRONMENTS.bassin.decor);
    for (let k = 0; k < 3600; k++) {
      advanceInPlace(world, 1);
      for (const fish of world.entities) {
        expect(fish.pitch).toBeGreaterThanOrEqual(-SPECIES[fish.species].maxPitch);
      }
    }
  }, 60_000);

  it('retour à plat en douceur, même quand le dernier granulé disparaît', () => {
    const world = pond(42, 'bassin', ENVIRONMENTS.bassin.decor);
    const before = new Map<number, number>();
    let steepest = 0;
    feedAndWatch(world, 70, (fish) => {
      const last = before.get(fish.id) ?? fish.pitch;
      steepest = Math.max(steepest, Math.abs(fish.pitch - last));
      before.set(fish.id, fish.pitch);
    });
    expect(hasLandedFood(world.food)).toBe(false);
    expect(steepest).toBeLessThan(DEGREES);
    for (const fish of world.entities) {
      expect(fish.pitch).toBeGreaterThanOrEqual(-SPECIES[fish.species].maxPitch);
    }
  }, 60_000);

  it('fond rocheux : états valides, dans l’eau, et même suite à graine égale', () => {
    const water = environmentWater('bassin');
    const run = () => {
      const world = pond(7, 'bassin', ROCKY_FLOOR);
      feedAndWatch(world, 45, (fish) => {
        expect(Number.isFinite(fish.x + fish.y + fish.z + fish.pitch)).toBe(true);
        expect(fish.y).toBeGreaterThanOrEqual(water.minY);
        expect(fish.pitch).toBeGreaterThanOrEqual(-DIG_PITCH - PITCH_EPSILON);
      });
      return JSON.stringify(world);
    };
    expect(run()).toBe(run());
  }, 60_000);

  it('fond rocheux : koï et poisson rouge basculent d’au moins 25 degrés (#1407)', () => {
    const tipped = new Set<string>();
    feedAndWatch(pond(7, 'bassin', ROCKY_FLOOR), 45, (fish) => {
      if (fish.pitch <= TIPPED) {
        tipped.add(fish.species);
      }
    });
    expect([...tipped].sort()).toEqual(['koi', 'rouge']);
  }, 60_000);

  it('un alevin ne bascule pas : il reste dans ses plantes', () => {
    const world = pond(42, 'bassin', ENVIRONMENTS.bassin.decor);
    for (const fish of world.entities as unknown as { growth?: number }[]) {
      fish.growth = 0.1;
    }
    feedAndWatch(world, 45, (fish) => {
      expect(fish.pitch).toBeGreaterThanOrEqual(-SPECIES[fish.species].maxPitch);
    });
  }, 60_000);

  it('un monde sauvegardé en pleine fouille se recharge', () => {
    const world = pond(42, 'bassin', ENVIRONMENTS.bassin.decor);
    feedAndWatch(world, 1, () => undefined);
    let saved: string | null = null;
    for (let k = 0; k < 60 * 50 && saved === null; k++) {
      advanceInPlace(world, 1);
      if (world.entities.some((fish) => digShare(fish) > 0.9)) {
        saved = serializeWorld(world);
      }
    }
    expect(saved).not.toBeNull();
    expect(parseWorld(saved!).ok).toBe(true);
  }, 60_000);
});
