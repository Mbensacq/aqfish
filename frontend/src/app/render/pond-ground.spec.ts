import {
  Box3,
  BoxGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  Vector3,
  type BufferAttribute,
  type InterleavedBufferAttribute,
} from 'three';

import { POND, POND_DIMENSIONS } from '../sim/environment';
import { createAquariumScene } from './aquarium-scene';
import { CAMERA_FOV_DEG, cameraPresetPose } from './camera-presets';
import { RAIN_OVERCAST_BRIGHTNESS } from './overcast';
import { PALETTE, PALETTE_COLORS } from './palette';
import { hexToRgb, linearToSrgb, lowResolutionSize, nearestPaletteColor } from './pixel-art';
import type { PondSide } from './pond-cutaway';
import {
  createPondGround,
  pondCutPlanes,
  pondGrassTufts,
  pondGroundSlabs,
  pondGroundTop,
  POND_GROUND_BELOW_RIM,
  POND_GROUND_MARGIN,
  POND_GROUND_OVERLAP,
  POND_GROUND_SINK,
  POND_TUFT_COUNT,
  POND_TUFT_SIZE,
  type GroundSlab,
} from './pond-ground';
import { STONE_BORDER_THICKNESS, STONE_RISE, stoneBorderBlocks } from './stone-border';

function extent(s: { x: number; z: number; width: number; depth: number }) {
  return {
    minX: s.x - s.width / 2,
    maxX: s.x + s.width / 2,
    minZ: s.z - s.depth / 2,
    maxZ: s.z + s.depth / 2,
  };
}

