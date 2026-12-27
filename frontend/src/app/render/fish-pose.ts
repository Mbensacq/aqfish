import { Euler } from 'three';

import { airGulpNod } from '../sim/air-gulp';
import { activeBehavior, behaviorGesture, type BehaviorGesture } from '../sim/behaviors';
import { digShare } from '../sim/floor-dig';
import { SPECIES, type SpeciesDefinition } from '../sim/species';
import { SURFACE_GAPERS, surfaceGape, surfaceGapeNod } from '../sim/surface-gape';
import type { SurfaceRipple } from '../sim/surface-ripples';
import { wrapAngle, type Fish } from '../sim/swimmer';
import { undulationAt, undulationScale, type Undulation } from '../sim/undulation';
import { sickPitch, sickRoll } from './sick-pose';

const TWO_PI = Math.PI * 2;
const NO_FISHES: readonly Fish[] = [];

/** Pose interpolée d'un poisson, en repère du bac. */
export interface FishPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Phase du battement de queue interpolée. */
  phase: number;
}

/**
 * Interpole la pose d'un poisson entre le pas précédent (`alpha = 0`) et le pas courant
 * (`alpha = 1`), par le plus court chemin pour les angles. Écrit dans `out` (aucune
 * allocation) et le renvoie. `alpha` est borné à [0, 1].
 */
export function interpolateFishPose(fish: Fish, alpha: number, out: FishPose): FishPose {
  const a = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha;
  out.x = fish.px + (fish.x - fish.px) * a;
  out.y = fish.py + (fish.y - fish.py) * a;
  out.z = fish.pz + (fish.z - fish.pz) * a;
  out.yaw = fish.pyaw + wrapAngle(fish.yaw - fish.pyaw) * a;
  out.pitch = fish.ppitch + (fish.pitch - fish.ppitch) * a;
  let dPhase = fish.phase - fish.pphase;
  if (dPhase < 0) {
    dPhase += TWO_PI;
  }
  out.phase = fish.pphase + dPhase * a;
  return out;
}

/**
 * Museau relevé d'un koï ou d'un poisson rouge qui gobe en surface (#1366,
 * `sim/surface-gape.ts`), en radians ; 0 sans ronds ni surface dans `behavior`.
 */
export function gapeNod(
  fish: Fish,
  fishes: readonly Fish[],
  behavior: Pick<BehaviorFrame, 'time' | 'motion' | 'surfaceRipples' | 'surfaceY'>,
): number {
  const { surfaceRipples, surfaceY } = behavior;
  if (surfaceRipples === undefined || surfaceY === undefined || !SURFACE_GAPERS.has(fish.species)) {
    return 0;
  }
  const gape = surfaceGape(fish, fishes, surfaceRipples, behavior.time, surfaceY);
  return surfaceGapeNod(gape, behavior.motion);
}

/**
 * Contexte des gestes de comportement (issue #427, `sim/behaviors.ts`) : temps simulé du monde
 * affiché, présence d'un granulé posé (fouille), et facteur des mouvements (1 normal, 0 :
 * « Réduire les mouvements », ADR 0098).
 */
export interface BehaviorFrame {
  readonly time: number;
  readonly landedFood: boolean;
  readonly motion: number;
  /** Ronds à la surface du monde affiché (#1326) : gobées en surface (#1366) ; absents : aucun. */
  readonly surfaceRipples?: readonly SurfaceRipple[];
  /** Altitude de la surface de l'eau (m), posée par `ViewLayers` ; absente : aucune gobée. */
  readonly surfaceY?: number;
}

/** Contexte des gestes réécrit champ par champ à chaque image (aucune allocation, #1376). */
export type WritableBehaviorFrame = { -readonly [K in keyof BehaviorFrame]: BehaviorFrame[K] };

/**
 * Recopie `from` dans `out` champ par champ (aucune allocation par image, #1376), avec le
 * facteur des gestes `motion` et l'altitude de surface `surfaceY` ; renvoie `out`.
 */
export function writeBehaviorFrame(
  out: WritableBehaviorFrame,
  from: Omit<BehaviorFrame, 'motion'>,
  motion: number,
  surfaceY: number | undefined,
): BehaviorFrame {
  out.time = from.time;
  out.landedFood = from.landedFood;
  out.surfaceRipples = from.surfaceRipples;
  out.motion = motion;
  out.surfaceY = surfaceY;
  return out;
}

/**
 * Orientation du corps d'un poisson, partagée par sa couche (`FishLayer`) et les pièces posées
 * sur lui (bouche de la gobée, `SurfaceGapeLayer`, #1376) : pose interpolée, ondulation et
 * gestes. Modèle orienté vers +X : inclinaison autour de Z, puis cap autour de Y (cap mesuré
 * de +X vers +Z, d'où le signe moins ; voir sim/swimmer.ts). Aucune allocation par appel.
 */
export class FishOrientation {
  /** Angles du corps du dernier `orient`, dans l'ordre de la couche des poissons. */
  readonly euler = new Euler(0, 0, 0, 'YZX');
  /** Ondulation du dernier `orient` (balancement du corps, battement de queue). */
  readonly undulation: Undulation = { bodySway: 0, tailSwing: 0 };
  /** Poissons de l'image en cours, partenaires possibles d'une parade (#1327). */
  fishes: readonly Fish[] = NO_FISHES;
  private readonly gesture: BehaviorGesture = { pitch: 0, yaw: 0 };

  /**
   * Oriente `fish`, à la pose interpolée `pose`, dans `this.euler`. Avec `behavior`, geste du
   * comportement (`behaviorGesture`) et hochement vers l'air d'un gourami qui monte respirer
   * (`airGulpNod`, #1325) ou d'un koï qui gobe en surface (`gapeNod`, #1366). Un animal malade
   * penche et pique du nez (`render/sick-pose.ts`, #218). `def` : espèce de la couche (celle du
   * poisson par défaut).
   */
  orient(
    fish: Fish,
    pose: FishPose,
    seed: number,
    behavior: BehaviorFrame | null,
    def: SpeciesDefinition = SPECIES[fish.species],
  ): Euler {
    // Amplitude selon la vitesse du pas courant (non interpolée : elle varie lentement).
    const sway = undulationAt(
      pose.phase,
      undulationScale(def, fish.speed),
      this.undulation,
    ).bodySway;
    const roll = sickRoll(fish.id, fish.health);
    const pitch = sickPitch(def, fish.health, pose.pitch);
    if (behavior === null) {
      return this.euler.set(roll, -pose.yaw + sway, pitch);
    }
    const kind = activeBehavior(fish, seed, behavior.time, behavior.landedFood, this.fishes);
    const nod =
      airGulpNod(def, fish, behavior.time, behavior.motion) + gapeNod(fish, this.fishes, behavior);
    if (kind === null) {
      return this.euler.set(roll, -pose.yaw + sway, nod === 0 ? pitch : pitch + nod);
    }
    // Hochement de la fouille tête en bas dosé par la bascule (#1396) : il vient et part avec elle.
    const motion = kind === 'bascule' ? behavior.motion * digShare(fish) : behavior.motion;
    const g = behaviorGesture(kind, behavior.time, fish.id, motion, this.gesture);
    return this.euler.set(roll, -(pose.yaw + g.yaw) + sway, pitch + g.pitch + nod);
  }
}
