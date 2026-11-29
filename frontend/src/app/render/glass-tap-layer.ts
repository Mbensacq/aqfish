import { Color, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';

import type { GlassTapState } from '../sim/glass-tap';
import type { Box3 } from '../sim/tank';
import type { SceneLayer } from './effect-layer';
import { PALETTE } from './palette';

/** Couleur de l'onde : l'eau très claire de la palette, comme un reflet sur le verre (DA). */
export const RIPPLE_COLOR = PALETTE.eauTresClaire;
/** Durée de l'onde, en secondes simulées. */
export const RIPPLE_SECONDS = 0.6;
/** Rayon de l'anneau au tapotement et à la fin de l'onde, en mètres. */
export const RIPPLE_START_RADIUS = 0.03;
export const RIPPLE_END_RADIUS = 0.08;
/** Épaisseur de l'anneau, en fraction de son rayon extérieur. */
const RIPPLE_WIDTH_RATIO = 0.35;
/** Écart de l'anneau devant la vitre, en mètres : évite qu'il se confonde avec elle. */
const RIPPLE_OFFSET = 0.003;
const RING_SEGMENTS = 24;
/**
 * Ordre de rendu de l'anneau : après l'eau, les vitres et leurs arêtes (`aquarium-scene.ts`)
 * et les poissons, pour qu'aucun volume translucide ne le recouvre.
 */
export const RIPPLE_RENDER_ORDER = 10;

/** Anneau de l'onde à un instant : rayon (m) et opacité dans ]0, 1]. */
export interface RippleShape {
  readonly radius: number;
  readonly opacity: number;
}

/**
 * Anneau de l'onde `elapsed` secondes après le tapotement : rayon de `RIPPLE_START_RADIUS` à
 * `RIPPLE_END_RADIUS`, opacité de 1 à 0. `null` avant le tapotement, après `RIPPLE_SECONDS`
 * ou pour un temps non fini.
 */
export function rippleAt(elapsed: number): RippleShape | null {
  if (!(elapsed >= 0 && elapsed < RIPPLE_SECONDS)) {
    return null;
  }
  const progress = elapsed / RIPPLE_SECONDS;
  return {
    radius: RIPPLE_START_RADIUS + (RIPPLE_END_RADIUS - RIPPLE_START_RADIUS) * progress,
    opacity: 1 - progress,
  };
}

/** Vitre la plus proche du point (`x`, `z`) : face de normale X ou Z, et son signe. */
export function nearestGlass(
  x: number,
  z: number,
  water: Box3,
): { readonly axis: 'x' | 'z'; readonly sign: 1 | -1 } {
  const dx = Math.min(x - water.minX, water.maxX - x);
  const dz = Math.min(z - water.minZ, water.maxZ - z);
  if (dx < dz) {
    return { axis: 'x', sign: x - water.minX < water.maxX - x ? -1 : 1 };
  }
  return { axis: 'z', sign: z - water.minZ < water.maxZ - z ? -1 : 1 };
}

/**
 * Onde du tapotement sur la vitre (issue #905) : un anneau couleur d'eau très claire qui
 * s'élargit et s'efface en `RIPPLE_SECONDS` au point d'impact, posé contre la vitre la plus
 * proche, au temps simulé (contrat de capture). Masqué sans tapotement récent : les images
 * sans tapotement sont celles d'avant, à l'octet. Géométrie et matériau alloués une fois.
 */
export class GlassTapLayer implements SceneLayer {
  readonly object = new Group();
  private readonly geometry = new RingGeometry(1 - RIPPLE_WIDTH_RATIO, 1, RING_SEGMENTS);
  private readonly material = new MeshBasicMaterial({
    color: RIPPLE_COLOR,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    side: DoubleSide,
  });
  private readonly ring = new Mesh(this.geometry, this.material);
  private readonly baseColor = new Color(RIPPLE_COLOR);

  constructor(private readonly water: Box3) {
    this.object.name = 'tapotement';
    this.ring.name = 'tapotement-onde';
    this.ring.renderOrder = RIPPLE_RENDER_ORDER;
    this.object.add(this.ring);
    this.object.visible = false;
  }

  /** Pose l'onde du dernier tapotement `tap` au temps simulé `time` (masquée sinon). */
  update(tap: GlassTapState | undefined, time: number): void {
    const shape = tap === undefined ? null : rippleAt(time - tap.at);
    this.object.visible = shape !== null;
    if (tap === undefined || shape === null) {
      return;
    }
    const glass = nearestGlass(tap.x, tap.z, this.water);
    const offset = glass.sign * RIPPLE_OFFSET;
    this.ring.position.set(
      tap.x + (glass.axis === 'x' ? offset : 0),
      tap.y,
      tap.z + (glass.axis === 'z' ? offset : 0),
    );
    this.ring.rotation.set(0, glass.axis === 'x' ? Math.PI / 2 : 0, 0);
    this.ring.scale.setScalar(shape.radius);
    this.material.opacity = shape.opacity;
  }

  /** Luminosité des couleurs plates : 1 en plein jour (couleur d'origine). */
  setBrightness(factor: number): void {
    if (Number.isFinite(factor) && factor >= 0) {
      this.material.color.copy(this.baseColor).multiplyScalar(factor);
    }
  }

  /** Vrai si l'onde est affichée (tests). */
  get visible(): boolean {
    return this.object.visible;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
