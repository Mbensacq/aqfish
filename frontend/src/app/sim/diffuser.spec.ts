import { bubbleSourceFor, DIFFUSER_HEIGHT, DIFFUSER_SIZE } from './bubbles';
import { DIFFUSER_APRON, DIFFUSER_RAMP, diffuserOf, diffuserRelief } from './diffuser';
import { ENVIRONMENT_IDS, environmentById, type TankPlace } from './environment';
import { parseWorld, serializeWorld } from './save';
import { SPECIES, type SpeciesId } from './species';
import type { Fish } from './swimmer';
import { DEFAULT_TANK, MAX_TANK, SAND_THICKNESS, TANK_LIMITS, type TankDimensions } from './tank';
import { setTankDimensionsInPlace } from './tank-resize';
import { advanceInPlace, cloneWorld, createDefaultWorld, createWorld } from './world';
import type { MutableWorld } from './world-types';

const HALF = DIFFUSER_SIZE / 2;
const DECOR = environmentById('tropical').decor;
/** Points relevés le long du corps, du bout de la queue au museau (parts de la longueur). */
const BODY = [-0.5, -0.375, -0.25, -0.125, 0, 0.125, 0.25, 0.375, 0.5];
const MIN_TANK: TankDimensions = {
  width: TANK_LIMITS.width.min,
  depth: TANK_LIMITS.depth.min,
  height: TANK_LIMITS.height.min,
};
const TIMEOUT_MS = 60_000;

/** Bac tropical de `count` animaux d'une espèce, dans le décor de départ. */
function tank(seed: number, species: SpeciesId, count = 8): MutableWorld {
  return cloneWorld(createWorld(seed, [{ species, count }], [], DECOR));
}

/** Distance du dessous du corps à l'axe : pattes d'un marcheur, demi-hauteur d'un nageur. */
function underside(species: SpeciesId): number {
  return SPECIES[species].walker?.clearance ?? SPECIES[species].bodyLength / 4;
}

/** Vrai si un point du dessous du corps est dans le volume du diffuseur de `place`. */
function isInsideDiffuser(fish: Fish, place: TankPlace | 'tropical' = 'tropical'): boolean {
  const source = diffuserOf(place)!;
  const top = SAND_THICKNESS + DIFFUSER_HEIGHT - 1e-9;
  return BODY.some((part) => {
    const along = part * SPECIES[fish.species].bodyLength;
    const flat = along * Math.cos(fish.pitch);
    return (
      Math.abs(fish.x + Math.cos(fish.yaw) * flat - source.x) < HALF &&
      Math.abs(fish.z + Math.sin(fish.yaw) * flat - source.z) < HALF &&
      fish.y - underside(fish.species) + Math.sin(fish.pitch) * along < top
    );
  });
}

/** Relevés d'un animal dans le diffuseur pendant `minutes` simulées, dix par seconde. */
function crossings(world: MutableWorld, minutes: number): number {
  let count = 0;
  for (let i = 0; i < minutes * 600; i++) {
    advanceInPlace(world, 6);
    count += world.entities.filter((fish) => isInsideDiffuser(fish)).length;
  }
  return count;
}

describe('relief du diffuseur (#62, ADR 0231)', () => {
  const source = { x: -0.24, z: -0.2 };

  it('pleine hauteur sur le diffuseur et son palier, puis rampe jusqu’au sable', () => {
    const edge = HALF + DIFFUSER_APRON;
    expect(diffuserRelief(source.x, source.z, source)).toBe(DIFFUSER_HEIGHT);
    expect(diffuserRelief(source.x + edge, source.z, source)).toBeCloseTo(DIFFUSER_HEIGHT, 12);
    expect(diffuserRelief(source.x, source.z - edge - DIFFUSER_RAMP / 2, source)).toBeCloseTo(
      DIFFUSER_HEIGHT / 2,
      12,
    );
    expect(diffuserRelief(source.x + edge + DIFFUSER_RAMP, source.z, source)).toBeCloseTo(0, 12);
    expect(diffuserRelief(1, 1, source)).toBe(0);
  });

  it('seul le bac tropical a un diffuseur', () => {
    expect(ENVIRONMENT_IDS.filter((id) => diffuserOf(id) !== null)).toEqual(['tropical']);
  });

  it('suit la source des bulles aux dimensions réglées, bornes comprises', () => {
    for (const dimensions of [MIN_TANK, DEFAULT_TANK, MAX_TANK]) {
      expect(diffuserOf({ environment: 'tropical', dimensions })).toEqual(
        bubbleSourceFor(dimensions),
      );
    }
  });
});

