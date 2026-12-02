import type { PlantCell, PlantForm, PlantModel } from '../sim/plant';
import { plantModel, STRAND_PHASE_STEP } from '../sim/plant';
import { plantSway, type SwayOffset } from '../sim/plant-sway';
import { PALETTE } from './palette';
import { buildVoxelMesh, cellHash, type VoxelMeshData } from './rock-model';

/**
 * Maillage voxel d'une plante (`sim/plant.ts`, ADR 0016) et son ondulation.
 *
 * Couleurs plates de la palette (ADR 0009) : tiges `vegetationSombre` (dessus
 * `vegetationClaire`), feuillage `vegetationClaire` taché de `vegetation`, bouts des
 * feuilles et des brins `vegetationLumineuse`, bout des tiges `vegetationClaire`, collet
 * `vegetationOmbre`. Le maillage est
 * donné au repos ; `applyPlantSway` réécrit ses positions à partir du temps simulé, dans
 * un tableau alloué une fois (aucune allocation par image).
 */

/** Rangées du bas (en voxels) toujours dans l'ombre : collet au ras du sable. */
const SHADED_BASE_ROWS = 2;

/** Couleurs (valeurs de la palette) d'une plante, par rôle de face (issue #968). */
export interface PlantColors {
  /** Rangées du bas, au ras du support. */
  readonly base: string;
  /** Tige ou rhizome : flancs et dessus. */
  readonly stemSide: string;
  readonly stemTop: string;
  /** Feuille : flancs (deux teintes tachetées) et dessus. */
  readonly leaf: string;
  readonly leafSpot: string;
  readonly leafTop: string;
  /** Bout des feuilles et des tiges. */
  readonly leafTip: string;
  readonly stemTip: string;
}

/** Couleurs des plantes sans fiche d'espèce (tiges, radeaux) : celles d'avant #968. */
export const DEFAULT_PLANT_COLORS: PlantColors = {
  base: PALETTE.vegetationOmbre,
  stemSide: PALETTE.vegetationSombre,
  stemTop: PALETTE.vegetationClaire,
  leaf: PALETTE.vegetationClaire,
  leafSpot: PALETTE.vegetation,
  leafTop: PALETTE.vegetationClaire,
  leafTip: PALETTE.vegetationLumineuse,
  stemTip: PALETTE.vegetationClaire,
};

/** Couleur (nom de palette résolu) d'une face d'un voxel de plante. */
export function plantFaceColor(
  seed: number,
  cell: PlantCell,
  up: boolean,
  colors: PlantColors = DEFAULT_PLANT_COLORS,
): string {
  if (cell.j < SHADED_BASE_ROWS) {
    return colors.base;
  }
  if (cell.tip) {
    return cell.part === 'leaf' ? colors.leafTip : colors.stemTip;
  }
  if (cell.part === 'stem') {
    return up ? colors.stemTop : colors.stemSide;
  }
  if (up) {
    return colors.leafTop;
  }
  return cellHash(seed, cell.i, cell.j, cell.k) < 0.4 ? colors.leafSpot : colors.leaf;
}

/** Maillage d'une plante : maillage voxel au repos, plus de quoi l'onduler par sommet. */
export interface PlantMeshData extends VoxelMeshData {
  /** Positions au repos (copie de `positions`, jamais modifiée). */
  readonly rest: Float32Array;
  /** Hauteur relative de chaque sommet, dans [0, 1] (0 à la racine). */
  readonly heights: Float32Array;
  /** Phase d'ondulation de chaque sommet (phase de la plante + décalage de sa tige). */
  readonly phases: Float32Array;
}

/**
 * Maillage d'une plante dans son repère local (mètres, Y = 0 à la racine), aux couleurs
 * `colors` (fiche de son espèce, issue #968). Les dessous de la rangée enterrée sont omis,
 * comme pour les rochers.
 */
export function buildPlantMesh(
  model: PlantModel,
  seed: number,
  colors: PlantColors = DEFAULT_PLANT_COLORS,
): PlantMeshData {
  const mesh = buildVoxelMesh(model.cells, model.voxelSize, (cell, up) =>
    plantFaceColor(seed, cell, up, colors),
  );
  const count = mesh.positions.length / 3;
  const heights = new Float32Array(count);
  const phases = new Float32Array(count);
  const top = model.height * model.voxelSize;
  for (let n = 0; n < count; n++) {
    heights[n] = Math.min(1, Math.max(0, mesh.positions[3 * n + 1] / top));
    phases[n] = model.phase + STRAND_PHASE_STEP * model.cells[mesh.vertexCells[n]].strand;
  }
  return { ...mesh, rest: mesh.positions.slice(), heights, phases };
}

const offset: SwayOffset = { x: 0, z: 0 };

/**
 * Écrit dans `out` les positions de la plante au temps simulé `time` : chaque sommet est
 * déplacé de `plantSway` (repère du bac), ramené dans le repère local de la plante tournée
 * de `rotation` autour de Y (inverse de `decorToTank`). Y n'est pas modifié.
 */
