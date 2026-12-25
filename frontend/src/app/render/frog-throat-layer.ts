import {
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
import type { Fish } from '../sim/swimmer';
import { bareCube } from './bare-geometry';
import { FISH_RENDER_ORDER } from './fish-layer';
import { SILHOUETTES, voxelSize, type FishTemplate } from './fish-model';
import {
  FishOrientation,
  interpolateFishPose,
  type BehaviorFrame,
  type FishPose,
} from './fish-pose';
import { throatBeats, throatSwell } from './frog-throat';

/** Grenouilles dont la gorge bat en même temps, au plus (`maxPopulation` de l'espèce). */
export const FROG_THROAT_CAPACITY = 4;

/** Taille de la gorge à plat et gonflée, en voxels (longueur et hauteur). */
const THROAT_REST = 0.3;
const THROAT_FULL = 1.3;
/** Largeur de la gorge, en part de l'épaisseur de la colonne du museau. */
const THROAT_WIDTH = 0.8;

/** Place de la gorge dans le repère du modèle : dans l'encoche sous le museau. */
export interface ThroatPlacement {
  /** Bord arrière de la gorge, le long du corps : l'avant de la colonne qui précède le museau. */
  readonly x: number;
  /** Haut de la gorge : le haut de la rangée du ventre sous la tête. */
  readonly top: number;
  readonly voxel: { readonly x: number; readonly y: number; readonly z: number };
  /** Épaisseur de la colonne du museau, en voxels. */
  readonly depth: number;
}

/**
 * Gorge du gabarit `template` d'une espèce longue de `bodyLength` × `scale` : sous le museau
 * (dernière colonne), à hauteur de la rangée pleine la plus basse de la colonne qui le précède.
 * Elle gonfle vers l'avant et vers le bas, hors de la silhouette : à terre, le sol est sous le
 * ventre, la gorge reste donc visible de profil.
 */
export function throatPlacement(
  template: FishTemplate,
  species: keyof typeof SPECIES,
  scale = 1,
): ThroatPlacement {
  const voxel = voxelSize(SPECIES[species], template, scale);
  const rows = template.body.length;
  const columns = template.body[0].length;
  let low = 0;
  for (let r = 0; r < rows; r++) {
    if (template.body[r][columns - 2] !== '.') {
      low = r;
    }
  }
  const depths = template.bodyColumnDepths;
  return {
    x: (columns / 2 - 1) * voxel.x,
    top: (rows / 2 - low) * voxel.y,
    voxel,
    depth: depths === undefined ? template.bodyDepth : depths[columns - 1],
  };
}

/**
 * Gorge de la grenouille qui bat au repos (issue #1379, `render/frog-throat.ts`) : un bloc du
 * rouge du ventre dans l'encoche sous le museau, qui gonfle vers l'avant et vers le bas. Ni en
 * saut, ni en plongée, ni pour un corps (seuls les vivants sont passés). Le rythme s'accélère
 * dans les secondes qui suivent un saut : la couche retient le dernier instant de saut vu de
 * chaque grenouille (mémoire de rendu seule ; une capture, rendue d'une traite, n'en a pas).
 * Lecture seule du temps simulé et de la pose (contrat de capture). Un maillage instancié
 * alloué une fois et toujours tracé. Avec « Réduire les mouvements », aucune gorge.
 */
export class FrogThroatLayer {
  readonly object = new Group();
  private readonly geometry = bareCube();
  private readonly baseColor = new Color(SPECIES.grenouille.colors.belly);
  private readonly material: MeshBasicMaterial;
  private readonly mesh: InstancedMesh;
  private readonly body = new Matrix4();
  private readonly piece = new Matrix4();
  private readonly orientation = new FishOrientation();
  private readonly pose: FishPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, phase: 0 };
  private readonly rotation = new Quaternion();
  private readonly position = new Vector3();
  private readonly scale = new Vector3();
  /**
   * Dernier instant (temps simulé) où chaque grenouille a été vue en plein saut. Purgée à chaque
   * image des grenouilles absentes de la liste passée (mortes ou retirées, #1387).
   */
  private readonly lastHop = new Map<number, number>();
  /** Grenouilles vues à l'image courante (réutilisé, aucune allocation par image). */
  private readonly present = new Set<number>();
  private enabled = true;
  private shown = 0;

  /** `surfaceY` : altitude de la surface de l'eau, en mètres. */
  constructor(readonly surfaceY: number) {
    this.object.name = 'gorges-grenouilles';
    // Comme les poissons : couleur plate, après l'eau et le verre (file des transparents, #1387).
    this.material = new MeshBasicMaterial({ color: this.baseColor, transparent: true });
    this.mesh = new InstancedMesh(this.geometry, this.material, FROG_THROAT_CAPACITY);
    this.mesh.name = 'gorges-grenouilles';
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = FISH_RENDER_ORDER;
    this.object.add(this.mesh);
  }

  /** Affiche les gorges (`true`, par défaut) ou les coupe (« Réduire les mouvements »). */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.mesh.count = 0;
    }
  }

  /**
   * Pose les gorges des grenouilles vivantes de `fishes`, à la pose interpolée avec `alpha`
   * comme le corps ; sans `frame` (temps des gestes), aucune.
   */
  update(fishes: readonly Fish[], alpha: number, seed: number, frame: BehaviorFrame | null): void {
    this.shown = 0;
    this.orientation.fishes = fishes;
    if (this.enabled && frame !== null) {
      for (const fish of fishes) {
        if (fish.species === 'grenouille' && fish.ascent > 0) {
          this.lastHop.set(fish.id, frame.time);
        } else if (this.shown < FROG_THROAT_CAPACITY && throatBeats(fish, this.surfaceY)) {
          this.placeThroat(fish, alpha, seed, frame);
        }
      }
    }
    this.forgetAbsent(fishes);
    if (this.shown > 0 || this.mesh.count > 0) {
      this.mesh.count = this.shown;
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** Retire de `lastHop` les grenouilles absentes de `fishes` (mortes ou retirées du bac). */
  private forgetAbsent(fishes: readonly Fish[]): void {
    if (this.lastHop.size === 0) {
      return;
    }
    this.present.clear();
    for (const fish of fishes) {
      this.present.add(fish.id);
    }
    for (const id of this.lastHop.keys()) {
      if (!this.present.has(id)) {
        this.lastHop.delete(id);
      }
    }
  }

  /** Grenouilles dont un saut est retenu (tests). */
  get rememberedHops(): number {
    return this.lastHop.size;
  }

  /** Secondes depuis le dernier saut vu de `fish` (`Infinity` : aucun, ou temps revenu avant). */
  private sinceHop(fish: Fish, time: number): number {
    const last = this.lastHop.get(fish.id);
    return last === undefined || last > time ? Infinity : time - last;
  }

  private placeThroat(fish: Fish, alpha: number, seed: number, frame: BehaviorFrame): void {
    const def = SPECIES[fish.species];
    const variant = speciesVariants(def)[speciesVariantIndex(def, fish.id, seed)];
    const swell = throatSwell(frame.time, this.sinceHop(fish, frame.time), seed, fish.id);
    interpolateFishPose(fish, alpha, this.pose);
    const pose = this.pose;
    this.rotation.setFromEuler(this.orientation.orient(fish, pose, seed, frame, def));
    this.position.set(pose.x, pose.y, pose.z);
    this.scale.setScalar(bodyScale(fish, frame.time));
    this.body.compose(this.position, this.rotation, this.scale);
    const at = throatPlacement(SILHOUETTES[variant.silhouette], fish.species, variant.scale);
    const size = THROAT_REST + (THROAT_FULL - THROAT_REST) * swell;
    // Le coin arrière-haut reste fixe : la gorge gonfle vers l'avant et vers le bas.
    this.piece.makeScale(
      at.voxel.x * size,
      at.voxel.y * size,
      at.voxel.z * at.depth * THROAT_WIDTH,
    );
    this.piece.setPosition(at.x + (at.voxel.x * size) / 2, at.top - (at.voxel.y * size) / 2, 0);
    this.piece.premultiply(this.body);
    this.mesh.setMatrixAt(this.shown++, this.piece);
  }

  /** Nombre de gorges affichées (tests). */
  get count(): number {
    return this.mesh.count;
  }

  /** Matrice de la gorge `slot` (tests). */
  matrixAt(slot: number, out: Matrix4): Matrix4 {
    this.mesh.getMatrixAt(slot, out);
    return out;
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
