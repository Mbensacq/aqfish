import { BoxGeometry, Color, Mesh, MeshLambertMaterial, Object3D } from 'three';

import type { TankDimensions } from '../sim/tank';
import { PALETTE } from './palette';
import { POND_SIDES, type PondSide } from './pond-cutaway';
import {
  GROUND_NIGHT_GLOW,
  lightFacesFromFront,
  pondCutPlanes,
  pondGrassThickness,
  pondGroundEdge,
  pondGroundTop,
  POND_GROUND_SINK,
} from './pond-ground';
import { STONE_BORDER_THICKNESS, STONE_NIGHT_GLOW, stoneBorderBlocks } from './stone-border';

/**
 * Tranche du bassin en vue de coupe (issue #1476, ADR 0031) : quand un côté est retiré
 * (`pond-cutaway.ts`), des plaques habillent le plan de coupe d'un seul tenant. La terre passe
 * sous l'eau d'un bord à l'autre, les deux pierres coupées y sont posées, l'herbe la couvre.
 * Visible seulement en coupe : les vues au-dessus du sol n'en savent rien.
 */

/** Épaisseur d'une plaque, en avant du plan de coupe, en mètres. */
export const SECTION_THICKNESS = 0.002;

/** Matière d'une plaque de la tranche. */
export type SectionLayer = 'terre' | 'pierre' | 'herbe';

