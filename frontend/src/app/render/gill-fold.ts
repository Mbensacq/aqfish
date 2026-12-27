import {
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  type BufferAttribute,
  type BufferGeometry,
  Float32BufferAttribute,
  type MeshBasicMaterial,
} from 'three';

import { suctionPose } from '../sim/axolotl-suction';
import { SUCTION_FEEDERS } from '../sim/feeding-constants';
import type { SpeciesDefinition, SpeciesVariant } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import { SILHOUETTES, voxelSize } from './fish-model';
import type { BehaviorFrame } from './fish-pose';

/**
 * Branchies plaquées de l'axolotl qui aspire une pastille (issue #1395, `suctionPose`) : leurs
 * voxels, les seuls de la couleur d'accent, se rabattent contre le corps et vers l'arrière, dans
 * le shader de sommets. Réservé aux espèces de `SUCTION_FEEDERS` : le shader des autres poissons
 * ne change pas, et une branchie déployée (`fold` nul) garde sa place exacte.
 */

/** Attribut de sommet : 1 pour un voxel de branchie, 0 ailleurs. */
export const GILL_ATTRIBUTE = 'aqfishGill';
/** Attribut d'instance : plaquage des branchies, dans [0, 1]. */
export const GILL_FOLD_ATTRIBUTE = 'aqfishGillFold';

/** Demi-épaisseur du corps à la base des branchies, en voxels (`AXOLOTL_FISH`). */
const FLANK_VOXELS = 2;
/** Part de l'écart au flanc et à l'axe du corps qui reste, branchies plaquées. */
const FOLDED_SPREAD = 0.25;
const FOLDED_HEIGHT = 0.5;

const BEGIN_VERTEX = '#include <begin_vertex>';

/** Marques de branchie des sommets de `geometry` : ceux de la couleur `accent` (0 sinon). */
function gillMarks(geometry: BufferGeometry, accent: string | null): BufferAttribute {
  const colors = geometry.getAttribute('color');
  const marks = new Float32BufferAttribute(new Float32Array(colors.count), 1);
  if (accent !== null) {
    const c = new Color(accent);
    for (let i = 0; i < colors.count; i++) {
      const gap = Math.hypot(colors.getX(i) - c.r, colors.getY(i) - c.g, colors.getZ(i) - c.b);
      marks.setX(i, gap < 1e-4 ? 1 : 0);
    }
  }
  return marks;
}

/**
 * Ajoute le plaquage au shader de sommets ; `voxel` : taille d'un voxel du modèle.
 * @throws Error si le shader n'a pas le point d'insertion attendu.
 */
export function withGillFold(
  vertexShader: string,
  voxel: { readonly x: number; readonly z: number },
): string {
  if (!vertexShader.includes(BEGIN_VERTEX)) {
    throw new Error(`Shader de poissons sans ${BEGIN_VERTEX}`);
  }
  const flank = (FLANK_VOXELS * voxel.z).toFixed(6);
  return `attribute float ${GILL_ATTRIBUTE};
attribute float ${GILL_FOLD_ATTRIBUTE};
${vertexShader.replace(
  BEGIN_VERTEX,
  `${BEGIN_VERTEX}
	if ( ${GILL_ATTRIBUTE} * ${GILL_FOLD_ATTRIBUTE} > 0.0 ) {
		vec3 aqfishFolded = vec3( transformed.x - ${voxel.x.toFixed(6)}, transformed.y * ${FOLDED_HEIGHT.toFixed(2)}, sign( transformed.z ) * ( ${flank} + ( abs( transformed.z ) - ${flank} ) * ${FOLDED_SPREAD.toFixed(2)} ) );
		transformed = mix( transformed, aqfishFolded, ${GILL_FOLD_ATTRIBUTE} );
	}`,
)}`;
}

/** Plaquage des branchies d'une couche de poissons : un tampon d'instance et le shader. */
export class GillFold {
  private readonly folds: InstancedBufferAttribute;

  private constructor(capacity: number) {
    this.folds = new InstancedBufferAttribute(new Float32Array(capacity), 1);
    this.folds.setUsage(DynamicDrawUsage);
  }

  /**
   * Prépare les géométries `body` et `tail` et le `material` d'une couche de `species` ; `null`,
   * sans rien toucher, pour une espèce qui n'aspire pas. À appeler une fois le matériau réglé :
   * son `onBeforeCompile` est prolongé, avec une clé de programme à part.
   */
  static attach(
    species: SpeciesDefinition,
    variant: SpeciesVariant,
    parts: { readonly body: BufferGeometry; readonly tail: BufferGeometry },
    material: MeshBasicMaterial,
    capacity: number,
  ): GillFold | null {
    if (!SUCTION_FEEDERS.has(species.id)) {
      return null;
    }
    const fold = new GillFold(capacity);
    parts.body.setAttribute(GILL_ATTRIBUTE, gillMarks(parts.body, variant.colors.accent));
    parts.tail.setAttribute(GILL_ATTRIBUTE, gillMarks(parts.tail, null));
    parts.body.setAttribute(GILL_FOLD_ATTRIBUTE, fold.folds);
    parts.tail.setAttribute(GILL_FOLD_ATTRIBUTE, fold.folds);
    const voxel = voxelSize(species, SILHOUETTES[variant.silhouette], variant.scale);
    const compile = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer);
      shader.vertexShader = withGillFold(shader.vertexShader, voxel);
    };
    material.customProgramCacheKey = () => `branchies-${species.id}-${variant.id}`;
    return fold;
  }

  /** Branchies de `fish`, instance `index` ; déployées sans `behavior` ou mouvements réduits. */
  pose(index: number, fish: Fish, behavior: BehaviorFrame | null): void {
    const fold = behavior === null ? 0 : suctionPose(fish, behavior.time) * behavior.motion;
    this.folds.setX(index, fold);
  }

  /** Envoie les plaquages posés depuis la dernière image. */
  commit(): void {
    this.folds.needsUpdate = true;
  }

  /** Plaquage de l'instance `index` (tests). */
  at(index: number): number {
    return this.folds.getX(index);
  }
}
