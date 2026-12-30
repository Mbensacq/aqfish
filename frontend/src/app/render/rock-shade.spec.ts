import type { DecorItem } from '../sim/decor';
import { rockSpheres } from '../sim/decor';
import { DEFAULT_TANK } from '../sim/tank';
import { RockShade, SHADE_MARGIN_CELLS } from './rock-shade';
import { CAUSTIC_CELL, causticLit, causticShown } from './water-light';

const ROCK: DecorItem = { kind: 'rock', x: 0.1, z: 0.02, rotation: 0.7, scale: 1, seed: 11 };
const PLANT: DecorItem = { ...ROCK, kind: 'plant', form: 'tuft', x: -0.3 };

/** Centres des cases du bac par défaut. */
function cellCenters(): { x: number; z: number }[] {
  const centers: { x: number; z: number }[] = [];
  const { width, depth } = DEFAULT_TANK;
  for (let i = Math.ceil(-width / 2 / CAUSTIC_CELL); (i + 1) * CAUSTIC_CELL <= width / 2; i++) {
    for (let k = Math.ceil(-depth / 2 / CAUSTIC_CELL); (k + 1) * CAUSTIC_CELL <= depth / 2; k++) {
      centers.push({ x: (i + 0.5) * CAUSTIC_CELL, z: (k + 0.5) * CAUSTIC_CELL });
    }
  }
  return centers;
}

/** Distance signée au bord de l'emprise du rocher, vue de dessus (négative à l'intérieur). */
function distanceToRock(rock: DecorItem, x: number, z: number): number {
  return Math.min(...rockSpheres(rock).map((s) => Math.hypot(x - s.x, z - s.z) - s.radius));
}

function shadedCells(shade: RockShade): string {
  return cellCenters()
    .filter(({ x, z }) => shade.covers(x, z))
    .map(({ x, z }) => `${x.toFixed(3)},${z.toFixed(3)}`)
    .join(' ');
}

function shadeOf(...items: DecorItem[]): RockShade {
  const shade = new RockShade(CAUSTIC_CELL);
  shade.setDecor(items);
  return shade;
}

describe('RockShade : ombre au pied des rochers (#1455)', () => {
  it('couvre l’emprise du rocher et deux cases autour, rien au-delà', () => {
    const shade = shadeOf(ROCK);
    const margin = SHADE_MARGIN_CELLS * CAUSTIC_CELL;
    for (const { x, z } of cellCenters()) {
      expect(shade.covers(x, z)).toBe(distanceToRock(ROCK, x, z) <= margin);
    }
    expect(SHADE_MARGIN_CELLS).toBeGreaterThanOrEqual(2);
  });

  it('caustiques : aucune dans l’ombre, motif inchangé hors de l’ombre', () => {
    const shade = shadeOf(ROCK);
    let extinguished = 0;
    for (const { x, z } of cellCenters()) {
      const shaded = shade.covers(x, z);
      expect(causticShown(x, z, 7, shade)).toBe(shaded ? false : causticLit(x, z, 7));
      extinguished += shaded && causticLit(x, z, 7) ? 1 : 0;
    }
    expect(extinguished).toBeGreaterThan(0);
  });

  it('bord de zone : toute la case a le même état', () => {
    const shade = shadeOf(ROCK);
    const inset = CAUSTIC_CELL * 0.49;
    for (const { x, z } of cellCenters()) {
      const center = shade.covers(x, z);
      expect(shade.covers(x - inset, z - inset)).toBe(center);
      expect(shade.covers(x + inset, z + inset)).toBe(center);
    }
  });

  it('aucun rocher : aucune ombre, même avec une plante', () => {
    expect(shadedCells(new RockShade(CAUSTIC_CELL))).toBe('');
    expect(shadedCells(shadeOf())).toBe('');
    expect(shadedCells(shadeOf(PLANT))).toBe('');
  });

  it('rocher contre une vitre : ombre coupée au bord, sans déborder du côté opposé', () => {
    const { width, depth } = DEFAULT_TANK;
    const shade = shadeOf({ ...ROCK, x: width / 2, z: -depth / 2 });
    expect(shade.covers(width / 2, -depth / 2)).toBe(true);
    expect(shade.covers(width / 2 + 2 * CAUSTIC_CELL, -depth / 2)).toBe(false);
    for (let z = -depth / 2; z <= depth / 2; z += CAUSTIC_CELL) {
      expect(shade.covers(-width / 2, z)).toBe(false);
    }
    for (let x = -width / 2; x <= width / 2; x += CAUSTIC_CELL) {
      expect(shade.covers(x, depth / 2)).toBe(false);
    }
  });

  it('suit le décor : rocher ajouté, déplacé, retiré', () => {
    const other: DecorItem = { ...ROCK, x: -0.4, seed: 3 };
    const shade = shadeOf(PLANT, ROCK);
    const before = shadedCells(shade);
    shade.setDecor([PLANT, ROCK, other]);
    expect(shadedCells(shade)).toBe(shadedCells(shadeOf(ROCK, other)));
    shade.setDecor([PLANT, ROCK]);
    expect(shadedCells(shade)).toBe(before);
    shade.moveItem(1, -0.2, -0.05);
    expect(shadedCells(shade)).toBe(shadedCells(shadeOf({ ...ROCK, x: -0.2, z: -0.05 })));
    // Une plante ou un indice inexistant ne déplacent aucune ombre.
    const moved = shadedCells(shade);
    shade.moveItem(0, 0.4, 0);
    shade.moveItem(9, 0.4, 0);
    expect(shadedCells(shade)).toBe(moved);
  });

  it('suit les dimensions du bac', () => {
    const dims = { width: 2, height: 0.9, depth: 0.9 };
    const far: DecorItem = { ...ROCK, x: 0.9, z: 0.35 };
    const large = new RockShade(CAUSTIC_CELL, dims);
    large.setDecor([far]);
    expect(large.covers(0.9, 0.35)).toBe(true);
    expect(large.covers(-0.9, 0.35)).toBe(false);
    // Hors du bac par défaut : aucune case.
    expect(shadeOf(far).covers(0.9, 0.35)).toBe(false);
  });

  it('décor masqué : ombre retirée, puis rétablie', () => {
    const shade = shadeOf(ROCK);
    const before = shadedCells(shade);
    shade.setVisible(false);
    expect(shadedCells(shade)).toBe('');
    shade.setVisible(true);
    expect(shadedCells(shade)).toBe(before);
  });

  it('masque réécrit sur place, renvoyé au GPU seulement quand il change', () => {
    const shade = shadeOf(ROCK);
    const { data } = shade.texture.image;
    const version = shade.texture.version;
    shade.setVisible(true);
    shade.moveItem(5, 0, 0);
    expect(shade.texture.version).toBe(version);
    shade.moveItem(0, 0, 0);
    expect(shade.texture.version).toBe(version + 1);
    expect(shade.texture.image.data).toBe(data);
  });

  it('dispose libère la texture', () => {
    const shade = new RockShade(CAUSTIC_CELL);
    const disposed = vi.fn();
    shade.texture.addEventListener('dispose', disposed);
    shade.dispose();
    expect(disposed).toHaveBeenCalledOnce();
  });
});
