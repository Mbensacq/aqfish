import {
  BoxGeometry,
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

import { bodyScale } from '../sim/fish-growth';
import { SPECIES, speciesVariantIndex, speciesVariants } from '../sim/species';
import { SURFACE_GAPERS, surfaceGape } from '../sim/surface-gape';
import type { Fish } from '../sim/swimmer';
import { FISH_RENDER_ORDER } from './fish-layer';
import { SILHOUETTES, voxelSize, type FishTemplate } from './fish-model';
import {
  FishOrientation,
  interpolateFishPose,
  type BehaviorFrame,
  type FishPose,
} from './fish-pose';

/** Bouches ouvertes affichées en même temps, au plus (autant que de ronds à la surface). */
export const SURFACE_GAPE_CAPACITY = 8;

/** Couleur de l'intérieur de la bouche : celle de l'œil des poissons de bassin. */
const MOUTH_COLOR = SPECIES.koi.colors.eye;

/** Bouche dans le repère du corps (modèle orienté vers +X), en mètres. */
export interface MouthPlacement {
  /** Centre : bord avant du museau (la bouche dépasse d'un demi-voxel). */
  readonly x: number;
  /** Centre : rangée la plus basse de la colonne de tête. */
  readonly y: number;
  /** Taille d'un voxel du modèle. */
  readonly voxel: { readonly x: number; readonly y: number; readonly z: number };
  /** Épaisseur de la colonne de tête, en voxels (`bodyColumnDepths`). */
  readonly depth: number;
}

/**
 * Bouche du gabarit `template` d'une espèce longue de `bodyLength` × `scale` : au bord avant
 * de la colonne de tête, à hauteur de sa rangée pleine la plus basse.
 */
export function mouthPlacement(
  template: FishTemplate,
  species: keyof typeof SPECIES,
  scale = 1,
): MouthPlacement {
  const voxel = voxelSize(SPECIES[species], template, scale);
  const rows = template.body.length;
  const columns = template.body[0].length;
  let low = 0;
  for (let r = 0; r < rows; r++) {
    if (template.body[r][columns - 1] !== '.') {
      low = r;
    }
  }
  const depths = template.bodyColumnDepths;
  return {
    x: (columns / 2) * voxel.x,
    y: (rows / 2 - low - 0.5) * voxel.y,
    voxel,
    depth: depths === undefined ? template.bodyDepth : depths[depths.length - 1],
  };
}

/** Cube de côté 1 sans index, normales ni coordonnées de texture (un seul tampon WebGL). */
function mouthGeometry(): BufferGeometry {
  const indexed = new BoxGeometry(1, 1, 1);
  const geometry = indexed.toNonIndexed();
  indexed.dispose();
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  return geometry;
}

/**
 * Bouches ouvertes des koïs et poissons rouges qui gobent un granulé à flot (issue #1366,
 * `sim/surface-gape.ts`) : un bloc sombre au bout du museau, de la largeur de la tête, qui
 * s'ouvre puis se referme en 0,3 s simulée pendant que le rond de la gobée s'élargit, museau
 * relevé comme le corps (`gapeNod`, `render/fish-layer.ts`) ; contrat de capture : temps
 * simulé seulement. Un maillage instancié alloué une fois et toujours tracé
 * (zéro instance sans gobée). Avec « Réduire les mouvements », aucune bouche, comme les ronds.
 */
export class SurfaceGapeLayer {
  readonly object = new Group();
  private readonly geometry = mouthGeometry();
  private readonly material: MeshBasicMaterial;
  private readonly mesh: InstancedMesh;
  private readonly baseColor = new Color(MOUTH_COLOR);
  private readonly body = new Matrix4();
  private readonly mouth = new Matrix4();
  /** Même orientation que le corps (pose interpolée, ondulation, gestes ; #1376). */
  private readonly orientation = new FishOrientation();
  private readonly pose: FishPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, phase: 0 };
  private readonly rotation = new Quaternion();
  private readonly position = new Vector3();
  private readonly scale = new Vector3();
  private enabled = true;

  /** `surfaceY` : altitude de la surface de l'eau, en mètres. */
  constructor(readonly surfaceY: number) {
    this.object.name = 'bouches-surface';
    // Comme les poissons : couleur plate, après l'eau et le verre (file des transparents).
    this.material = new MeshBasicMaterial({ color: this.baseColor, transparent: true });
    this.mesh = new InstancedMesh(this.geometry, this.material, SURFACE_GAPE_CAPACITY);
    this.mesh.name = 'bouches-surface-poissons';
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = FISH_RENDER_ORDER;
    this.object.add(this.mesh);
  }

  /** Affiche les bouches (`true`, par défaut) ou les coupe (« Réduire les mouvements »). */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.mesh.count = 0;
    }
  }

  /**
   * Pose la bouche de chaque poisson de `fishes` qui gobe à la surface, d'après les ronds de
   * `frame` (`seed` : graine du monde, pour la robe et donc le gabarit), à la pose interpolée
   * avec `alpha` ∈ [0, 1] comme le corps (`FishLayer.update`) ; sans `frame`, aucune.
   */
  update(fishes: readonly Fish[], alpha: number, seed: number, frame: BehaviorFrame | null): void {
    let shown = 0;
    this.orientation.fishes = fishes;
    const ripples = frame?.surfaceRipples;
    if (this.enabled && frame !== null && ripples !== undefined && ripples.length > 0) {
      for (let i = 0; i < fishes.length && shown < SURFACE_GAPE_CAPACITY; i++) {
        const fish = fishes[i];
        const gape = SURFACE_GAPERS.has(fish.species)
          ? surfaceGape(fish, fishes, ripples, frame.time, this.surfaceY)
          : 0;
        if (gape > 0) {
          interpolateFishPose(fish, alpha, this.pose);
          this.place(shown++, fish, gape, seed, frame);
        }
      }
    }
    if (shown === 0 && this.mesh.count === 0) {
      return;
    }
    this.mesh.count = shown;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Pose la bouche de `fish` (instance `slot`), ouverte de `gape` ∈ ]0, 1], à sa pose
   * interpolée `this.pose`.
   */
  private place(slot: number, fish: Fish, gape: number, seed: number, frame: BehaviorFrame): void {
    const def = SPECIES[fish.species];
    const variant = speciesVariants(def)[speciesVariantIndex(def, fish.id, seed)];
    const at = mouthPlacement(SILHOUETTES[variant.silhouette], fish.species, variant.scale);
    // Même pose que le corps (`FishLayer.update`) : interpolée, ondulation, museau relevé par
    // la gobée, même croissance.
    const pose = this.pose;
    this.rotation.setFromEuler(this.orientation.orient(fish, pose, seed, frame, def));
    this.position.set(pose.x, pose.y, pose.z);
    this.scale.setScalar(bodyScale(fish, frame.time));
    this.body.compose(this.position, this.rotation, this.scale);
    // Ouverte : un voxel de long, de haut un à deux voxels selon l'ouverture, toute la tête.
    this.mouth.makeScale(at.voxel.x, at.voxel.y * (1 + gape), at.voxel.z * at.depth);
    this.mouth.setPosition(at.x, at.y, 0);
    this.mouth.premultiply(this.body);
    this.mesh.setMatrixAt(slot, this.mouth);
  }

  /** Nombre de bouches affichées (tests). */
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