describe('pondGroundSlabs', () => {
  const dims = POND_DIMENSIONS;
  const slabs = pondGroundSlabs(dims);
  const outerX = dims.width / 2 + STONE_BORDER_THICKNESS + POND_GROUND_MARGIN;
  const outerZ = dims.depth / 2 + STONE_BORDER_THICKNESS + POND_GROUND_MARGIN;

  it('pose deux couches de huit dalles (quatre côtés, quatre coins), herbe sur terre, sous le bord du bassin', () => {
    expect(slabs).toHaveLength(16);
    const top = (s: GroundSlab) => s.y + s.height / 2;
    const bottom = (s: GroundSlab) => s.y - s.height / 2;
    const grass = slabs.filter((s) => s.layer === 'herbe');
    const earth = slabs.filter((s) => s.layer === 'terre');
    expect(grass).toHaveLength(8);
    expect(earth).toHaveLength(8);
    for (const s of grass) {
      expect(top(s)).toBeCloseTo(dims.height - POND_GROUND_BELOW_RIM);
      expect(top(s)).toBeCloseTo(pondGroundTop(dims));
    }
    for (const s of earth) {
      expect(bottom(s)).toBeCloseTo(-POND_GROUND_SINK);
      expect(top(s)).toBeCloseTo(bottom(grass[0]));
    }
    for (const s of slabs) {
      expect(s.height).toBeGreaterThan(0);
    }
  });

  it('laisse dépasser une margelle basse : chaque pierre dépasse du sol, de peu', () => {
    for (const block of stoneBorderBlocks(dims)) {
      const above = block.y + block.height / 2 - pondGroundTop(dims);
      expect(above).toBeGreaterThan(0.01);
      expect(above).toBeLessThan(POND_GROUND_BELOW_RIM + 2 * STONE_RISE);
    }
  });

  it('entoure la margelle sans entrer dans l’eau ni laisser de trou', () => {
    for (const s of slabs) {
      const e = extent(s);
      const outsideX = e.maxX <= -dims.width / 2 || e.minX >= dims.width / 2;
      const outsideZ = e.maxZ <= -dims.depth / 2 || e.minZ >= dims.depth / 2;
      expect(outsideX || outsideZ).toBe(true);
      expect(e.minX).toBeGreaterThanOrEqual(-outerX - 1e-9);
      expect(e.maxX).toBeLessThanOrEqual(outerX + 1e-9);
      expect(e.minZ).toBeGreaterThanOrEqual(-outerZ - 1e-9);
      expect(e.maxZ).toBeLessThanOrEqual(outerZ + 1e-9);
    }
    // Le bord intérieur entre dans les pierres (recouvrement), sans atteindre l'eau.
    const innerX = dims.width / 2 + STONE_BORDER_THICKNESS - POND_GROUND_OVERLAP;
    const innerZ = dims.depth / 2 + STONE_BORDER_THICKNESS - POND_GROUND_OVERLAP;
    const plusX = slabs.find((s) => s.layer === 'herbe' && s.sides.join() === '+x');
    expect(plusX && extent(plusX).minX).toBeCloseTo(innerX);
    // Échantillonnage de l'anneau : tout point du sol est couvert par une dalle de chaque couche.
    for (let i = 0; i <= 40; i++) {
      for (let j = 0; j <= 40; j++) {
        const x = -outerX + (2 * outerX * i) / 40;
        const z = -outerZ + (2 * outerZ * j) / 40;
        if (Math.abs(x) < innerX && Math.abs(z) < innerZ) {
          continue;
        }
        for (const layer of ['herbe', 'terre'] as const) {
          const covered = slabs.some((s) => {
            const e = extent(s);
            return (
              s.layer === layer &&
              x >= e.minX - 1e-9 &&
              x <= e.maxX + 1e-9 &&
              z >= e.minZ - 1e-9 &&
              z <= e.maxZ + 1e-9
            );
          });
          expect(covered).toBe(true);
        }
      }
    }
  });

  it('attribue une dalle de chaque couche à chaque côté et à chaque coin', () => {
    for (const layer of ['herbe', 'terre'] as const) {
      const sides = slabs.filter((s) => s.layer === layer).map((s) => s.sides.join());
      expect([...sides].sort()).toEqual(
        ['+x', '+z', '-x', '-z', '+x,+z', '+x,-z', '-x,+z', '-x,-z'].sort(),
      );
    }
    const side = (name: PondSide) =>
      slabs.find((s) => s.layer === 'herbe' && s.sides.join() === name);
    expect(side('+x')?.x).toBeGreaterThan(0);
    expect(side('-x')?.x).toBeLessThan(0);
    expect(side('+z')?.z).toBeGreaterThan(0);
    expect(side('-z')?.z).toBeLessThan(0);
  });

  it('garde une herbe d’épaisseur positive pour un bassin très peu profond', () => {
    const shallow = pondGroundSlabs({ width: 0.3, height: 0.012, depth: 0.2 });
    for (const s of shallow) {
      expect(s.height).toBeGreaterThan(0);
    }
  });

  it('refuse des dimensions nulles, négatives ou non finies', () => {
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => pondGroundSlabs({ ...dims, width: bad })).toThrow(RangeError);
      expect(() => pondGroundSlabs({ ...dims, depth: bad })).toThrow(RangeError);
      expect(() => pondGrassTufts({ ...dims, height: bad })).toThrow(RangeError);
    }
  });
});

describe('pondGrassTufts', () => {
  const dims = POND_DIMENSIONS;
  const tufts = pondGrassTufts(dims);

  it('sème toutes les touffes sur le sol, hors de la margelle, de façon déterministe', () => {
    expect(tufts).toHaveLength(POND_TUFT_COUNT);
    expect(pondGrassTufts(dims)).toEqual(tufts);
    const half = POND_TUFT_SIZE / 2;
    const stoneX = dims.width / 2 + STONE_BORDER_THICKNESS;
    const stoneZ = dims.depth / 2 + STONE_BORDER_THICKNESS;
    for (const t of tufts) {
      expect(Math.abs(t.x) >= stoneX + half - 1e-9 || Math.abs(t.z) >= stoneZ + half - 1e-9).toBe(
        true,
      );
      expect(Math.abs(t.x)).toBeLessThanOrEqual(stoneX + POND_GROUND_MARGIN - half + 1e-9);
      expect(Math.abs(t.z)).toBeLessThanOrEqual(stoneZ + POND_GROUND_MARGIN - half + 1e-9);
    }
  });

  it('range chaque touffe des côtés dont elle dépasse le plan de coupe et mêle les deux tons', () => {
    const cut = pondCutPlanes(dims);
    const half = POND_TUFT_SIZE / 2;
    for (const t of tufts) {
      expect(t.sides.includes('+x')).toBe(t.x + half > cut.x);
      expect(t.sides.includes('-x')).toBe(t.x - half < -cut.x);
      expect(t.sides.includes('+z')).toBe(t.z + half > cut.z);
      expect(t.sides.includes('-z')).toBe(t.z - half < -cut.z);
      expect(t.sides.length).toBeGreaterThan(0);
    }
    expect(new Set(tufts.flatMap((t) => t.sides)).size).toBe(4);
    expect(new Set(tufts.map((t) => t.tone))).toEqual(new Set([0, 1]));
  });
});

