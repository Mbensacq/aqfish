import type { FishTemplate } from './fish-model';

/**
 * Silhouettes de poissons décrites par leurs proportions, puis rastérisées en gabarits voxel
 * (`FishTemplate`) à la finesse voulue : prototype du rendu plus fin
 * (`docs/EDITION-GRAND-PUBLIC.md` § 5, ADR 0193).
 *
 * Repère d'une forme, en longueurs de corps `L` (museau au pédoncule, caudale exclue) :
 * `x` va de 0 (pédoncule, où s'accroche la caudale) à 1 (museau), `y` vers le dos, 0 sur
 * l'axe du pédoncule. La caudale a son propre repère : `x` de −`length` (bout) à 0 (pédoncule).
 */

/** Point `[x, y]` du repère de la forme. */
export type ShapePoint = readonly [number, number];

/** Rôle de couleur d'un gabarit (`s`, `a`, `k`, `b`, `f`, `e`, voir `fish-model.ts`). */
export type ShapeRole = 's' | 'a' | 'k' | 'b' | 'f' | 'e';

/** Zone de couleur du corps : polygone, peinte par-dessus les zones précédentes. */
export interface ColorZone {
  readonly role: ShapeRole;
  readonly polygon: readonly ShapePoint[];
}

export interface FishShape {
  /** Profil du dos, du pédoncule au museau, `x` croissant. */
  readonly dorsal: readonly ShapePoint[];
  /** Profil du ventre, du pédoncule au museau, `x` croissant. */
  readonly ventral: readonly ShapePoint[];
  /** Demi-largeur du corps vue de dessus, `[x, demi-largeur]`, `x` croissant. */
  readonly halfWidth: readonly ShapePoint[];
  /** Rôle de couleur par défaut du corps. */
  readonly bodyRole: ShapeRole;
  /** Zones de couleur, dans l'ordre de peinture. */
  readonly zones: readonly ColorZone[];
  /** Nageoires attachées au corps (dorsale, anale, adipeuse…), rôle `f` sauf mention. */
  readonly fins: readonly ColorZone[];
  /** Œil : centre et rayon. */
  readonly eye: { readonly x: number; readonly y: number; readonly radius: number };
  /** Caudale, dans son repère (`x` ≤ 0). */
  readonly caudal: readonly ColorZone[];
}

/** Rapports de taille d'un voxel (`fish-model.ts`) : hauteur et épaisseur / longueur. */
const VOXEL_HEIGHT_RATIO = 0.75;
const VOXEL_DEPTH_RATIO = 0.7;

/** Gabarit rastérisé, avec les nageoires du corps séparées (une seule couche d'épaisseur). */
export interface ShapeTemplate {
  /** Corps seul (gabarit habituel). */
  readonly template: FishTemplate;
  /** Nageoires du corps, même grille que `template.body`, épaisseur 1. */
  readonly bodyFins: readonly string[];
}

