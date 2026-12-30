import { SIM_DT } from './constants';
import type { BehaviorContext } from './behaviors';
import type { DecorItem } from './decor';
import { advanceEcosystemInPlace } from './ecosystem-step';
import {
  cachedRockSpots,
  nearestRockSpot,
  peckInPlace,
  pecksDuring,
  PECK_COVER,
  PECK_PERIOD,
  ROCK_GRAZE_TILT,
  ROCK_NEAR,
  rockSpots,
  touchesRock,
  type RockSpot,
} from './rock-graze';
import { rockSpotOf } from './rock-graze-holds';
import { rockGrazeSpot } from './rock-graze-target';
import { parseWorld, serializeWorld } from './save';
import { CHIRURGIEN } from './species';
import type { Fish } from './swimmer';
import { feedInPlace, advanceInPlace, cloneWorld, createDefaultWorld } from './world';
import { boundsFor } from './world-place-tables';
import type { Entity, MutableWorld } from './world-types';

const TWENTY_DEGREES = (20 * Math.PI) / 180;
const SEEDS = [1, 2, 42];

/** Récif par défaut, vitres couvertes d'algues à `cover`. */
function reef(seed: number, cover: number): MutableWorld {
  const world = cloneWorld(createDefaultWorld(seed, 'recif'));
  if (cover > 0) {
    world.water = { ...world.water, algae: new Array<number>(8).fill(cover) };
  }
  return world;
}

function surgeons(world: MutableWorld): Entity[] {
  return world.entities.filter((e) => e.species === 'chirurgien');
}

function spotsOf(world: MutableWorld): readonly RockSpot[] {
  const { hard } = boundsFor('chirurgien', world);
  return cachedRockSpots(world.decor, world.obstacles, hard, CHIRURGIEN.bodyLength);
}

function totalCover(world: MutableWorld): number {
  return (world.water.algae ?? []).reduce((sum, c) => sum + c, 0);
}

/** Avance pas à pas jusqu'à ce qu'un chirurgien touche une roche ; le renvoie. */
function untilContact(world: MutableWorld): { fish: Entity; spot: RockSpot } {
  for (let i = 0; i < 90 / SIM_DT; i++) {
    advanceInPlace(world, 1);
    for (const fish of surgeons(world)) {
      const spot = rockSpotOf(fish);
      if (spot !== null && touchesRock(fish, spot) && fish.pitch === -CHIRURGIEN.maxPitch) {
        return { fish, spot };
      }
    }
  }
  throw new Error('aucun chirurgien à la roche');
}