describe('createPondGround', () => {
  it('crée un maillage par dalle et par touffe, au nom du sol du bassin', () => {
    const ground = createPondGround(POND_DIMENSIONS);
    expect(ground.object.name).toBe('sol-bassin');
    expect(ground.object.children).toHaveLength(16 + POND_TUFT_COUNT);
    expect(ground.object.children.every((c) => c instanceof Mesh)).toBe(true);
  });

  it('ne luit pas à midi, luit la nuit, et traite une intensité non finie comme midi', () => {
    const ground = createPondGround(POND_DIMENSIONS);
    const slab = ground.object.children[0] as Mesh;
    const emissive = () => (slab.material as MeshLambertMaterial[])[0].emissive.getHex();
    ground.setDaylight(1);
    expect(emissive()).toBe(0);
    ground.setDaylight(0);
    expect(emissive()).not.toBe(0);
    ground.setDaylight(Number.NaN);
    expect(emissive()).toBe(0);
  });

  it('masque les dalles et les touffes des côtés retirés, et les rend ensuite', () => {
    const ground = createPondGround(POND_DIMENSIONS);
    const visible = () => ground.object.children.filter((c) => c.visible).length;
    const total = ground.object.children.length;
    ground.setHiddenSides(new Set(['+x']));
    const hidden = total - visible();
    // Herbe et terre du côté +x et de ses deux coins, et les touffes qu'elles portent.
    const plusXTufts = pondGrassTufts(POND_DIMENSIONS).filter((t) => t.sides.includes('+x'));
    expect(hidden).toBe(2 * 3 + plusXTufts.length);
    ground.setHiddenSides(new Set());
    expect(visible()).toBe(total);
  });

  it.each(['+x', '-x', '+z', '-z'] as const)(
    'côté %s retiré : aucune dalle ni touffe ne dépasse le plan de coupe (#1476)',
    (cut) => {
      const ground = createPondGround(POND_DIMENSIONS);
      ground.setHiddenSides(new Set([cut]));
      const axis = cut.endsWith('x') ? 'x' : 'z';
      const sign = cut.startsWith('+') ? 1 : -1;
      const reach = ground.object.children
        .filter((c) => c.visible)
        .map((c) => {
          const box = new Box3().setFromObject(c);
          return sign * (sign > 0 ? box.max : box.min)[axis];
        });
      expect(Math.max(...reach)).toBeCloseTo(pondCutPlanes(POND_DIMENSIONS)[axis], 6);
    },
  );

  /** Couleur affichée d'une face de normale `normal` : Lambert de three.js, puis passe palette. */
  function shownColor(material: MeshLambertMaterial, normal: Vector3, brightness: number) {
    const { scene } = createAquariumScene(POND);
    const sky = scene.getObjectByName('lumiere-ambiante') as HemisphereLight;
    const sun = scene.getObjectByName('soleil') as DirectionalLight;
    const light = sky.groundColor
      .clone()
      .lerp(sky.color, 0.5 + 0.5 * normal.y)
      .multiplyScalar(sky.intensity);
    const facing = Math.max(0, normal.dot(sun.position.clone().normalize()));
    light.add(sun.color.clone().multiplyScalar(sun.intensity * facing));
    const lit = new Color().copy(material.color).multiply(light);
    lit.multiplyScalar(brightness / Math.PI);
    return nearestPaletteColor(
      [linearToSrgb(lit.r), linearToSrgb(lit.g), linearToSrgb(lit.b)],
      PALETTE_COLORS.map(hexToRgb),
    );
  }

  it('tranche extérieure de l’herbe visible des quatre côtés, jamais fondue dans le fond de la scène (#1464)', () => {
    const ground = createPondGround(POND_DIMENSIONS);
    const slabs = ground.object.children.filter((c) => c.name.startsWith('sol-herbe')) as Mesh[];
    expect(slabs).toHaveLength(8);
    const edge = hexToRgb(PALETTE.vegetationOmbre);
    const outerX = POND_DIMENSIONS.width / 2 + STONE_BORDER_THICKNESS + POND_GROUND_MARGIN;
    const outerZ = POND_DIMENSIONS.depth / 2 + STONE_BORDER_THICKNESS + POND_GROUND_MARGIN;
    const trueNormals = new BoxGeometry().getAttribute('normal');
    // Faces d'une BoxGeometry : +X, -X, +Y, -Y, +Z, -Z, quatre sommets chacune.
    const faces = slabs.flatMap((slab) =>
      [0, 1, 2, 3, 4, 5].map((face) => {
        const at = (attribute: BufferAttribute | InterleavedBufferAttribute) =>
          new Vector3().fromBufferAttribute(attribute, face * 4);
        const trueNormal = at(trueNormals);
        const corner = at(slab.geometry.getAttribute('position')).add(slab.position);
        return {
          material: (slab.material as MeshLambertMaterial[])[face],
          normal: at(slab.geometry.getAttribute('normal')),
          trueNormal,
          isOuter:
            Math.abs(corner.x * trueNormal.x - outerX) < 1e-6 ||
            Math.abs(corner.z * trueNormal.z - outerZ) < 1e-6,
        };
      }),
    );
    // Une tranche extérieure par dalle de côté, deux par dalle de coin.
    const outer = faces.filter((face) => face.isOuter);
    expect(outer).toHaveLength(12);
    for (const { material, normal } of outer) {
      expect(shownColor(material, normal, 1)).toEqual(edge);
      expect(shownColor(material, normal, RAIN_OVERCAST_BRIGHTNESS)).toEqual(edge);
    }
    // Dessus, dessous et tranche contre la margelle : rien ne change vu de dessus.
    for (const { normal, trueNormal } of faces.filter((face) => !face.isOuter)) {
      expect(normal).toEqual(trueNormal);
    }
    // Avec sa vraie normale, la tranche de côté tombait sur le fond de la scène.
    const side = (slabs[0].material as MeshLambertMaterial[])[0];
    expect(shownColor(side, new Vector3(1, 0, 0), 1)).toEqual(hexToRgb(PALETTE.fondScene));
  });
});