/** Interpolation linéaire d'un profil `[x, valeur]` trié ; constant hors des bornes. */
export function profileAt(profile: readonly ShapePoint[], x: number): number {
  if (profile.length === 0) {
    throw new Error('Profil vide');
  }
  if (x <= profile[0][0]) {
    return profile[0][1];
  }
  for (let i = 1; i < profile.length; i++) {
    const [x1, y1] = profile[i];
    if (x <= x1) {
      const [x0, y0] = profile[i - 1];
      const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return profile[profile.length - 1][1];
}

/** Vrai si `[x, y]` est dans le polygone (règle pair-impair). */
export function inPolygon(polygon: readonly ShapePoint[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** Bornes verticales d'un ensemble de polygones. */
function verticalExtent(polygons: readonly (readonly ShapePoint[])[]): [number, number] {
  let min = 0;
  let max = 0;
  for (const polygon of polygons) {
    for (const [, y] of polygon) {
      min = Math.min(min, y);
      max = Math.max(max, y);
    }
  }
  return [min, max];
}

/** Nombre de rangées, symétrique autour de l'axe `y = 0` (le pivot de la queue y est). */
function symmetricRows(min: number, max: number, rowHeight: number): number {
  const half = Math.max(Math.abs(min), Math.abs(max));
  return Math.max(1, 2 * Math.ceil(half / rowHeight - 1e-9));
}

/** Rôle du corps au point `[x, y]`, ou `null` hors du corps. */
function bodyRoleAt(shape: FishShape, x: number, y: number): ShapeRole | null {
  if (x < 0 || x > 1 || y > profileAt(shape.dorsal, x) || y < profileAt(shape.ventral, x)) {
    return null;
  }
  const { eye } = shape;
  if ((x - eye.x) ** 2 + ((y - eye.y) * 1) ** 2 <= eye.radius ** 2) {
    return 'e';
  }
  let role = shape.bodyRole;
  for (const zone of shape.zones) {
    if (inPolygon(zone.polygon, x, y)) {
      role = zone.role;
    }
  }
  return role;
}

/** Rôle des zones au point, ou `null`. */
function zoneRoleAt(zones: readonly ColorZone[], x: number, y: number): ShapeRole | null {
  let role: ShapeRole | null = null;
  for (const zone of zones) {
    if (inPolygon(zone.polygon, x, y)) {
      role = zone.role;
    }
  }
  return role;
}

/**
 * Épaisseur de chaque colonne du corps, en voxels, de même parité que `depth`, dans
 * [1, `depth`] : la demi-largeur de la forme ramenée à la grille.
 */
function columnDepths(shape: FishShape, columns: number, voxelLength: number): number[] {
  const voxelDepth = voxelLength * VOXEL_DEPTH_RATIO;
  const raw = Array.from({ length: columns }, (_, c) => {
    const x = (c + 0.5) / columns;
    return (2 * profileAt(shape.halfWidth, x)) / voxelDepth;
  });
  const depth = Math.max(1, Math.round(Math.max(...raw)));
  const parity = depth % 2;
  return raw.map((value) => {
    let d = Math.round(value);
    if (d % 2 !== parity) {
      d += value > d ? 1 : -1;
    }
    return Math.min(depth, Math.max(parity === 0 ? 2 : 1, d));
  });
}

/**
 * Rastérise une forme en gabarit de `columns` colonnes de corps (finesse : le néon actuel en
 * a 10). Échantillonne le centre de chaque voxel.
 * @throws Error si `columns` n'est pas un entier ≥ 2.
 */
export function rasterizeShape(shape: FishShape, columns: number): ShapeTemplate {
  if (!Number.isInteger(columns) || columns < 2) {
    throw new Error(`Nombre de colonnes invalide : ${columns}`);
  }
  const voxelLength = 1 / columns;
  const rowHeight = voxelLength * VOXEL_HEIGHT_RATIO;
  const outline = [...shape.dorsal, ...[...shape.ventral].reverse()];
  const [min, max] = verticalExtent([outline, ...shape.fins.map((f) => f.polygon)]);
  const rows = symmetricRows(min, max, rowHeight);
  const body: string[] = [];
  const fins: string[] = [];
  for (let r = 0; r < rows; r++) {
    const y = (rows / 2 - r - 0.5) * rowHeight;
    let bodyRow = '';
    let finRow = '';
    for (let c = 0; c < columns; c++) {
      const x = (c + 0.5) * voxelLength;
      const role = bodyRoleAt(shape, x, y);
      const fin = role === null ? zoneRoleAt(shape.fins, x, y) : null;
      bodyRow += role ?? '.';
      finRow += fin ?? '.';
    }
    body.push(bodyRow);
    fins.push(finRow);
  }
  const depths = columnDepths(shape, columns, voxelLength);
  return {
    template: {
      body,
      tail: rasterizeCaudal(shape.caudal, columns),
      bodyDepth: Math.max(...depths),
      tailDepth: 1,
      bodyColumnDepths: depths,
    },
    bodyFins: fins,
  };
}

/** Rastérise la caudale à la même taille de voxel que le corps. */
function rasterizeCaudal(caudal: readonly ColorZone[], columns: number): string[] {
  const voxelLength = 1 / columns;
  const rowHeight = voxelLength * VOXEL_HEIGHT_RATIO;
  const polygons = caudal.map((zone) => zone.polygon);
  const [min, max] = verticalExtent(polygons);
  const minX = Math.min(...polygons.flat().map(([x]) => x));
  const width = Math.max(1, Math.ceil(-minX / voxelLength - 1e-9));
  const rows = symmetricRows(min, max, rowHeight);
  const out: string[] = [];
  for (let r = 0; r < rows; r++) {
    const y = (rows / 2 - r - 0.5) * rowHeight;
    let row = '';
    for (let c = 0; c < width; c++) {
      const x = -(width - c - 0.5) * voxelLength;
      row += zoneRoleAt(caudal, x, y) ?? '.';
    }
    out.push(row);
  }
  return out;
}