export function applyPlantSway(
  data: PlantMeshData,
  amplitude: number,
  rotation: number,
  time: number,
  out: Float32Array,
): void {
  const c = Math.cos(rotation);
  const s = Math.sin(rotation);
  const { rest, heights, phases } = data;
  for (let n = 0; n < heights.length; n++) {
    const p = 3 * n;
    plantSway(heights[n], time, phases[n], amplitude, offset);
    out[p] = rest[p] + c * offset.x - s * offset.z;
    out[p + 1] = rest[p + 1];
    out[p + 2] = rest[p + 2] + s * offset.x + c * offset.z;
  }
}

/** Nombre de maillages de plante gardés en cache (`cachedPlantMesh`), toutes pousses confondues. */
export const PLANT_MESH_CACHE_LIMIT = 64;

/** Modèle et maillage au repos d'une plante, par graine, échelle, forme et pousse. */
const PLANT_MESHES = new Map<
  string,
  { readonly model: PlantModel; readonly mesh: PlantMeshData }
>();

/** Nombre de maillages de plante construits par `cachedPlantMesh` (tests). */
let plantMeshBuilds = 0;

/** Nombre de maillages de plante construits par `cachedPlantMesh` depuis le chargement (tests). */
export function plantMeshBuildCount(): number {
  return plantMeshBuilds;
}

/**
 * Modèle et maillage d'une plante de pousse `growth` (voxels entiers, issue #477) : construits
 * une fois par palier d'un voxel, puis repris du cache (au plus `PLANT_MESH_CACHE_LIMIT`
 * entrées, vidé quand il est plein). Les positions rendues sont une copie propre à l'appelant
 * (l'ondulation les réécrit) ; le reste du maillage est partagé, en lecture seule.
 */
export function cachedPlantMesh(
  seed: number,
  scale: number,
  form: PlantForm,
  growth: number,
): { readonly model: PlantModel; readonly mesh: PlantMeshData } {
  const key = `${seed}|${scale}|${form}|${growth}`;
  let hit = PLANT_MESHES.get(key);
  if (!hit) {
    const model = plantModel(seed, scale, form, growth);
    hit = { model, mesh: buildPlantMesh(model, seed) };
    plantMeshBuilds++;
    if (PLANT_MESHES.size >= PLANT_MESH_CACHE_LIMIT) {
      PLANT_MESHES.clear();
    }
    PLANT_MESHES.set(key, hit);
  }
  return { model: hit.model, mesh: { ...hit.mesh, positions: hit.mesh.rest.slice() } };
}

/**
 * Pousse prévue d'avance par les tampons d'une plante à tige affichée (issue #477) : au-delà,
 * la couche du décor doit remplacer ses tampons (nouveaux objets WebGL). Plus haut que la
 * pousse possible dans le plus haut bac réglable.
 */
export const PLANT_GROWTH_HEADROOM = 64;

/**
 * Copie de `mesh` dont les tableaux rendus (positions, normales, couleurs, normales lissées,
 * voxel de chaque sommet) ont la place de `capacity` sommets (au moins ceux de `mesh`), les
 * sommets de `mesh` en tête : une plante qui pousse réécrit ces tableaux en place au lieu d'en
 * allouer de nouveaux (`writePlantMesh`). Hauteurs, phases et repos gardent la taille de `mesh`.
 */
export function paddedPlantMesh(mesh: PlantMeshData, capacity: number): PlantMeshData {
  const size = Math.max(capacity, mesh.positions.length / 3);
  const out: PlantMeshData = {
    ...mesh,
    positions: new Float32Array(3 * size),
    normals: new Float32Array(3 * size),
    colors: new Float32Array(3 * size),
    smoothNormals: new Float32Array(3 * size),
    vertexCells: new Uint32Array(size),
  };
  writePlantMesh(mesh, out);
  return out;
}

/**
 * Écrit les sommets de `mesh` en tête des tableaux de `target` (positions au repos) ; renvoie
 * faux, sans rien écrire, s'ils n'y tiennent pas.
 */
export function writePlantMesh(mesh: PlantMeshData, target: PlantMeshData): boolean {
  if (mesh.positions.length > target.positions.length) {
    return false;
  }
  target.positions.set(mesh.rest);
  target.normals.set(mesh.normals);
  target.colors.set(mesh.colors);
  target.smoothNormals.set(mesh.smoothNormals);
  target.vertexCells.set(mesh.vertexCells);
  return true;
}

/** Nombre de sommets prévus pour une plante à tige affichée (`PLANT_GROWTH_HEADROOM`). */
export function plantVertexCapacity(seed: number, scale: number, form: PlantForm): number {
  const grown = cachedPlantMesh(seed, scale, form, PLANT_GROWTH_HEADROOM).mesh;
  return grown.rest.length / 3;
}
