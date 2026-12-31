import { bubbleSourceFor, DIFFUSER_HEIGHT, DIFFUSER_SIZE } from './bubbles';
import { DIFFUSER_APRON, DIFFUSER_RAMP, diffuserOf, diffuserRelief } from './diffuser';
import { ENVIRONMENT_IDS } from './environment';
import { parseWorld, serializeWorld } from './save';
import { SPECIES } from './species';
import { DEFAULT_TANK, MAX_TANK, SAND_THICKNESS, TANK_LIMITS, type TankDimensions } from './tank';
import { setTankDimensionsInPlace } from './tank-resize';
import { diffuserTank, isInsideDiffuser } from './testing/diffuser';
import { advanceInPlace, cloneWorld, createDefaultWorld } from './world';

const HALF = DIFFUSER_SIZE / 2;
const MIN_TANK: TankDimensions = {
  width: TANK_LIMITS.width.min,
  depth: TANK_LIMITS.depth.min,
  height: TANK_LIMITS.height.min,
};
const TIMEOUT_MS = 60_000;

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
  it.each(['cerise', 'corydora'] as const)(
    'aucun animal (%s) lâché entre le diffuseur et les rochers ne reste coincé',
    (species) => {
      const source = diffuserOf('tropical')!;
      const world = diffuserTank(7, species, 1);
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
    const old = diffuserTank(42, 'cerise', 1);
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
      const world = diffuserTank(5, 'cerise');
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
