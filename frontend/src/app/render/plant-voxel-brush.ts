import type { PlantCell, PlantModel } from '../sim/plant';
import { PLANT_SWAY_RATIO, PLANT_VOXEL_SIZE } from '../sim/plant';

/**
 * Pinceau voxel des plantes à touffe (issue #968, ADR 0205) : outils purs pour tracer des
 * feuilles, des frondes et des rhizomes dans une grille de voxels de plante, puis en faire un
 * `PlantModel` (même type que `sim/plant.ts`, donc même maillage et même ondulation).
 *
 * Ces modèles ne servent qu'au rendu : la simulation (collision, ponte, base) garde le modèle
 * générique de `sim/plant.ts`, ce qui laisse les empreintes de non-régression inchangées.
 */

/** Grille de voxels en cours de tracé : le premier voxel posé à une place la garde. */
export class PlantVoxelGrid {
  private readonly cells = new Map<string, PlantCell>();

  /**
   * Pose un voxel aux coordonnées arrondies ; ignoré sous le sol (j < 0). Si la place est
   * prise, le voxel en place est gardé, marqué bout si le nouveau en est un.
   */
  add(x: number, y: number, z: number, cell: Omit<PlantCell, 'i' | 'j' | 'k'>): void {
    const i = Math.round(x);
    const j = Math.round(y);
    const k = Math.round(z);
    const key = `${i},${j},${k}`;
    if (j < 0) {
      return;
    }
    const existing = this.cells.get(key);
    if (!existing) {
      this.cells.set(key, { i, j, k, ...cell });
    } else if (cell.tip && !existing.tip) {
      // Un bout de feuille reste visible même s'il retombe sur un voxel déjà posé.
      this.cells.set(key, { ...existing, tip: true });
    }
  }

  /** Nombre de voxels posés. */
  get size(): number {
    return this.cells.size;
  }

  /**
   * Modèle de plante à touffe : voxels triés par (j, i, k), amplitude de l'ondulation
   * `PLANT_SWAY_RATIO · hauteur`, multipliée par `swayFactor` (feuille rigide ou fronde souple).
   */
  toModel(opts: { scale: number; strands: number; phase: number; swayFactor: number }): PlantModel {
    const sorted = [...this.cells.values()].sort((a, b) => a.j - b.j || a.i - b.i || a.k - b.k);
    const height = sorted.reduce((h, c) => Math.max(h, c.j + 1), 0);
    const voxelSize = PLANT_VOXEL_SIZE * opts.scale;
    return {
      form: 'tuft',
      voxelSize,
      height,
      strands: opts.strands,
      phase: opts.phase,
      amplitude: PLANT_SWAY_RATIO * height * voxelSize * opts.swayFactor,
      cells: sorted,
    };
  }
}

/** Feuille tracée par `paintLeaf`, en voxels du repère de la plante. */
export interface LeafStroke {
  /** Point de départ (base du pétiole). */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Direction horizontale de la feuille, en radians (0 : vers +X). */
  readonly azimuth: number;
  /** Longueur du pétiole (tige nue), en voxels. */
  readonly petiole: number;
  /** Longueur du limbe, en voxels. */
  readonly blade: number;
  /** Demi-largeur du limbe à son plus large, en voxels. */
  readonly halfWidth: number;
  /** Angle de départ au-dessus de l'horizontale, en radians. */
  readonly pitch: number;
  /** Variation de l'angle par voxel parcouru (négative : la feuille s'arque vers le bas). */
  readonly bend: number;
  /** Indice de la feuille (phase d'ondulation propre). */
  readonly strand: number;
  /**
   * Profil de largeur le long du limbe, `u` dans [0, 1] : 1 au plus large. Par défaut, un
   * fuseau (`sin(π u)`).
   */
  readonly profile?: (u: number) => number;
}

/** Pas du tracé le long d'une feuille, en voxels : assez fin pour ne laisser aucun trou. */
const STEP = 0.5;

/**
 * Trace une feuille : un pétiole puis un limbe dont la largeur suit `profile`, le long d'un
 * chemin qui part à `pitch` au-dessus de l'horizontale et s'arque de `bend` par voxel. Le
 * limbe s'étale perpendiculairement à la direction, à plat ; le bout du limbe est marqué
 * `tip`.
 */
export function paintLeaf(grid: PlantVoxelGrid, leaf: LeafStroke): void {
  const profile = leaf.profile ?? ((u: number) => Math.sin(Math.PI * u));
  const ux = Math.cos(leaf.azimuth);
  const uz = Math.sin(leaf.azimuth);
  const total = leaf.petiole + leaf.blade;
  let x = leaf.x;
  let y = leaf.y;
  let z = leaf.z;
  for (let t = 0; t <= total; t += STEP) {
    const angle = leaf.pitch + leaf.bend * t;
    const u = (t - leaf.petiole) / leaf.blade;
    const tip = t + STEP > total;
    if (u < 0) {
      grid.add(x, y, z, { part: 'leaf', strand: leaf.strand, tip: false });
    } else {
      paintRow(grid, { x, y, z, ux, uz }, leaf.halfWidth * profile(u), leaf.strand, tip);
    }
    x += ux * Math.cos(angle) * STEP;
    z += uz * Math.cos(angle) * STEP;
    y += Math.sin(angle) * STEP;
  }
}

/** Rangée du limbe en travers de la direction (ux, uz), de demi-largeur `half`. */
function paintRow(
  grid: PlantVoxelGrid,
  at: { x: number; y: number; z: number; ux: number; uz: number },
  half: number,
  strand: number,
  tip: boolean,
): void {
  const span = Math.max(0, half);
  for (let w = -span; w <= span + 1e-9; w += STEP) {
    grid.add(at.x - at.uz * w, at.y, at.z + at.ux * w, { part: 'leaf', strand, tip });
  }
  grid.add(at.x, at.y, at.z, { part: 'leaf', strand, tip });
}

/** Rhizome couché au ras de la base, le long de X, de `-half` à `half` voxels. */
export function paintRhizome(grid: PlantVoxelGrid, half: number): void {
  for (let i = -half; i <= half; i++) {
    grid.add(i, 0, 0, { part: 'stem', strand: 0, tip: false });
  }
}