/** Plaque de la tranche : boîte alignée sur les axes (centre et tailles, en mètres). */
export interface SectionPlate {
  readonly layer: SectionLayer;
  /** Côté retiré que la plaque habille. */
  readonly cut: PondSide;
  /** Côté voisin qui la porte : retiré lui aussi, la plaque disparaît. `null` : aucun. */
  readonly neighbor: PondSide | null;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

type Range = readonly [number, number];

/**
 * Plaques de la tranche des quatre côtés d'un bassin `dims` dont le fond (sable, vase) fait
 * `floor` mètres d'épaisseur.
 * @throws RangeError si une dimension n'est pas un réel strictement positif.
 */
export function pondSectionPlates(dims: TankDimensions, floor: number): SectionPlate[] {
  return POND_SIDES.flatMap((cut) => sidePlates(dims, floor, cut));
}

function sidePlates(dims: TankDimensions, floor: number, cut: PondSide): SectionPlate[] {
  const alongZ = cut === '+x' || cut === '-x';
  const sign = cut.startsWith('+') ? 1 : -1;
  const planes = pondCutPlanes(dims);
  const plane = alongZ ? planes.x : planes.z;
  const water = alongZ ? dims.width / 2 : dims.depth / 2;
  const half = alongZ ? dims.depth / 2 : dims.width / 2;
  const edge = alongZ ? pondGroundEdge(dims).z : pondGroundEdge(dims).x;
  const face = plane + SECTION_THICKNESS;
  const plate = (
    layer: SectionLayer,
    neighbor: PondSide | null,
    along: Range,
    y: Range,
    from: number,
  ): SectionPlate => {
    const middle = (along[0] + along[1]) / 2;
    const length = along[1] - along[0];
    const across = (sign * (from + face)) / 2;
    return {
      layer,
      cut,
      neighbor,
      x: alongZ ? across : middle,
      y: (y[0] + y[1]) / 2,
      z: alongZ ? middle : across,
      width: alongZ ? face - from : length,
      height: y[1] - y[0],
      depth: alongZ ? length : face - from,
    };
  };
  const top = pondGroundTop(dims);
  const turf = top - pondGrassThickness(dims);
  const bottom = -POND_GROUND_SINK;
  // Bassin très peu profond : le fond passe sous l'herbe.
  const bed = Math.min(floor, turf);
  // Sous l'eau, la terre va jusqu'au fond du bassin, sans marche entre les pierres et lui.
  const plates = [plate('terre', null, [-half, half], [bottom, bed], water)];
  for (const end of [-1, 1] as const) {
    const neighbor = neighborOf(alongZ, end);
    const span = (near: number, far: number): Range => (end > 0 ? [near, far] : [-far, -near]);
    const stone = half + STONE_BORDER_THICKNESS;
    plates.push(
      plate('terre', neighbor, span(half, stone), [bottom, bed], plane),
      // La pierre déborde à peine sur l'eau et recule jusqu'à elle : sa joue, à l'ombre, tomberait
      // sur `koiNoir` et rouvrirait une bande sombre entre la berge et l'eau.
      plate(
        'pierre',
        neighbor,
        span(half - SECTION_THICKNESS, stone),
        [bed, stoneTop(dims, cut, neighbor)],
        water,
      ),
      plate('terre', neighbor, span(stone, edge), [bottom, turf], plane),
      plate('herbe', neighbor, span(stone, edge), [turf, top], plane),
    );
  }
  return plates;
}

function neighborOf(alongZ: boolean, end: -1 | 1): PondSide {
  if (alongZ) {
    return end > 0 ? '+z' : '-z';
  }
  return end > 0 ? '+x' : '-x';
}

/** Haut de la pierre du rang `row` coupée par le plan du côté `cut` : la plus proche du plan. */
function stoneTop(dims: TankDimensions, cut: PondSide, row: PondSide): number {
  const axis = cut.endsWith('x') ? 'x' : 'z';
  const sign = cut.startsWith('+') ? 1 : -1;
  return stoneBorderBlocks(dims)
    .filter((block) => block.side === row)
    .reduce((nearest, block) => (sign * block[axis] > sign * nearest[axis] ? block : nearest))
    .height;
}

/** Tranche ajoutée à la scène, avec sa teinte selon l'heure. */
export interface PondSection {
  readonly object: Object3D;
  /** Intensité du jour dans [0, 1] : lueurs de nuit du sol et des pierres, nulles à midi. */
  setDaylight(intensity: number): void;
  /** Montre la tranche des côtés `hidden` (retirés), masque celle des autres. */
  setHiddenSides(hidden: ReadonlySet<PondSide>): void;
}

/** Faces d'une `BoxGeometry` autres que le dessus : +X, -X, -Y, +Z, -Z. */
const SHADED_FACES = [0, 1, 3, 4, 5] as const;

/**
 * Tranche prête à ajouter à la scène, masquée au départ : terre `sableSombre`, herbe
 * `vegetationOmbre`, pierre `rocheSombre`, comme les flancs du sol et de la margelle. Les
 * faces autres que le dessus s'éclairent comme celle de devant (+Z) : à l'ombre, la pierre tomberait sur
 * `koiNoir`, presque le fond de la scène, et la terre sur `roche`, grise (#1476).
 */
export function createPondSection(dims: TankDimensions, floor: number): PondSection {
  const object = new Object3D();
  object.name = 'tranche-bassin';
  const materials = {
    terre: new MeshLambertMaterial({ color: PALETTE.sableSombre }),
    pierre: new MeshLambertMaterial({ color: PALETTE.rocheSombre }),
    herbe: new MeshLambertMaterial({ color: PALETTE.vegetationOmbre }),
  } as const;
  const meshes = pondSectionPlates(dims, floor).map((plate, index) => {
    const geometry = new BoxGeometry(plate.width, plate.height, plate.depth);
    lightFacesFromFront(geometry, SHADED_FACES);
    const mesh = new Mesh(geometry, materials[plate.layer]);
    mesh.name = `tranche-${plate.layer}-${index}`;
    mesh.position.set(plate.x, plate.y, plate.z);
    mesh.visible = false;
    object.add(mesh);
    return { mesh, plate };
  });
  const black = new Color(0, 0, 0);
  const glows: readonly [MeshLambertMaterial, Color][] = [
    [materials.terre, new Color(GROUND_NIGHT_GLOW.terre)],
    [materials.herbe, new Color(GROUND_NIGHT_GLOW.herbe)],
    [materials.pierre, new Color(STONE_NIGHT_GLOW)],
  ];
  return {
    object,
    setDaylight: (intensity) => {
      const day = Math.min(1, Math.max(0, Number.isFinite(intensity) ? intensity : 1));
      for (const [material, glow] of glows) {
        material.emissive.lerpColors(black, glow, 1 - day);
      }
    },
    setHiddenSides: (hidden) => {
      for (const { mesh, plate } of meshes) {
        mesh.visible =
          hidden.has(plate.cut) && !(plate.neighbor !== null && hidden.has(plate.neighbor));
      }
    },
  };
}
