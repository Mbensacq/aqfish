import {
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from 'three';

import { NEST_BUBBLES, NEST_RADIUS, nestBubbleCount, type BubbleNest } from '../sim/bubble-nest';
import type { Box3 } from '../sim/tank';
import type { SceneLayer } from './effect-layer';
import { PALETTE } from './palette';

/**
 * Nid de bulles du gourami (issue #907, ADR 0199) : un petit radeau de bulles à la surface,
 * dessiné comme `NEST_BUBBLES` voxels clairs serrés en spirale (angle d'or) dans un disque de
 * `NEST_RADIUS`, chacun entouré d'un liseré d'un pixel (DA, règle 4). Les bulles apparaissent
 * une à une pendant la construction (`nestBubbleCount`), du centre vers le bord, et
 * disparaissent dans l'ordre inverse quand le nid abandonné se défait. Dessiné après l'eau
 * (file des transparents, opacité pleine), comme les exuvies. Un maillage instancié alloué une
 * fois ; sans nid, la couche est masquée et ne pose rien : images inchangées, à l'octet près.
 */

/** Côté d'une bulle, en mètres (trois tailles, du centre vers le bord). */
export const NEST_BUBBLE_SIZES = [0.02, 0.016, 0.012] as const;
/** Épaisseur aplatie d'une bulle, en fraction de son côté : le radeau flotte à plat. */
export const NEST_BUBBLE_FLATNESS = 0.6;
/** Épaisseur du liseré, en mètres (environ un pixel de scène). */
export const NEST_OUTLINE = 0.006;
/** Couleur des bulles : le crème clair de la palette, l'écume. */
export const NEST_COLOR = PALETTE.koiBlanc;
/** Couleur des bulles d'un nid abandonné, qui se défait : l'eau très claire. */
export const NEST_FADED_COLOR = PALETTE.eauTresClaire;
/** Couleur du liseré : l'eau claire, plus douce que le noir sur la surface. */
export const NEST_OUTLINE_COLOR = PALETTE.eauClaire;
/** Ordres de rendu : après l'eau et le verre, liseré puis cœur (comme les exuvies). */
export const NEST_OUTLINE_RENDER_ORDER = 2.3;
export const NEST_CORE_RENDER_ORDER = 2.4;

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Décalage horizontal de la bulle `i` par rapport au centre du nid, en mètres. */
export function nestBubbleOffset(i: number): { readonly dx: number; readonly dz: number } {
  const r = NEST_RADIUS * Math.sqrt((i + 0.5) / NEST_BUBBLES);
  const angle = i * GOLDEN_ANGLE;
  return { dx: r * Math.cos(angle), dz: r * Math.sin(angle) };
}

/** Côté de la bulle `i` : les plus grosses au centre. */
export function nestBubbleSize(i: number): number {
  const ring = Math.min(
    NEST_BUBBLE_SIZES.length - 1,
    Math.floor((i * NEST_BUBBLE_SIZES.length) / NEST_BUBBLES),
  );
  return NEST_BUBBLE_SIZES[ring];
}

/** Décalages et côtés des bulles, calculés une fois (#958) : `update` n'en recalcule aucun. */
const OFFSETS_X = Float64Array.from({ length: NEST_BUBBLES }, (_, i) => nestBubbleOffset(i).dx);
const OFFSETS_Z = Float64Array.from({ length: NEST_BUBBLES }, (_, i) => nestBubbleOffset(i).dz);
const SIZES = Float64Array.from({ length: NEST_BUBBLES }, (_, i) => nestBubbleSize(i));

export class BubbleNestLayer implements SceneLayer {
  private readonly geometry = new BoxGeometry(1, 1, 1);
  private readonly material = new MeshBasicMaterial({ color: NEST_COLOR, transparent: true });
  private readonly outlineMaterial = new MeshBasicMaterial({
    color: NEST_OUTLINE_COLOR,
    depthWrite: false,
    transparent: true,
  });
  readonly mesh = new InstancedMesh(this.geometry, this.material, NEST_BUBBLES);
  readonly outline = new InstancedMesh(this.geometry, this.outlineMaterial, NEST_BUBBLES);
  readonly object = new Group();
  private readonly fresh = new Color(NEST_COLOR);
  private readonly faded = new Color(NEST_FADED_COLOR);
  private readonly baseOutline = new Color(NEST_OUTLINE_COLOR);
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly scale = new Vector3();
  private brightnessFactor = 1;
  private faint = false;
  /** Nid posé à la dernière image (nombre de bulles et centre) : rien à reposer s'il est inchangé. */
  private placedX = Number.NaN;
  private placedZ = Number.NaN;

  /** `water` : volume d'eau, dont la surface (`maxY`) porte le nid. */
  constructor(private readonly water: Box3) {
    this.object.name = 'nid-de-bulles';
    this.mesh.name = 'nid-de-bulles-cœur';
    this.outline.name = 'nid-de-bulles-liseré';
    for (const mesh of [this.mesh, this.outline]) {
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.count = 0;
      mesh.frustumCulled = false;
    }
    this.outline.renderOrder = NEST_OUTLINE_RENDER_ORDER;
    this.mesh.renderOrder = NEST_CORE_RENDER_ORDER;
    this.object.add(this.outline, this.mesh);
    this.object.visible = false;
  }

  /**
   * Pose le nid du monde au temps `time`, sans allocation ; masque la couche sans nid. Les
   * matrices ne sont reposées que si le nombre de bulles ou le centre changent, les couleurs
   * que si la phase change (#958).
   */
  update(nest: BubbleNest | undefined, time: number): void {
    const count = nestBubbleCount(nest, time);
    if (count === 0 || nest === undefined) {
      if (this.mesh.count !== 0) {
        this.mesh.count = 0;
        this.outline.count = 0;
        this.object.visible = false;
      }
      return;
    }
    if (count !== this.mesh.count || nest.x !== this.placedX || nest.z !== this.placedZ) {
      this.placeAll(nest, count);
    }
    const faint = nest.phase === 'abandonne';
    if (faint !== this.faint) {
      this.faint = faint;
      this.applyColors();
    }
    this.object.visible = true;
  }

  private placeAll(nest: BubbleNest, count: number): void {
    for (let i = 0; i < count; i++) {
      this.place(i, nest);
    }
    this.mesh.count = count;
    this.outline.count = count;
    this.placedX = nest.x;
    this.placedZ = nest.z;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.outline.instanceMatrix.needsUpdate = true;
  }

  private place(i: number, nest: BubbleNest): void {
    const size = SIZES[i];
    const height = size * NEST_BUBBLE_FLATNESS;
    // Posée sur la surface : moitié dans l'eau, moitié au-dessus.
    this.position.set(nest.x + OFFSETS_X[i], this.water.maxY, nest.z + OFFSETS_Z[i]);
    this.scale.set(size, height, size);
    this.matrix.compose(this.position, this.rotation, this.scale);
    this.mesh.setMatrixAt(i, this.matrix);
    this.scale.set(size + NEST_OUTLINE, height + NEST_OUTLINE, size + NEST_OUTLINE);
    this.matrix.compose(this.position, this.rotation, this.scale);
    this.outline.setMatrixAt(i, this.matrix);
  }

  /** Nombre de bulles affichées (tests). */
  get count(): number {
    return this.mesh.count;
  }

  /** Luminosité des couleurs plates (`render/night-shade.ts`) ; 1 : couleurs d'origine. */
  setBrightness(factor: number): void {
    if (!Number.isFinite(factor) || factor < 0 || factor === this.brightnessFactor) {
      return;
    }
    this.brightnessFactor = factor;
    this.applyColors();
  }

  private applyColors(): void {
    this.material.color
      .copy(this.faint ? this.faded : this.fresh)
      .multiplyScalar(this.brightnessFactor);
    this.outlineMaterial.color.copy(this.baseOutline).multiplyScalar(this.brightnessFactor);
  }

  /** Luminosité appliquée (tests). */
  get brightness(): number {
    return this.brightnessFactor;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.outlineMaterial.dispose();
    this.mesh.dispose();
    this.outline.dispose();
  }
}