describe('points d’arrêt contre les roches (#1394)', () => {
  const world = reef(42, 0);
  const { hard } = boundsFor('chirurgien', world);

  it('chaque roche du récif en a, dans les bornes de nage, museau à une demi-longueur', () => {
    const spots = rockSpots(world.decor, world.obstacles, hard, CHIRURGIEN.bodyLength);
    for (const rock of world.decor) {
      expect(spots.some((s) => Math.hypot(s.x - rock.x, s.z - rock.z) < 0.15)).toBe(true);
    }
    for (const s of spots) {
      expect(s.y).toBeGreaterThanOrEqual(hard.minY);
      const { x, y, z } = s.mouth;
      expect(Math.hypot(x - s.x, y - s.y, z - s.z)).toBeCloseTo(CHIRURGIEN.bodyLength / 2, 9);
      expect(Math.asin((s.y - y) / (CHIRURGIEN.bodyLength / 2))).toBeCloseTo(ROCK_GRAZE_TILT, 9);
    }
  });

  it('aucun sans roche : décor vide, plante ou bois seuls', () => {
    const item = { x: 0, z: 0, rotation: 0, scale: 1, seed: 5 };
    const others: DecorItem[] = [
      { ...item, kind: 'wood' },
      { ...item, kind: 'plant', form: 'tuft' },
    ];
    expect(rockSpots([], [], hard, CHIRURGIEN.bodyLength)).toEqual([]);
    expect(rockSpots(others, [], hard, CHIRURGIEN.bodyLength)).toEqual([]);
  });

  it('écarte les points pris dans un obstacle ; gardés en cache par tableau d’obstacles', () => {
    const wall = [{ id: 0, shape: 'sphere' as const, x: 0, y: 0, z: 0, radius: 5 }];
    expect(rockSpots(world.decor, wall, hard, CHIRURGIEN.bodyLength)).toEqual([]);
    expect(spotsOf(world)).toBe(spotsOf(world));
    expect(spotsOf({ ...world, obstacles: [...world.obstacles] })).not.toBe(spotsOf(world));
  });

  it('le plus proche à portée ; laissé au congénère déjà dessus', () => {
    const spots = spotsOf(world);
    const spot = spots[0];
    const at = (id: number, dx: number, species = 'chirurgien') => ({
      id,
      species,
      x: spot.x + dx,
      y: spot.y,
      z: spot.z,
    });
    expect(nearestRockSpot(at(1, -0.02), spots, [])).toBe(spot);
    expect(nearestRockSpot(at(1, -0.02), spots, [at(2, 0)])).not.toBe(spot);
    expect(nearestRockSpot(at(1, -0.02), spots, [at(2, 0, 'clown')])).toBe(spot);
    expect(nearestRockSpot(at(1, -ROCK_NEAR), [spot], [])).toBeNull();
  });
});

describe('quand le chirurgien picore (#1394)', () => {
  const world = reef(42, 0.5);
  const bounds = boundsFor('chirurgien', world);
  const spot = spotsOf(world)[0];
  const base = { ...surgeons(world)[0], x: spot.x, y: spot.y, z: spot.z, hunger: 0.5 } as Fish;
  const ctx = (time: number, change: Partial<BehaviorContext> = {}): BehaviorContext => ({
    seed: 42,
    time,
    landedFood: false,
    fishes: [],
    obstacles: world.obstacles,
    decor: world.decor,
    algae: true,
    ...change,
  });
  /** Vrai s'il picore à un moment des 80 premières secondes (deux fenêtres). */
  const pecks = (fish: Fish, change: Partial<BehaviorContext> = {}) =>
    Array.from({ length: 160 }, (_, i) => i / 2).some(
      (t) => rockGrazeSpot(fish, CHIRURGIEN.bodyLength, bounds, ctx(t, change)) !== null,
    );

  it('affamé, près d’une roche, avec des algues : oui, mais pas tout le temps', () => {
    expect(pecks(base)).toBe(true);
    const always = Array.from({ length: 80 }, (_, t) => t).every(
      (t) => rockGrazeSpot(base, CHIRURGIEN.bodyLength, bounds, ctx(t)) !== null,
    );
    expect(always).toBe(false);
  });

  it('jamais sans algues, sans roche, loin des roches, rassasié, la nuit, ni pendant un repas', () => {
    expect(pecks(base, { algae: false })).toBe(false);
    expect(pecks(base, { algae: undefined })).toBe(false);
    expect(pecks(base, { decor: [], obstacles: [] })).toBe(false);
    expect(pecks({ ...base, y: spot.y + 2 * ROCK_NEAR })).toBe(false);
    expect(pecks({ ...base, hunger: 0 })).toBe(false);
    expect(pecks(base, { intensity: 0 })).toBe(false);
    expect(pecks(base, { foodInTank: true })).toBe(false);
    expect(pecks({ ...base, species: 'clown' })).toBe(false);
  });
});