describe('animaux et diffuseur', () => {
  it.each(['cerise', 'neritine', 'corydora'] as const)(
    'bac tropical : aucun animal (%s) ne traverse le diffuseur, sur plusieurs graines',
    (species) => {
      for (const seed of [1, 3, 4, 42]) {
        expect(crossings(tank(seed, species), 12), `graine ${seed}`).toBe(0);
      }
    },
    TIMEOUT_MS,
  );

  it(
    'une crevette passe sur le diffuseur : il ne lui barre pas le chemin',
    () => {
      const source = diffuserOf('tropical')!;
      const world = tank(3, 'cerise');
      let above = 0;
      for (let i = 0; i < 7200; i++) {
        advanceInPlace(world, 6);
        above += world.entities.filter(
          (f) => Math.abs(f.x - source.x) < HALF && Math.abs(f.z - source.z) < HALF,
        ).length;
      }
      expect(above).toBeGreaterThan(0);
    },
    TIMEOUT_MS,
  );

  it.each(['cerise', 'corydora'] as const)(
    'aucun animal (%s) lâché entre le diffuseur et les rochers ne reste coincé',
    (species) => {
      const source = diffuserOf('tropical')!;
      const world = tank(7, species, 1);
      Object.assign(world.entities[0], { x: source.x + 0.014, z: source.z + 0.062 });
      const start = { x: world.entities[0].x, z: world.entities[0].z };
      let farthest = 0;
      for (let i = 0; i < 300; i++) {
        advanceInPlace(world, 60);
        const { x, z } = world.entities[0];
        farthest = Math.max(farthest, Math.hypot(x - start.x, z - start.z));
      }
      expect(farthest).toBeGreaterThan(0.15);
    },
    TIMEOUT_MS,
  );

  it('sauvegarde d’avant : une crevette prise dans le diffuseur en sort sans saut', () => {
    const source = diffuserOf('tropical')!;
    const old = tank(42, 'cerise', 1);
    const y = SAND_THICKNESS + SPECIES.cerise.walker!.clearance;
    Object.assign(old.entities[0], { x: source.x, z: source.z, y, px: source.x, pz: source.z });
    Object.assign(old.entities[0], { py: y });
    const back = parseWorld(serializeWorld(old));
    expect(back.ok).toBe(true);
    const world = cloneWorld((back as Extract<typeof back, { ok: true }>).world);
    expect(isInsideDiffuser(world.entities[0])).toBe(true);
    for (let i = 0; i < 30; i++) {
      const before = world.entities[0].y;
      advanceInPlace(world, 1);
      expect(Math.abs(world.entities[0].y - before)).toBeLessThanOrEqual(0.0021);
    }
    expect(isInsideDiffuser(world.entities[0])).toBe(false);
  });

  it('bac redimensionné en cours de partie : les crevettes enjambent le diffuseur déplacé', () => {
    for (const dimensions of [MIN_TANK, MAX_TANK]) {
      const world = tank(5, 'cerise');
      setTankDimensionsInPlace(world, dimensions);
      const { x, z } = bubbleSourceFor(dimensions);
      Object.assign(world.entities[0], { x, z });
      advanceInPlace(world, 30);
      expect(isInsideDiffuser(world.entities[0], world)).toBe(false);
    }
  });

  it('le diffuseur n’entre pas dans les obstacles du monde, que la sauvegarde compte', () => {
    const world = createDefaultWorld(42);
    expect(world.obstacles).toHaveLength(world.decor.length);
  });
});
