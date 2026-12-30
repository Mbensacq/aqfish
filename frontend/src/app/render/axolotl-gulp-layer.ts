import {
  type BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
} from 'three';

import { AIR_GULP_WALKERS, gillBubbleRise, gulpMouth } from '../sim/axolotl-gulp';
import { suctionPose } from '../sim/axolotl-suction';
import { bodyScale } from '../sim/fish-growth';
import { SPECIES, speciesVariantIndex, speciesVariants } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import { bareCube } from './bare-geometry';
import { BUBBLE_COLOR } from './bubble-layer';
import { FISH_RENDER_ORDER } from './fish-layer';
import { SILHOUETTES } from './fish-model';
import {
  FishOrientation,
  interpolateFishPose,
  type BehaviorFrame,
  type FishPose,
} from './fish-pose';
import { mouthPlacement, type MouthPlacement } from './surface-gape-layer';

/** Axolotls et tritons qui gobent (air ou pastille) en même temps, au plus. */
export const AXOLOTL_GULP_CAPACITY = 4;

/** Intérieur de la bouche : l'œil de l'axolotl (sombre), couleur aussi de la tête du triton. */
const MOUTH_COLOR = SPECIES.axolotl.colors.eye;

/** Position des branchies le long du corps, en part de la demi-longueur du modèle (vers +X). */
const GILL_FORWARD = 0.45;

/** Maillage instancié d'une couleur plate, tracé avec les poissons. */
function flatMesh(
  geometry: BufferGeometry,
  material: MeshBasicMaterial,
  name: string,
): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, AXOLOTL_GULP_CAPACITY);
  mesh.name = name;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.renderOrder = FISH_RENDER_ORDER;
  return mesh;
}

/**
 * Bouffée d'air de l'axolotl (issue #1378, `sim/axolotl-gulp.ts`) : bouche ouverte au bout du
 * museau quand il touche la surface, tête en haut ; puis, au début de la descente, une petite
 * bulle qui s'échappe des branchies et monte. Lecture seule du temps simulé et de la pose
 * (contrat de capture). Deux maillages instanciés alloués une fois et toujours tracés (zéro
 * instance hors du geste). Le triton qui monte respirer (#1393, `sim/newt-breath.ts`) ouvre la
 * bouche de même, sans bulle. L'axolotl qui aspire une pastille au fond l'ouvre aussi (#1395,
 * `sim/axolotl-suction.ts`). Avec « Réduire les mouvements », ni bouche ni bulle.
 */
