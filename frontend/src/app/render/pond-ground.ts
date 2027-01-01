import { BoxGeometry, Color, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D } from 'three';

import { createPrng } from '../core/random/prng';
import type { TankDimensions } from '../sim/tank';
import { NIGHT_TONES, PALETTE } from './palette';
import type { PondSide } from './pond-cutaway';
import { STONE_BORDER_THICKNESS } from './stone-border';

/**
 * Sol autour du bassin (issue #105, ADR 0031) : le bassin est enterré. Un anneau de terre
 * entoure la margelle, du fond du bassin jusqu'un peu sous son bord, couvert d'une couche
 * d'herbe ; seule une margelle basse dépasse. Décor purement visuel : la simulation (bornes
 * de nage, murs invisibles) n'en sait rien.
 */

/**
 * Largeur du sol au-delà de la margelle, de chaque côté, en mètres. Le millimètre retiré à
 * 45 cm éloigne le bord de l'herbe d'un centre de pixel, vu de dessus dans le cadre des
 * captures (#1465) ; à toute autre taille, c'est la vue de dessus elle-même qui garde les
 * bords droits (`camera-presets.ts`, #1470).
 */
export const POND_GROUND_MARGIN = 0.449;
/** Hauteur du dessus du sol sous le bord du bassin (`dims.height`), en mètres. */
export const POND_GROUND_BELOW_RIM = 0.01;
/** Épaisseur de la couche d'herbe, au-dessus de la terre, en mètres. */
export const POND_GRASS_THICKNESS = 0.035;
/**
 * Recouvrement du sol sous la margelle, en mètres : le bord intérieur du sol entre un peu
 * dans les pierres, pour qu'aucune fente ne s'ouvre entre les deux à l'écran.
 */
export const POND_GROUND_OVERLAP = 0.004;
/**
 * Descente du dessous du sol sous le fond du bassin (y = 0), en mètres : vu de dessous, le
 * dessous du sol passe devant celui des pierres sur la bande de recouvrement, au lieu de se
 * disputer la même profondeur.
 */
export const POND_GROUND_SINK = 0.002;

/** Couche du sol : herbe en surface, terre en dessous. */
export type GroundLayer = 'herbe' | 'terre';

