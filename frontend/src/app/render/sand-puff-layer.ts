import { Color, DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';

import { FORAGE_AHEAD } from '../sim/behaviors';
import { DIG_PITCH, digsHeadDown } from '../sim/floor-dig';
import { SAND_PUFF_SECONDS, sandPuffAge, sandPuffShare } from '../sim/sand-puffs';
import { SPECIES } from '../sim/species';
import type { Fish } from '../sim/swimmer';
import type { Box3 } from '../sim/tank';
import { bareCube } from './bare-geometry';

/** Grains d'un nuage. */
export const SAND_PUFF_GRAINS = 12;
/** Nuages affichés en même temps, au plus (les suivants attendent leur tour). */
export const SAND_PUFF_CAPACITY = 24;
/** Côté d'un grain, en mètres : environ un pixel de scène (pixel art). */
export const SAND_GRAIN_SIZE = 0.01;
/**
 * Grains de 2 pixels (#1372) : les `SAND_PUFF_BIG_GRAINS` premiers, les plus hauts et les plus
 * proches du museau, pour que le nuage se repère sans zoom en vue trois-quarts.
 */
export const SAND_PUFF_BIG_GRAINS = 4;
/** Hauteur atteinte par le grain le plus haut, en mètres (approximation de jeu). */
export const SAND_PUFF_HEIGHT = 0.06;
/** Écart horizontal atteint par le grain le plus lointain, en mètres. */
export const SAND_PUFF_SPREAD = 0.045;
/**
 * Nuage du koï et du poisson rouge (#1396), plus large et plus bas que celui du corydora, un peu
 * devant le museau : aux dimensions du corydora, ses grains se confondaient en un bloc posé sur la
 * tête du poisson. Facteurs d'écart et de hauteur, puis avance en mètres.
 */
export const DIG_PUFF_SPREAD = 1.8;
export const DIG_PUFF_LIFT = 0.6;
const DIG_PUFF_GAP = 0.02;
/** Pas d'angle d'un grain au suivant (premier avec 12) : les gros grains ne se touchent pas. */
const DIG_PUFF_STEP = 5;
/**
 * Ordre de rendu : après l'eau et le verre (file des transparents, opacité pleine), comme les
 * exuvies (`render/exuvia-layer.ts`) : dans la file opaque, la passe palette vire les tons de
 * sable vers ceux de l'eau.
 */
export const SAND_PUFF_RENDER_ORDER = 2.35;

/** Position d'un grain par rapport au point du sable visé : écart horizontal et hauteur (m). */
export interface SandGrainOffset {
  r: number;
  h: number;
}

/**
 * Grain `k` (0 à `SAND_PUFF_GRAINS − 1`) d'un nuage d'âge `age` (s), écrit dans `out` : il
 * s'écarte du point visé (`√a`, vite puis lentement) et décrit une cloche, levé jusqu'à une
 * part de `SAND_PUFF_HEIGHT` propre au grain au milieu de sa vie puis retombé au sable
 * (`4a(1 − a)`, `a` : part écoulée de `SAND_PUFF_SECONDS`). Âge hors de la vie : grain au sol.
 */
export function sandGrainOffset(k: number, age: number, out: SandGrainOffset): SandGrainOffset {
  const a = age >= 0 && age < SAND_PUFF_SECONDS ? age / SAND_PUFF_SECONDS : 0;
  const share = (k % SAND_PUFF_GRAINS) / (SAND_PUFF_GRAINS - 1);
  out.r = SAND_PUFF_SPREAD * (0.4 + 0.6 * share) * Math.sqrt(a);
  out.h = SAND_PUFF_HEIGHT * (1 - 0.45 * share) * 4 * a * (1 - a);
  return out;
}

/** Côté du grain `k`, en mètres : 2 pixels pour les premiers grains, 1 pour les autres. */
export function sandGrainSize(k: number): number {
  return k % SAND_PUFF_GRAINS < SAND_PUFF_BIG_GRAINS ? 2 * SAND_GRAIN_SIZE : SAND_GRAIN_SIZE;
}

/**
 * Distance horizontale du nuage devant le centre de `fish`, en mètres : le point visé du corydora,
 * le bout du museau d'un poisson qui fouille tête en bas (#1396).
 */
export function sandPuffAhead(fish: Fish): number {
  return digsHeadDown(fish.species)
    ? (SPECIES[fish.species].bodyLength / 2) * Math.cos(DIG_PITCH) + DIG_PUFF_GAP
    : FORAGE_AHEAD;
}

/**
 * Nuages de sable des corydoras qui fouillent (issue #1364, `sim/sand-puffs.ts`), des koïs et des
 * poissons rouges tête en bas (issue #1396) : quelques
 * grains en cubes d'un ou deux pixels, couleur plate du sable vu à travers l'eau (`sandPuffTone`), qui
 * se soulèvent devant le museau et retombent, au temps simulé (contrat de capture). Un maillage
 * instancié alloué une fois et toujours tracé (zéro instance sans nuage) : ses tampons WebGL
 * naissent à la première image, pas au premier nuage (endurance du fond d'écran,
 * `docs/PIEGES.md`). Sans sable (`tone` nul) ou avec « Réduire les mouvements », aucun grain :
 * les images sans nuage sont celles d'avant.
 */
export class SandPuffLayer {
  readonly object = new Group();
  private readonly geometry = bareCube();
  private readonly material: MeshBasicMaterial;
  private readonly mesh: InstancedMesh;
  private readonly baseColor: Color;
  private readonly matrix = new Matrix4();
  private readonly offset: SandGrainOffset = { r: 0, h: 0 };
  private enabled = true;

  /** `tone` : couleur du sable (`sandPuffTone` traduit par la palette), `null` : aucun nuage. */
  constructor(
    private readonly water: Box3,
    private readonly tone: string | null,
  ) {
    this.object.name = 'nuages-sable';
    this.baseColor = new Color(tone ?? '#000000');
    this.material = new MeshBasicMaterial({ color: this.baseColor, transparent: true });
    this.mesh = new InstancedMesh(
      this.geometry,
      this.material,
      SAND_PUFF_CAPACITY * SAND_PUFF_GRAINS,
    );
    this.mesh.name = 'nuages-sable-grains';
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = SAND_PUFF_RENDER_ORDER;
    this.object.add(this.mesh);
  }

  /** Affiche les nuages (`true`, par défaut) ou les coupe (« Réduire les mouvements »). */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.mesh.count = 0;
    }
  }

  /**
   * Pose les nuages des poissons `fishes` au temps simulé `time` (`seed` : graine du monde,
   * `landedFood` : un granulé est posé), sans allocation.
   */
  update(fishes: readonly Fish[], seed: number, time: number, landedFood: boolean): void {
    let puffs = 0;
    if (this.enabled && this.tone !== null) {
      for (let i = 0; i < fishes.length && puffs < SAND_PUFF_CAPACITY; i++) {
        const age = sandPuffAge(fishes[i], seed, time, landedFood);
        if (age !== null) {
          this.place(puffs++, fishes[i], age);
        }
      }
    }
    if (puffs === 0 && this.mesh.count === 0) {
      return;
    }
    this.mesh.count = puffs * SAND_PUFF_GRAINS;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Pose les grains du nuage `puff` devant le museau de `fish`, à l'âge `age`. */
  private place(puff: number, fish: Fish, age: number): void {
    const { water } = this;
    const ahead = sandPuffAhead(fish);
    const cx = fish.x + Math.cos(fish.yaw) * ahead;
    const cz = fish.z + Math.sin(fish.yaw) * ahead;
    const share = sandPuffShare(fish);
    const headDown = digsHeadDown(fish.species);
    const spread = share * (headDown ? DIG_PUFF_SPREAD : 1);
    const step = headDown ? DIG_PUFF_STEP : 1;
    const lift = share * (headDown ? DIG_PUFF_LIFT : 1);
    // Orientation du nuage décalée par l'identifiant : deux nuages voisins ne se superposent pas.
    const turn = fish.yaw + (fish.id % 7) * 0.9;
    for (let k = 0; k < SAND_PUFF_GRAINS; k++) {
      const offset = sandGrainOffset(k, age, this.offset);
      const r = offset.r * spread;
      const h = offset.h * lift;
      const size = sandGrainSize(k);
      const half = size / 2;
      const angle = turn + (2 * Math.PI * k * step) / SAND_PUFF_GRAINS;
      const x = clamp(cx + Math.cos(angle) * r, water.minX + half, water.maxX - half);
      const z = clamp(cz + Math.sin(angle) * r, water.minZ + half, water.maxZ - half);
      this.matrix.makeScale(size, size, size);
      this.matrix.setPosition(x, water.minY + half + h, z);
      this.mesh.setMatrixAt(puff * SAND_PUFF_GRAINS + k, this.matrix);
    }
  }

  /** Nombre de grains affichés (tests). */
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

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}