describe('coup de bec (#1394)', () => {
  it('un seul par période, quel que soit le poisson', () => {
    for (const id of [0, 3, 6, 11]) {
      let count = 0;
      for (let tick = 1; tick <= (10 * PECK_PERIOD) / SIM_DT; tick++) {
        count += pecksDuring(tick * SIM_DT, SIM_DT, id) ? 1 : 0;
      }
      expect(count).toBe(10);
    }
  });

  it('retire la bouchée aux algues et calme la faim ; rien sans algues ni faim', () => {
    const water: { algae?: number[] } = { algae: [0.4, 0, 0, 0.4] };
    const animal = { species: 'chirurgien' as const, hunger: 0.5 };
    expect(peckInPlace(water, animal)).toBeCloseTo(PECK_COVER, 12);
    expect(water.algae!.reduce((a, b) => a + b)).toBeCloseTo(0.8 - PECK_COVER, 12);
    expect(animal.hunger).toBeLessThan(0.5);
    expect(peckInPlace({}, animal)).toBe(0);
    expect(peckInPlace(water, { species: 'chirurgien', hunger: 0 })).toBe(0);
  });

  it('la dernière bouchée retire le champ des algues', () => {
    const water: { algae?: number[] } = { algae: [PECK_COVER / 2] };
    peckInPlace(water, { species: 'chirurgien', hunger: 0.5 });
    expect(water.algae).toBeUndefined();
  });
});

describe('le chirurgien broute au récif, au pas du monde (#1394)', () => {
  it.each(SEEDS)('graine %i : arrêté, penché d’au moins 20°, museau vers la roche', (seed) => {
    const world = reef(seed, 0.5);
    const { fish, spot } = untilContact(world);
    const from = { x: fish.x, y: fish.y, z: fish.z };
    advanceInPlace(world, 30);
    expect(-fish.pitch).toBeGreaterThanOrEqual(TWENTY_DEGREES);
    expect(Math.hypot(fish.x - from.x, fish.y - from.y, fish.z - from.z)).toBeLessThan(0.012);
    expect(rockSpotOf(fish)).toBe(spot);
  });

  it('les algues baissent à chaque coup de bec, et seulement alors', () => {
    const world = reef(42, 0.5);
    untilContact(world);
    let drops = 0;
    for (let i = 0; i < 3 / SIM_DT; i++) {
      const before = totalCover(world);
      advanceInPlace(world, 1);
      const due = surgeons(world).filter((f) => {
        const spot = rockSpotOf(f);
        return spot !== null && touchesRock(f, spot) && pecksDuring(world.time, SIM_DT, f.id);
      }).length;
      expect(before - totalCover(world)).toBeCloseTo(due * PECK_COVER, 9);
      drops += due;
    }
    expect(drops).toBeGreaterThanOrEqual(3);
  });

  it('sans algues, la nage est celle d’un récif d’avant : aucun arrêt', () => {
    const world = reef(42, 0);
    for (let s = 0; s < 80; s++) {
      advanceInPlace(world, 60);
      expect(surgeons(world).every((f) => rockSpotOf(f) === null)).toBe(true);
    }
  });

  it('un repas l’arrache à la roche dès le pas suivant', () => {
    const world = reef(42, 0.5);
    const { fish } = untilContact(world);
    feedInPlace(world, 0, 0);
    advanceInPlace(world, 1);
    expect(rockSpotOf(fish)).toBeNull();
  });

  it('déterministe, copié avec le monde, et sauvegarde valide pendant le geste', () => {
    const world = reef(42, 0.5);
    const { fish, spot } = untilContact(world);
    const copy = cloneWorld(world);
    expect(rockSpotOf(copy.entities[world.entities.indexOf(fish)])).toBe(spot);
    expect(parseWorld(serializeWorld(world)).ok).toBe(true);
    advanceInPlace(world, 600);
    advanceInPlace(copy, 600);
    expect(JSON.stringify(copy)).toBe(JSON.stringify(world));
  });

  it('à gros pas aussi, les algues reculent, sauf sans roche', () => {
    const world = reef(42, 0.5);
    const bare = { ...reef(42, 0.5), decor: [] };
    advanceEcosystemInPlace(world, 120);
    advanceEcosystemInPlace(bare, 120);
    expect(totalCover(world)).toBeLessThan(3.9);
    expect(totalCover(bare)).toBe(4);
  });
});
