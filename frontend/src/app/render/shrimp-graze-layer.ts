import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from 'three';

import { bodyScale } from '../sim/fish-growth';
import { grazePose, type GrazePose } from '../sim/shrimp-grazing';
import { CERISE } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import { CERISE_FISH, voxelSize } from './fish-model';
import { FISH_RENDER_ORDER } from './fish-layer';

/** Crevettes en broutage affichées en même temps, au plus. */
export const SHRIMP_GRAZE_CAPACITY = 24;
/** Pattes avant dessinées par crevette (gauche, droite). */
const LEGS = 2;

/** Taille d'un voxel du modèle de la crevette cerise (`render/fish-model.ts`). */
const VOXEL = voxelSize(CERISE, CERISE_FISH);
/** Colonnes et rangées du gabarit de profil, pour placer les pattes sous la tête. */
const COLUMNS = CERISE_FISH.body[0].length;
const ROWS = CERISE_FISH.body.length;
/** Écart de chaque patte au plan médian, en voxels (une de chaque côté de la tête). */
const LEG_SIDE_OFFSET = 1;

/** Centre de la colonne `c` du gabarit, en mètres sur l'axe du corps (+X : tête). */
function columnX(c: number): number {
  return (c + 0.5 - COLUMNS / 2) * VOXEL.x;
}

/** Centre de la rangée `r` du gabarit (0 : en haut), en mètres. */
function rowY(r: number): number {
  return (ROWS / 2 - r - 0.5) * VOXEL.y;
}

/** Position et taille d'une patte dans le repère du corps (modèle orienté vers +X). */
export interface LegPlacement {
  readonly x: number;
  readonly y: number;
  /** Hauteur, en mètres. */
  readonly height: number;
}

/**
 * Patte **posée** : trois voxels de haut devant la tête, sous les antennes, de la bouche
 * jusqu'au sol, là où la crevette gratte le dépôt (essai du cycle 535 : sous l'œil et sur deux
 * voxels, la tête la cachait dans les captures).
 */
export const LEG_DOWN: LegPlacement = Object.freeze({
  x: columnX(COLUMNS - 1),
  y: rowY(ROWS - 2),
  height: 3 * VOXEL.y,
});

/**
 * Patte **à la bouche** : deux voxels levés un demi-voxel plus en avant, à hauteur de l'œil et
 * des antennes, au-dessus de la patte posée sans la chevaucher (#1374 : levée d'un seul voxel à
 * hauteur de la bouche, le geste ne faisait qu'un ou deux pixels en vue de face).
 */
export const LEG_UP: LegPlacement = Object.freeze({
  x: columnX(COLUMNS - 0.5),
  y: rowY(1.5),
  height: 2 * VOXEL.y,
});

/** Pattes avant dans la pose `pose` : posées au sol (0) ou portées à la bouche (1). */
export function legPlacement(pose: GrazePose): LegPlacement {
  return pose === 0 ? LEG_DOWN : LEG_UP;
}

/** Cube de côté 1 sans index, normales ni coordonnées de texture (un seul tampon WebGL). */
function legGeometry(): BufferGeometry {
  const indexed = new BoxGeometry(1, 1, 1);
  const geometry = indexed.toNonIndexed();
  indexed.dispose();
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  return geometry;
}

/**
 * Pattes avant des crevettes cerises qui broutent (issue #1365, `sim/shrimp-grazing.ts`) :
 * pendant la pause de broutage, deux pattes d'un voxel de large, couleur plate des pattes du
 * modèle, sous la tête, de part et d'autre ; elles grattent le sol puis sont portées à la
 * bouche, tour à tour, au temps simulé (contrat de capture). Un maillage instancié alloué une
 * fois et toujours tracé (zéro instance sans broutage). Avec « Réduire les mouvements », aucune
 * patte : les images sont celles d'avant.
 */
export class ShrimpGrazeLayer {
  readonly object = new Group();
  private readonly geometry = legGeometry();
  private readonly material: MeshBasicMaterial;
  private readonly mesh: InstancedMesh;
  private readonly baseColor = new Color(CERISE.colors.fin);
  private readonly body = new Matrix4();
  private readonly leg = new Matrix4();
  private readonly euler = new Euler();
  private readonly rotation = new Quaternion();
  private readonly position = new Vector3();
  private readonly scale = new Vector3();
  private enabled = true;

  constructor() {
    this.object.name = 'broutage-crevettes';
    // Comme les poissons : couleur plate, après l'eau et le verre (file des transparents).
    this.material = new MeshBasicMaterial({ color: this.baseColor, transparent: true });
    this.mesh = new InstancedMesh(this.geometry, this.material, SHRIMP_GRAZE_CAPACITY * LEGS);
    this.mesh.name = 'broutage-crevettes-pattes';
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = FISH_RENDER_ORDER;
    this.object.add(this.mesh);
  }

  /** Affiche les pattes (`true`, par défaut) ou les coupe (« Réduire les mouvements »). */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.mesh.count = 0;
    }
  }

  /** Pose les pattes des crevettes de `fishes` qui broutent au temps simulé `time`. */
  update(fishes: readonly Fish[], seed: number, time: number): void {
    let shrimps = 0;
    if (this.enabled) {
      for (let i = 0; i < fishes.length && shrimps < SHRIMP_GRAZE_CAPACITY; i++) {
        const pose = grazePose(fishes[i], seed, time);
        if (pose !== null) {
          this.place(shrimps++, fishes[i], pose, time);
        }
      }
    }
    if (shrimps === 0 && this.mesh.count === 0) {
      return;
    }
    this.mesh.count = shrimps * LEGS;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Pose les deux pattes de `fish` (instance `slot`), orientées comme son corps. */
  private place(slot: number, fish: Fish, pose: GrazePose, time: number): void {
    // Même orientation que le corps (`FishLayer.orient`, sans ondulation : la crevette est
    // presque arrêtée), même échelle de croissance.
    this.euler.set(0, -fish.yaw, fish.pitch);
    this.rotation.setFromEuler(this.euler);
    this.position.set(fish.x, fish.y, fish.z);
    this.scale.setScalar(bodyScale(fish, time));
    this.body.compose(this.position, this.rotation, this.scale);
    const at = legPlacement(pose);
    for (let k = 0; k < LEGS; k++) {
      const side = k === 0 ? -1 : 1;
      this.leg.makeScale(VOXEL.x, at.height, VOXEL.z);
      this.leg.setPosition(at.x, at.y, side * LEG_SIDE_OFFSET * VOXEL.z);
      this.leg.premultiply(this.body);
      this.mesh.setMatrixAt(slot * LEGS + k, this.leg);
    }
  }

  /** Nombre de pattes affichées (tests). */
  get count(): number {
    return this.mesh.count;
  }

  /** Luminosité des couleurs plates (`render/night-shade.ts`) ; 1 : couleur d'origine. */
  setBrightness(factor: number): void {
    if (Number.isFinite(factor) && factor >= 0) {
      this.material.color.copy(this.baseColor).multiplyScalar(factor);
    }
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.mesh.dispose();
  }
}