export class AxolotlGulpLayer {
  readonly object = new Group();
  private readonly geometry = bareCube();
  private readonly mouthBase = new Color(MOUTH_COLOR);
  private readonly bubbleBase = new Color(BUBBLE_COLOR);
  private readonly mouthMaterial: MeshBasicMaterial;
  private readonly bubbleMaterial: MeshBasicMaterial;
  private readonly mouths: InstancedMesh;
  private readonly bubbles: InstancedMesh;
  private readonly body = new Matrix4();
  private readonly piece = new Matrix4();
  private readonly orientation = new FishOrientation();
  private readonly pose: FishPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, phase: 0 };
  private readonly rotation = new Quaternion();
  private readonly position = new Vector3();
  private readonly scale = new Vector3();
  private readonly gill = new Vector3();
  private enabled = true;
  private shownMouths = 0;
  private shownBubbles = 0;

  /** `surfaceY` : altitude de la surface de l'eau, en mètres. */
  constructor(readonly surfaceY: number) {
    this.object.name = 'bouffee-air-axolotl';
    this.mouthMaterial = new MeshBasicMaterial({ color: this.mouthBase, transparent: true });
    this.bubbleMaterial = new MeshBasicMaterial({ color: this.bubbleBase, transparent: true });
    this.mouths = flatMesh(this.geometry, this.mouthMaterial, 'bouches-axolotl');
    this.bubbles = flatMesh(this.geometry, this.bubbleMaterial, 'bulles-branchies-axolotl');
    this.object.add(this.mouths, this.bubbles);
  }

  /** Affiche le geste (`true`, par défaut) ou le coupe (« Réduire les mouvements »). */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.mouths.count = 0;
      this.bubbles.count = 0;
    }
  }

  /**
   * Pose bouches et bulles des axolotls et des tritons de `fishes` en pleine bouffée d'air, à la pose
   * interpolée avec `alpha` comme le corps ; sans `frame` (temps des gestes), aucune.
   */
  update(fishes: readonly Fish[], alpha: number, seed: number, frame: BehaviorFrame | null): void {
    this.shownMouths = 0;
    this.shownBubbles = 0;
    this.orientation.fishes = fishes;
    if (this.enabled && frame !== null) {
      for (const fish of fishes) {
        if (AIR_GULP_WALKERS.has(fish.species)) {
          this.placeFish(fish, alpha, seed, frame);
        }
      }
    }
    this.commit(this.mouths, this.shownMouths);
    this.commit(this.bubbles, this.shownBubbles);
  }

  /** Bouche et bulle de `fish`, s'il gobe l'air ou une pastille, ou vient de le faire (places restantes). */
  private placeFish(fish: Fish, alpha: number, seed: number, frame: BehaviorFrame): void {
    const half = SPECIES[fish.species].bodyLength / 2;
    const room = AXOLOTL_GULP_CAPACITY;
    const gape =
      this.shownMouths < room
        ? Math.max(
            gulpMouth(fish, seed, frame.time, this.surfaceY, half),
            suctionPose(fish, frame.time),
          )
        : 0;
    const rise =
      this.shownBubbles < room ? gillBubbleRise(fish, seed, frame.time, this.surfaceY, half) : -1;
    if (gape <= 0 && rise < 0) {
      return;
    }
    const at = this.placeBody(fish, alpha, seed, frame);
    if (gape > 0) {
      this.placeMouth(this.shownMouths++, at, gape);
    }
    if (rise >= 0) {
      this.placeBubble(this.shownBubbles++, at, rise);
    }
  }

  private commit(mesh: InstancedMesh, count: number): void {
    if (count === 0 && mesh.count === 0) {
      return;
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  }

  /** Matrice du corps de `fish` (pose interpolée, ondulation, croissance) et bouche du gabarit. */
  private placeBody(fish: Fish, alpha: number, seed: number, frame: BehaviorFrame): MouthPlacement {
    const def = SPECIES[fish.species];
    const variant = speciesVariants(def)[speciesVariantIndex(def, fish.id, seed)];
    interpolateFishPose(fish, alpha, this.pose);
    const pose = this.pose;
    this.rotation.setFromEuler(this.orientation.orient(fish, pose, seed, frame, def));
    this.position.set(pose.x, pose.y, pose.z);
    this.scale.setScalar(bodyScale(fish, frame.time));
    this.body.compose(this.position, this.rotation, this.scale);
    return mouthPlacement(SILHOUETTES[variant.silhouette], fish.species, variant.scale);
  }

  /** Bouche ouverte de `gape` ∈ ]0, 1] : un voxel de long, un à deux de haut, toute la tête. */
  private placeMouth(slot: number, at: MouthPlacement, gape: number): void {
    this.piece.makeScale(at.voxel.x, at.voxel.y * (1 + gape), at.voxel.z * at.depth);
    this.piece.setPosition(at.x, at.y, 0);
    this.piece.premultiply(this.body);
    this.mouths.setMatrixAt(slot, this.piece);
  }

  /** Bulle partie des branchies (haut de la tête) et montée de `rise` mètres, sous la surface. */
  private placeBubble(slot: number, at: MouthPlacement, rise: number): void {
    const size = 1.5 * at.voxel.x;
    this.gill.set(at.x * GILL_FORWARD, Math.abs(at.y), 0).applyMatrix4(this.body);
    const y = Math.min(this.gill.y + rise, this.surfaceY - size / 2);
    this.piece.makeScale(size, size, size);
    this.piece.setPosition(this.gill.x, y, this.gill.z);
    this.bubbles.setMatrixAt(slot, this.piece);
  }

  /** Nombre de bouches et de bulles affichées (tests). */
  get counts(): { readonly mouths: number; readonly bubbles: number } {
    return { mouths: this.mouths.count, bubbles: this.bubbles.count };
  }

  /** Luminosité des couleurs plates (`render/night-shade.ts`) ; 1 : couleur d'origine. */
  setBrightness(factor: number): void {
    if (Number.isFinite(factor) && factor >= 0) {
      this.mouthMaterial.color.copy(this.mouthBase).multiplyScalar(factor);
      this.bubbleMaterial.color.copy(this.bubbleBase).multiplyScalar(factor);
    }
  }

  dispose(): void {
    this.geometry.dispose();
    this.mouthMaterial.dispose();
    this.bubbleMaterial.dispose();
    this.mouths.dispose();
    this.bubbles.dispose();
  }
}