describe('bord de l’herbe vu de dessus (#1465)', () => {
  /** Abscisse, en pixels de scène, d'un coin du dessus de l'herbe dans le cadre des captures. */
  function cornerColumn(margin: number, signX: number, signZ: number): number {
    const dims = POND_DIMENSIONS;
    const { width, height } = lowResolutionSize(1280, 720);
    const camera = new PerspectiveCamera(CAMERA_FOV_DEG, width / height, 0.01, 100);
    const { position, target } = cameraPresetPose('top', dims, width / height);
    camera.position.set(...position);
    camera.lookAt(...target);
    camera.updateMatrixWorld();
    const corner = new Vector3(
      signX * (dims.width / 2 + STONE_BORDER_THICKNESS + margin),
      pondGroundTop(dims),
      signZ * (dims.depth / 2 + STONE_BORDER_THICKNESS + margin),
    ).project(camera);
    return ((corner.x + 1) / 2) * width;
  }
  /** Marche du bord : pixels de scène entre ses deux bouts (un pixel est peint par son centre). */
  const step = (margin: number, signX: number) =>
    Math.abs(
      Math.round(cornerColumn(margin, signX, 1)) - Math.round(cornerColumn(margin, signX, -1)),
    );

  it.each([-1, 1])('tient dans une seule colonne de pixels (côté %i)', (signX) => {
    expect(step(POND_GROUND_MARGIN, signX)).toBe(0);
  });

  it('ne dépend plus de la marge : droit aussi à 45 cm pile (#1470)', () => {
    const slant = Math.abs(cornerColumn(0.45, 1, 1) - cornerColumn(0.45, 1, -1));
    expect(slant).toBeLessThan(0.01);
    expect(step(0.45, 1)).toBe(0);
  });
});
