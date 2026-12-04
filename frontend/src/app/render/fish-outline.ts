import {
  BackSide,
  type BufferGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
} from 'three';

import { PALETTE } from './palette';

/**
 * Couleur du contour de l'animal suivi (#919) : le jaune des repères d'alerte (ADR 0115), loin
 * de l'eau et des plantes, qui se lit sur l'eau sombre comme sur le sable.
 */
export const FOLLOW_OUTLINE_COLOR = PALETTE.poissonJaune;

/**
 * Agrandissement de la coque du contour par rapport à l'animal : un néon ne fait que 2 à 4
 * pixels de scène de haut, la coque doit dépasser d'au moins un pixel de chaque côté.
 */
export const FOLLOW_OUTLINE_SCALE = 1.45;

/**
 * Contour d'un animal (issue #919, suivi de la caméra #893) par coque inversée : les faces
 * arrière du corps et de la queue, agrandies de `FOLLOW_OUTLINE_SCALE`, en aplat jaune ; le
 * poisson dessiné par-dessus n'en laisse voir qu'un liseré. Partage les géométries de sa
 * couche de poissons (il ne les libère pas). Aucun mouvement propre : la coque suit les
 * matrices de l'animal, « Réduire les mouvements » n'a rien à retirer.
 */
export class FishOutline {
  readonly object = new Object3D();
  private readonly body: InstancedMesh;
  private readonly tail: InstancedMesh;
  /**
   * `transparent: true` à opacité pleine (#991), comme le matériau des poissons (`FishLayer`) :
   * Three.js dessine toute la file des objets opaques avant celle des transparents, et
   * `renderOrder` ne trie qu'à l'intérieur d'une file. Opaque, la coque passerait avant l'eau et
   * le verre, dont la teinte la recouvrirait (le jaune virerait à la quantification), et avant
   * les feuilles de nénuphar qu'elle doit suivre ; dans la file des transparents, elle garde le
   * rang des poissons. Rien n'est fondu : l'opacité reste 1.
   */
  private readonly material = new MeshBasicMaterial({
    color: new Color(FOLLOW_OUTLINE_COLOR),
    side: BackSide,
    transparent: true,
    opacity: 1,
  });
  private readonly grow = new Matrix4().makeScale(
    FOLLOW_OUTLINE_SCALE,
    FOLLOW_OUTLINE_SCALE,
    FOLLOW_OUTLINE_SCALE,
  );
  private readonly matrix = new Matrix4();

  /**
   * @param renderOrder celui des poissons (`FISH_RENDER_ORDER`) : la coque passe au même rang
   * qu'eux, sous les feuilles de nénuphar (#115) ; le test de profondeur ne laisse voir que son
   * bord, quel que soit l'ordre de dessin entre elle et le poisson.
   */
  constructor(bodyGeometry: BufferGeometry, tailGeometry: BufferGeometry, renderOrder: number) {
    this.body = this.mesh(bodyGeometry, renderOrder);
    this.tail = this.mesh(tailGeometry, renderOrder);
    this.object.name = 'contour-suivi';
  }

  private mesh(geometry: BufferGeometry, renderOrder: number): InstancedMesh {
    const mesh = new InstancedMesh(geometry, this.material, 1);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.renderOrder = renderOrder;
    this.object.add(mesh);
    return mesh;
  }

  /** Masque le contour (aucun animal désigné à cette image). */
  hide(): void {
    this.body.count = 0;
    this.tail.count = 0;
  }

  /** Pose le contour sur l'animal dont le corps et la queue ont ces matrices. */
  place(bodyMatrix: Matrix4, tailMatrix: Matrix4): void {
    this.body.setMatrixAt(0, this.matrix.multiplyMatrices(bodyMatrix, this.grow));
    this.tail.setMatrixAt(0, this.matrix.multiplyMatrices(tailMatrix, this.grow));
    this.body.count = 1;
    this.tail.count = 1;
    this.body.instanceMatrix.needsUpdate = true;
    this.tail.instanceMatrix.needsUpdate = true;
  }

  /** Vrai si le contour est posé (tests). */
  get shown(): boolean {
    return this.body.count > 0;
  }

  /** Lit la matrice du contour du corps (tests). */
  bodyMatrix(out: Matrix4): Matrix4 {
    this.body.getMatrixAt(0, out);
    return out;
  }

  /** Libère les maillages et le matériau ; les géométries restent à leur couche. */
  dispose(): void {
    this.body.dispose();
    this.tail.dispose();
    this.material.dispose();
  }
}