/** Dalle du sol : boîte alignée sur les axes (centre et tailles, en mètres). */
export interface GroundSlab {
  readonly layer: GroundLayer;
  /** Côtés du bassin qui portent la dalle : un seul, ou deux pour une dalle de coin. */
  readonly sides: readonly PondSide[];
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

/**
 * Épaisseur de l'herbe autour d'un bassin `dims` : bassin très peu profond, l'herbe occupe au
 * plus la moitié de la hauteur du sol.
 */
export function pondGrassThickness(dims: TankDimensions): number {
  return Math.min(POND_GRASS_THICKNESS, (pondGroundTop(dims) + POND_GROUND_SINK) / 2);
}

/** Demi-tailles, selon X et Z, d'un rectangle centré. */
export interface HalfSize {
  readonly x: number;
  readonly z: number;
}

/**
 * Plans de coupe du bassin (`pond-cutaway.ts`), à ±x et ±z : là où s'arrêtent les pierres des
 * côtés voisins quand un côté est retiré (les rangs `±z` de la margelle couvrent les coins).
 * Le sol s'y arrête aussi : la tranche est plane, sans bloc de terre en avant de l'eau (#1476).
 */
export function pondCutPlanes(dims: TankDimensions): HalfSize {
  return { x: dims.width / 2 + STONE_BORDER_THICKNESS, z: dims.depth / 2 };
}

/** Bord extérieur du sol autour d'un bassin `dims`. */
export function pondGroundEdge(dims: TankDimensions): HalfSize {
  return {
    x: dims.width / 2 + STONE_BORDER_THICKNESS + POND_GROUND_MARGIN,
    z: dims.depth / 2 + STONE_BORDER_THICKNESS + POND_GROUND_MARGIN,
  };
}

/** Hauteur du dessus du sol autour d'un bassin `dims` (niveau de la coupe, `pond-cutaway.ts`). */
export function pondGroundTop(dims: TankDimensions): number {
  return dims.height - POND_GROUND_BELOW_RIM;
}

/**
 * Dalles du sol autour d'un bassin `dims` (centré en X et Z, fond sur y = 0) : pour chaque
 * couche, quatre dalles le long de la margelle et quatre dalles de coin, à part pour être
 * retirées avec l'un ou l'autre de leurs côtés (vue en coupe). Aucune dalle n'entre dans le volume d'eau ni ne dépasse le bord.
 * @throws RangeError si une dimension n'est pas un réel strictement positif.
 */
export function pondGroundSlabs(dims: TankDimensions): GroundSlab[] {
  for (const value of [dims.width, dims.height, dims.depth]) {
    if (!(value > 0) || !Number.isFinite(value)) {
      throw new RangeError(`dimensions invalides : ${JSON.stringify(dims)}`);
    }
  }
  const top = pondGroundTop(dims);
  const grass = pondGrassThickness(dims);
  return [
    ...ring('terre', dims, -POND_GROUND_SINK, top - grass),
    ...ring('herbe', dims, top - grass, top),
  ];
}

function ring(layer: GroundLayer, dims: TankDimensions, bottom: number, top: number): GroundSlab[] {
  const cut = pondCutPlanes(dims);
  const outer = pondGroundEdge(dims);
  const inner = {
    x: dims.width / 2 + STONE_BORDER_THICKNESS - POND_GROUND_OVERLAP,
    z: dims.depth / 2 + STONE_BORDER_THICKNESS - POND_GROUND_OVERLAP,
  };
  const slab = (
    sides: readonly PondSide[],
    x: readonly [number, number],
    z: readonly [number, number],
  ): GroundSlab => ({
    layer,
    sides,
    x: (x[0] + x[1]) / 2,
    y: (bottom + top) / 2,
    z: (z[0] + z[1]) / 2,
    width: x[1] - x[0],
    height: top - bottom,
    depth: z[1] - z[0],
  });
  // Les dalles de coin mordent un peu sur leurs voisines (mêmes matériaux, même plan) au lieu
  // de les toucher, sans fente possible entre elles.
  const corner = { x: inner.x, z: cut.z - POND_GROUND_OVERLAP };
  return [
    slab(['-z'], [-cut.x, cut.x], [-outer.z, -inner.z]),
    slab(['+z'], [-cut.x, cut.x], [inner.z, outer.z]),
    slab(['-x'], [-outer.x, -inner.x], [-cut.z, cut.z]),
    slab(['+x'], [inner.x, outer.x], [-cut.z, cut.z]),
    slab(['-x', '-z'], [-outer.x, -corner.x], [-outer.z, -corner.z]),
    slab(['+x', '-z'], [corner.x, outer.x], [-outer.z, -corner.z]),
    slab(['-x', '+z'], [-outer.x, -corner.x], [corner.z, outer.z]),
    slab(['+x', '+z'], [corner.x, outer.x], [corner.z, outer.z]),
  ];
}

/** Nombre de touffes d'herbe semées sur le sol. */
export const POND_TUFT_COUNT = 70;
/** Côté et hauteur d'une touffe d'herbe (un ou deux pixels de scène), en mètres. */
export const POND_TUFT_SIZE = 0.022;
export const POND_TUFT_HEIGHT = 0.012;
/** Graine fixe des touffes : le sol est le même quelle que soit la graine du monde. */
const TUFT_SEED = 105;

/** Touffe d'herbe : petite boîte posée sur le sol (centre du pied, en mètres). */
export interface GrassTuft {
  readonly x: number;
  readonly z: number;
  /** Ton de la touffe : 0 clair, 1 sombre. */
  readonly tone: 0 | 1;
  /** Côtés du sol qui la portent (deux au-dessus d'une dalle de coin). */
  readonly sides: readonly PondSide[];
}

/**
 * Touffes d'herbe semées sur le sol autour d'un bassin `dims` (graine fixe, rendu
 * déterministe) : entièrement sur le sol, hors de la margelle, à une demi-touffe au moins des
 * bords. Elles cassent l'aplat vert du sol vu de dessus et de trois-quarts.
 * @throws RangeError si une dimension n'est pas un réel strictement positif.
 */
export function pondGrassTufts(dims: TankDimensions): GrassTuft[] {
  pondGroundSlabs(dims); // validation des dimensions
  const half = POND_TUFT_SIZE / 2;
  const inner = {
    x: dims.width / 2 + STONE_BORDER_THICKNESS + half,
    z: dims.depth / 2 + STONE_BORDER_THICKNESS + half,
  };
  const edge = pondGroundEdge(dims);
  const outer = { x: edge.x - half, z: edge.z - half };
  const prng = createPrng(TUFT_SEED);
  const tufts: GrassTuft[] = [];
  // Tirage dans le rectangle extérieur, rejet dans le trou : au plus 50 essais par touffe.
  for (
    let attempt = 0;
    tufts.length < POND_TUFT_COUNT && attempt < 50 * POND_TUFT_COUNT;
    attempt++
  ) {
    const x = (prng.next() * 2 - 1) * outer.x;
    const z = (prng.next() * 2 - 1) * outer.z;
    const tone = prng.next() < 0.6 ? 0 : 1;
    if (Math.abs(x) < inner.x && Math.abs(z) < inner.z) {
      continue;
    }
    tufts.push({ x, z, tone, sides: tuftSides(x, z, dims) });
  }
  return tufts;
}

/** Côtés d'une touffe : ceux dont elle dépasse, même à moitié, le plan de coupe. */
function tuftSides(x: number, z: number, dims: TankDimensions): PondSide[] {
  const cut = pondCutPlanes(dims);
  const half = POND_TUFT_SIZE / 2;
  const sides: PondSide[] = [];
  if (Math.abs(x) + half > cut.x) {
    sides.push(x > 0 ? '+x' : '-x');
  }
  if (Math.abs(z) + half > cut.z) {
    sides.push(z > 0 ? '+z' : '-z');
  }
  return sides;
}

/**
 * Lueurs du sol en pleine nuit (comme la margelle, ADR 0026) : sans elles, l'herbe et la
 * terre, peu éclairées par la lune, se confondraient avec le fond de la scène. Nulles à midi.
 */
export const GROUND_NIGHT_GLOW = {
  herbe: NIGHT_TONES.vegetationLuneSombre,
  terre: NIGHT_TONES.rocheLuneSombre,
} as const;

/** Rang de la tranche extérieure d'un côté dans une `BoxGeometry` : +X, -X, +Y, -Y, +Z, -Z. */
const OUTER_FACE: Readonly<Record<PondSide, number>> = { '+x': 0, '-x': 1, '+z': 4, '-z': 5 };
const FACE_VERTICES = 4;

/** Éclaire les faces `faces` de la boîte `geometry` comme une face de devant (+Z). */
export function lightFacesFromFront(geometry: BoxGeometry, faces: readonly number[]): void {
  const normals = geometry.getAttribute('normal');
  for (const face of faces) {
    for (let corner = 0; corner < FACE_VERTICES; corner++) {
      normals.setXYZ(face * FACE_VERTICES + corner, 0, 0, 1);
    }
  }
}

/**
 * Boîte d'une dalle d'herbe, dont les tranches extérieures s'éclairent toutes comme celle de
 * devant (+Z, la plus au soleil) : la forme ne bouge pas, seules les normales changent. Avec sa
 * vraie normale, `vegetationOmbre` à l'ombre est ramenée par la passe palette à `fondScene` : la
 * tranche disparaît et les touffes du bord semblent flotter (#1464). La tranche intérieure garde
 * sa normale : vue de dessus entre les pierres de la margelle, elle fait l'ombre des joints.
 */
function grassSlabGeometry(slab: GroundSlab): BoxGeometry {
  const geometry = new BoxGeometry(slab.width, slab.height, slab.depth);
  lightFacesFromFront(
    geometry,
    slab.sides.map((side) => OUTER_FACE[side]),
  );
  return geometry;
}

/** Sol ajouté à la scène, avec sa teinte selon l'heure. */
export interface PondGround {
  readonly object: Object3D;
  /** Intensité du jour dans [0, 1] : à 1 (midi), aucune lueur ; à 0, `GROUND_NIGHT_GLOW`. */
  setDaylight(intensity: number): void;
  /** Masque les dalles et touffes d'un des côtés `hidden` (vue en coupe, `pond-cutaway.ts`), montre les autres. */
  setHiddenSides(hidden: ReadonlySet<PondSide>): void;
}

/**
 * Sol prêt à ajouter à la scène : un `Mesh` par dalle et par touffe. Herbe : dessus
 * `vegetationClaire`, tranche `vegetationOmbre` (éclairée pareil des quatre côtés), touffes
 * `vegetationLumineuse` ou `vegetationOmbre` (aucune couleur des feuilles de nénuphar, qui
 * restent lisibles et comptables sur les captures) ; terre : tranche `sableSombre`, dessous
 * `sableOmbre` (non éclairé, distinct du fond du bassin vu de dessous). Matériaux partagés.
 */
export function createPondGround(dims: TankDimensions): PondGround {
  const object = new Object3D();
  object.name = 'sol-bassin';
  const grassTop = new MeshLambertMaterial({ color: PALETTE.vegetationClaire });
  const grassSide = new MeshLambertMaterial({ color: PALETTE.vegetationOmbre });
  const earthSide = new MeshLambertMaterial({ color: PALETTE.sableSombre });
  const underside = new MeshBasicMaterial({ color: PALETTE.sableOmbre });
  const tuftMaterials = [
    new MeshLambertMaterial({ color: PALETTE.vegetationLumineuse }),
    new MeshLambertMaterial({ color: PALETTE.vegetationOmbre }),
  ] as const;
  const lit = { herbe: [grassTop, grassSide, ...tuftMaterials], terre: [earthSide] } as const;
  const meshes: { readonly mesh: Mesh; readonly sides: readonly PondSide[] }[] = [];
  for (const [index, slab] of pondGroundSlabs(dims).entries()) {
    const side = slab.layer === 'herbe' ? grassSide : earthSide;
    const top = slab.layer === 'herbe' ? grassTop : earthSide;
    const geometry =
      slab.layer === 'herbe'
        ? grassSlabGeometry(slab)
        : new BoxGeometry(slab.width, slab.height, slab.depth);
    // Ordre des faces d'une BoxGeometry : +X, -X, +Y, -Y, +Z, -Z.
    const mesh = new Mesh(geometry, [side, side, top, underside, side, side]);
    mesh.name = `sol-${slab.layer}-${index}`;
    mesh.position.set(slab.x, slab.y, slab.z);
    object.add(mesh);
    meshes.push({ mesh, sides: slab.sides });
  }
  const tuftGeometry = new BoxGeometry(POND_TUFT_SIZE, POND_TUFT_HEIGHT, POND_TUFT_SIZE);
  const groundTop = pondGroundTop(dims);
  for (const [index, tuft] of pondGrassTufts(dims).entries()) {
    const mesh = new Mesh(tuftGeometry, tuftMaterials[tuft.tone]);
    mesh.name = `touffe-${index}`;
    mesh.position.set(tuft.x, groundTop + POND_TUFT_HEIGHT / 2, tuft.z);
    object.add(mesh);
    meshes.push({ mesh, sides: tuft.sides });
  }
  const black = new Color(0, 0, 0);
  const glows = {
    herbe: new Color(GROUND_NIGHT_GLOW.herbe),
    terre: new Color(GROUND_NIGHT_GLOW.terre),
  };
  return {
    object,
    setDaylight: (intensity) => {
      const day = Math.min(1, Math.max(0, Number.isFinite(intensity) ? intensity : 1));
      for (const layer of ['herbe', 'terre'] as const) {
        for (const material of lit[layer]) {
          // `lerpColors(a, b, 0)` vaut exactement `a` : noir (aucune lueur) à midi.
          material.emissive.lerpColors(black, glows[layer], 1 - day);
        }
      }
    },
    setHiddenSides: (hidden) => {
      for (const { mesh, sides } of meshes) {
        mesh.visible = !sides.some((side) => hidden.has(side));
      }
    },
  };
}
