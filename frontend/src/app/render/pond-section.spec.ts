import {
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  Vector3,
} from 'three';

import { POND, POND_DIMENSIONS } from '../sim/environment';
import { SAND_THICKNESS } from '../sim/tank';
import { createAquariumScene } from './aquarium-scene';
import { PALETTE, PALETTE_COLORS } from './palette';
import { hexToRgb, linearToSrgb, nearestPaletteColor } from './pixel-art';
import { POND_SIDES, type PondSide } from './pond-cutaway';
import { pondCutPlanes, pondGroundEdge, pondGroundTop, POND_GROUND_SINK } from './pond-ground';
import {
  createPondSection,
  pondSectionPlates,
  SECTION_THICKNESS,
  type SectionPlate,
} from './pond-section';
import { stoneBorderBlocks } from './stone-border';

const dims = POND_DIMENSIONS;
const plates = pondSectionPlates(dims, SAND_THICKNESS);

/** Étendue d'une plaque le long de la tranche (`u`), en hauteur et vers l'extérieur. */
function extent(plate: SectionPlate) {
  const alongZ = plate.cut.endsWith('x');
  const sign = plate.cut.startsWith('+') ? 1 : -1;
  const [u, length] = alongZ ? [plate.z, plate.depth] : [plate.x, plate.width];
  const [out, thickness] = alongZ ? [plate.x, plate.width] : [plate.z, plate.depth];
  return {
    u: [u - length / 2, u + length / 2],
    y: [plate.y - plate.height / 2, plate.y + plate.height / 2],
    face: sign * out + thickness / 2,
  };
}

describe('pondSectionPlates', () => {
  it.each(POND_SIDES)('tranche %s plane, au ras du plan de coupe', (cut) => {
    const plane = pondCutPlanes(dims)[cut.endsWith('x') ? 'x' : 'z'];
    for (const plate of plates.filter((p) => p.cut === cut)) {
      expect(extent(plate).face).toBeCloseTo(plane + SECTION_THICKNESS);
      expect(Math.min(plate.width, plate.height, plate.depth)).toBeGreaterThan(0);
    }
  });

  it.each(POND_SIDES)('tranche %s sans trou : berge, pierres, terre sous l’eau (#1476)', (cut) => {
    const side = plates.filter((p) => p.cut === cut).map(extent);
    const alongZ = cut.endsWith('x');
    const edge = pondGroundEdge(dims)[alongZ ? 'z' : 'x'];
    const water = (alongZ ? dims.depth : dims.width) / 2;
    const top = pondGroundTop(dims);
    for (let i = 0; i <= 200; i++) {
      for (let j = 0; j <= 50; j++) {
        const u = -edge + (2 * edge * i) / 200;
        const y = -POND_GROUND_SINK + ((top + POND_GROUND_SINK) * j) / 50;
        const open = Math.abs(u) < water - SECTION_THICKNESS && y > SAND_THICKNESS;
        const covered = side.some(
          (e) =>
            u >= e.u[0] - 1e-9 && u <= e.u[1] + 1e-9 && y >= e.y[0] - 1e-9 && y <= e.y[1] + 1e-9,
        );
        expect(covered).toBe(!open);
      }
    }
  });

  it('coupe chaque pierre à la hauteur du bloc du coin', () => {
    const blocks = stoneBorderBlocks(dims);
    const stone = plates.find(
      (p) => p.layer === 'pierre' && p.cut === '+x' && p.neighbor === '-z',
    ) as SectionPlate;
    const row = blocks.filter((b) => b.side === '-z');
    expect(extent(stone).y[1]).toBeCloseTo(row[row.length - 1].height);
  });

  it('garde des plaques d’épaisseur positive pour un bassin très peu profond', () => {
    for (const p of pondSectionPlates({ width: 0.3, height: 0.012, depth: 0.2 }, SAND_THICKNESS)) {
      expect(Math.min(p.width, p.height, p.depth)).toBeGreaterThan(0);
    }
  });

  it('refuse des dimensions non valides', () => {
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => pondSectionPlates({ ...dims, width: bad }, SAND_THICKNESS)).toThrow(RangeError);
    }
  });
});

describe('createPondSection', () => {
  const visible = (hidden: readonly PondSide[]) => {
    const section = createPondSection(dims, SAND_THICKNESS);
    section.setHiddenSides(new Set(hidden));
    return section.object.children.filter((c) => c.visible) as Mesh[];
  };

  it('reste masquée hors de la vue en coupe', () => {
    const section = createPondSection(dims, SAND_THICKNESS);
    expect(section.object.children.some((c) => c.visible)).toBe(false);
    expect(visible([])).toEqual([]);
  });

  it('montre la tranche du côté retiré, sans dépasser celle d’un voisin retiré aussi', () => {
    expect(visible(['+x'])).toHaveLength(9);
    const corner = visible(['+x', '+z']);
    expect(corner).toHaveLength(10);
    const planes = pondCutPlanes(dims);
    for (const mesh of corner) {
      const box = new Box3().setFromObject(mesh);
      expect(box.max.x).toBeLessThanOrEqual(planes.x + SECTION_THICKNESS + 1e-6);
      expect(box.max.z).toBeLessThanOrEqual(planes.z + SECTION_THICKNESS + 1e-6);
    }
  });

  it('ne luit pas à midi, luit la nuit, et traite une intensité non finie comme midi', () => {
    const section = createPondSection(dims, SAND_THICKNESS);
    const emissive = () =>
      section.object.children.map((c) =>
        ((c as Mesh).material as MeshLambertMaterial).emissive.getHex(),
      );
    section.setDaylight(0);
    expect(emissive()).not.toContain(0);
    for (const day of [1, Number.NaN]) {
      section.setDaylight(day);
      expect(new Set(emissive())).toEqual(new Set([0]));
    }
  });

  it('affiche les mêmes couleurs lisibles des quatre côtés (Lambert puis palette, #1476)', () => {
    const { scene } = createAquariumScene(POND);
    const sky = scene.getObjectByName('lumiere-ambiante') as HemisphereLight;
    const sun = scene.getObjectByName('soleil') as DirectionalLight;
    const toSun = sun.position.clone().normalize();
    const shown = (mesh: Mesh, face: number) => {
      const normal = new Vector3().fromBufferAttribute(
        mesh.geometry.getAttribute('normal'),
        face * 4,
      );
      const light = sky.groundColor
        .clone()
        .lerp(sky.color, 0.5 + 0.5 * normal.y)
        .multiplyScalar(sky.intensity)
        .add(sun.color.clone().multiplyScalar(sun.intensity * Math.max(0, normal.dot(toSun))));
      const lit = new Color().copy((mesh.material as MeshLambertMaterial).color).multiply(light);
      lit.multiplyScalar(1 / Math.PI);
      return nearestPaletteColor(
        [linearToSrgb(lit.r), linearToSrgb(lit.g), linearToSrgb(lit.b)],
        PALETTE_COLORS.map(hexToRgb),
      );
    };
    const expected = {
      terre: PALETTE.sableOmbre,
      pierre: PALETTE.rocheSombre,
      herbe: PALETTE.vegetationOmbre,
    };
    const section = scene.getObjectByName('tranche-bassin');
    expect(section?.children).toHaveLength(plates.length);
    for (const [index, child] of (section?.children ?? []).entries()) {
      // Ordre des faces d'une BoxGeometry : +X, -X, +Y, -Y, +Z, -Z.
      for (const face of [0, 1, 3, 4, 5]) {
        expect(shown(child as Mesh, face)).toEqual(hexToRgb(expected[plates[index].layer]));
      }
    }
  });
});
