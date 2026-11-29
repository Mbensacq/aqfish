import { BufferAttribute, BufferGeometry } from 'three';

import type { SpeciesDefinition, SpeciesVariant } from '../sim/species';
import {
  buildVoxelMesh,
  FRAY_ATTRIBUTE,
  SILHOUETTES,
  SPOT_ATTRIBUTE,
  voxelSize,
  type FishTemplate,
  type VoxelMeshData,
} from './fish-model';
import { rasterizeShape, type FishShape, type ShapeTemplate } from './fish-shape';
import { GUPPY_MALE_SHAPE, KOI_SHAPE, NEON_SHAPE } from './fish-shapes';
import { renderQuality } from './render-quality';

/**
 * Géométries des poissons selon la qualité du rendu (ADR 0193 et 0194) : en qualité fine, les
 * espèces qui ont une forme (`fish-shapes.ts`) sont rastérisées à finesse ×3 ; les autres, et
 * toutes en mode faible capacité, gardent leur gabarit dessiné à la main (`SILHOUETTES`).
 */

/** Finesse des silhouettes générées, en multiple des colonnes du gabarit dessiné à la main. */
export const FINE_FACTOR = 3;

/** Formes générées, par espèce et silhouette (une koï a la même forme dans toutes ses robes). */
const FINE_SHAPES: Readonly<Record<string, FishShape>> = {
  'neon/fuseau': NEON_SHAPE,
  'guppy/guppy-male': GUPPY_MALE_SHAPE,
  'koi/koi': KOI_SHAPE,
};

const fineTemplates = new Map<string, ShapeTemplate>();

/**
 * Gabarit fin de l'apparence en qualité fine, `null` sinon (mode faible capacité, ou espèce
 * sans forme). Rastérisé une fois par espèce et silhouette.
 */
export function fineTemplate(
  def: SpeciesDefinition,
  silhouette: SpeciesVariant['silhouette'],
): ShapeTemplate | null {
  if (renderQuality().fishDetail !== 'fin') {
    return null;
  }
  const key = `${def.id}/${silhouette}`;
  const shape = FINE_SHAPES[key];
  if (shape === undefined) {
    return null;
  }
  let template = fineTemplates.get(key);
  if (template === undefined) {
    const columns = SILHOUETTES[silhouette].body[0].length * FINE_FACTOR;
    template = rasterizeShape(shape, columns);
    fineTemplates.set(key, template);
  }
  return template;
}

/** Concatène deux maillages voxel (corps et nageoires fines du corps). */
function mergeMeshes(a: VoxelMeshData, b: VoxelMeshData): VoxelMeshData {
  const join = (x: Float32Array, y: Float32Array): Float32Array => {
    const out = new Float32Array(x.length + y.length);
    out.set(x);
    out.set(y, x.length);
    return out;
  };
  return {
    positions: join(a.positions, b.positions),
    normals: join(a.normals, b.normals),
    colors: join(a.colors, b.colors),
    spots: join(a.spots, b.spots),
    frays: join(a.frays, b.frays),
    quads: a.quads + b.quads,
  };
}

/** Maillage du corps : gabarit, puis nageoires du corps sur une seule couche (gabarit fin). */
function bodyMesh(
  template: FishTemplate,
  fins: readonly string[] | null,
  variant: Pick<SpeciesVariant, 'colors'>,
  size: ReturnType<typeof voxelSize>,
): VoxelMeshData {
  const body = buildVoxelMesh(
    template.body,
    template.bodyDepth,
    variant.colors,
    size,
    'center',
    template.bodyColumnDepths,
    template.paired,
  );
  if (fins === null || !fins.some((row) => /[^.]/.test(row))) {
    return body;
  }
  return mergeMeshes(body, buildVoxelMesh(fins, 1, variant.colors, size, 'center'));
}

/**
 * Géométrie Three.js du corps ou de la queue d'une apparence d'espèce (par défaut :
 * l'apparence par défaut de l'espèce, `silhouette` et `colors`), selon la qualité du rendu.
 */
export function createFishGeometry(
  def: SpeciesDefinition,
  part: 'body' | 'tail',
  variant: Pick<SpeciesVariant, 'silhouette' | 'scale' | 'colors'> = {
    silhouette: def.silhouette,
    scale: 1,
    colors: def.colors,
  },
): BufferGeometry {
  const fine = fineTemplate(def, variant.silhouette);
  const template = fine?.template ?? SILHOUETTES[variant.silhouette];
  const size = voxelSize(def, template, variant.scale);
  const data =
    part === 'body'
      ? bodyMesh(template, fine?.bodyFins ?? null, variant, size)
      : buildVoxelMesh(template.tail, template.tailDepth, variant.colors, size, 'right');
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(data.positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(data.normals, 3));
  geometry.setAttribute('color', new BufferAttribute(data.colors, 3));
  geometry.setAttribute(SPOT_ATTRIBUTE, new BufferAttribute(data.spots, 1));
  geometry.setAttribute(FRAY_ATTRIBUTE, new BufferAttribute(data.frays, 1));
  geometry.computeBoundingSphere();
  return geometry;
}
