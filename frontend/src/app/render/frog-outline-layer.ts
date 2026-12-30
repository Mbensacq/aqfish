import { BufferAttribute, BufferGeometry, Group, InstancedMesh, Vector2 } from 'three';

import { createOutlineMaterial } from './decor-layer';
import { FISH_RENDER_ORDER, type FishLayer } from './fish-layer';
import { smoothNormals } from './rock-model';

/**
 * Ordre de rendu du contour : après le décor, juste avant les sonneurs, qui le recouvrent. Sans
 * écriture de profondeur, il ne reste que hors de la silhouette ; sinon la coque des cuisses et
 * de la tête mordait sur le dos et cachait les taches et le ventre rouge.
 */
export const FROG_OUTLINE_RENDER_ORDER = FISH_RENDER_ORDER - 0.05;

/** Coque de contour d'une géométrie de poisson : mêmes positions, normales lissées. */
export function createFishHullGeometry(source: BufferGeometry): BufferGeometry {
  const position = source.getAttribute('position');
  const normals = smoothNormals(position.array, source.getAttribute('normal').array);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position.array, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  return geometry;
}

/**
 * Contour sombre d'un pixel de scène des sonneurs (issue #144, `docs/DA.md`, règle 4) : leur
 * dos vert vif se confondait avec les plantes vertes de la berge, vues de trois quarts. Même
 * coque inversée que le décor (`createOutlineMaterial`), donc même épaisseur à tout zoom ; elle
 * dépasse de la silhouette sans agrandir l'animal.
 *
 * Partage les matrices d'instance de la couche `frogs`, posées par son `update` : aucune pose
 * recalculée, vivants et corps compris. Masquée sans sonneur, elle ne dessine rien dans les
 * autres bacs.
 */
export class FrogOutlineLayer {
  readonly object = new Group();
  private readonly material = createOutlineMaterial();
  private readonly hulls: readonly InstancedMesh[];

  constructor(private readonly frogs: FishLayer) {
    this.object.name = 'contours-grenouilles';
    this.object.visible = false;
    this.material.depthWrite = false;
    this.hulls = frogs.meshes.map((mesh) => {
      const hull = new InstancedMesh(createFishHullGeometry(mesh.geometry), this.material, 0);
      hull.instanceMatrix = mesh.instanceMatrix;
      hull.name = `${mesh.name}-contour`;
      hull.frustumCulled = false;
      hull.renderOrder = FROG_OUTLINE_RENDER_ORDER;
      this.object.add(hull);
      return hull;
    });
  }

  /** Suit le nombre de sonneurs affichés ; à appeler après `FishLayer.update`. */
  update(): void {
    const count = this.frogs.count;
    this.object.visible = count > 0;
    for (const hull of this.hulls) {
      hull.count = count;
    }
  }

  /** Résolution de la surface de rendu, en pixels (épaisseur constante du contour). */
  setResolution(width: number, height: number): void {
    (this.material.uniforms['uResolution'].value as Vector2).set(
      Math.max(1, width),
      Math.max(1, height),
    );
  }

  dispose(): void {
    this.object.removeFromParent();
    for (const hull of this.hulls) {
      hull.geometry.dispose();
      hull.dispose();
    }
    this.material.dispose();
  }
}
