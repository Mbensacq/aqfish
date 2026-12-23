import {
  type BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from 'three';

import {
  SURFACE_RIPPLE_CAPACITY,
  SURFACE_RIPPLE_SECONDS,
  type SurfaceRipple,
} from '../sim/surface-ripples';
import type { Box3 } from '../sim/tank';
import type { SceneLayer } from './effect-layer';
import { RIPPLE_COLOR, RIPPLE_RENDER_ORDER } from './glass-tap-layer';

/** Rayon du rond au contact et à son effacement, en mètres (approximation de jeu). */
export const SURFACE_RIPPLE_START_RADIUS = 0.012;
export const SURFACE_RIPPLE_END_RADIUS = 0.07;
/** Part de la durée pendant laquelle le rond reste opaque, avant de s'effacer. */
export const SURFACE_RIPPLE_HOLD = 0.6;
/** Épaisseur de l'anneau, en fraction de son rayon extérieur. */
const RING_WIDTH_RATIO = 0.4;
/** Écart du rond au-dessus de la surface, en mètres : évite qu'il se confonde avec elle. */
const SURFACE_OFFSET = 0.002;
const RING_SEGMENTS = 24;

/** Anneau d'un rond à un instant : rayon (m) et opacité dans ]0, 1]. */
export interface SurfaceRippleShape {
  readonly radius: number;
  readonly opacity: number;
}

/**
 * Anneau du rond `age` secondes après le contact : rayon de `SURFACE_RIPPLE_START_RADIUS` à
 * `SURFACE_RIPPLE_END_RADIUS`, croissance rapide puis ralentie (`1 − (1 − a)²`, comme la
 * pluie), opaque jusqu'à `SURFACE_RIPPLE_HOLD` de sa durée puis effacé jusqu'à 0 : à demi
 * transparent, la passe palette le fondrait dans les reflets de la surface. `null` avant le contact, après `SURFACE_RIPPLE_SECONDS` ou pour un
 * âge non fini.
 */
export function surfaceRippleAt(age: number): SurfaceRippleShape | null {
  if (!(age >= 0 && age < SURFACE_RIPPLE_SECONDS)) {
    return null;
  }
  const a = age / SURFACE_RIPPLE_SECONDS;
  const grown = 1 - (1 - a) * (1 - a);
  return {
    radius:
      SURFACE_RIPPLE_START_RADIUS +
      (SURFACE_RIPPLE_END_RADIUS - SURFACE_RIPPLE_START_RADIUS) * grown,
    opacity: a < SURFACE_RIPPLE_HOLD ? 1 : (1 - a) / (1 - SURFACE_RIPPLE_HOLD),
  };
}

/**
 * Anneau plat de rayon 1 dans le plan XY, sans index ni normales ni coordonnées de texture :
 * un seul tampon WebGL (les positions), envoyé dès la première image par l'amorce.
 */
function ringGeometry(): BufferGeometry {
  const indexed = new RingGeometry(1 - RING_WIDTH_RATIO, 1, RING_SEGMENTS);
  const geometry = indexed.toNonIndexed();
  indexed.dispose();
  geometry.deleteAttribute('normal');
  geometry.deleteAttribute('uv');
  return geometry;
}

/**
 * Ronds à la surface quand un animal la touche (issue #1326, `sim/surface-ripples.ts`) :
 * anneaux couleur d'eau très claire (celle de l'onde du tapotement), à plat sur la surface,
 * qui s'élargissent et s'effacent au temps simulé (contrat de capture). Un anneau par rond
 * possible (`SURFACE_RIPPLE_CAPACITY`), géométrie partagée et matériaux alloués une fois :
 * aucune allocation par image. Masqués sans rond actif, et toujours avec « Réduire les
 * mouvements » (`setEnabled(false)`) : les images sans rond sont celles d'avant, à l'octet.
 * Une amorce, maillage de la même géométrie au matériau invisible (jamais dessiné), envoie la
 * géométrie au processeur graphique dès la première image : l'apparition du premier rond ne
 * crée ensuite aucun tampon WebGL (endurance du fond d'écran, `e2e/fond-ecran.spec.ts`).
 */
export class SurfaceRippleLayer implements SceneLayer {
  readonly object = new Group();
  private readonly geometry = ringGeometry();
  private readonly primerMaterial = new MeshBasicMaterial({ visible: false });
  private readonly materials: MeshBasicMaterial[] = [];
  private readonly rings: Mesh[] = [];
  private readonly baseColor = new Color(RIPPLE_COLOR);
  private enabled = true;
  private shown = 0;

  constructor(private readonly water: Box3) {
    this.object.name = 'ronds-surface';
    const primer = new Mesh(this.geometry, this.primerMaterial);
    primer.name = 'ronds-surface-amorce';
    primer.frustumCulled = false;
    this.object.add(primer);
    for (let i = 0; i < SURFACE_RIPPLE_CAPACITY; i++) {
      const material = new MeshBasicMaterial({
        color: RIPPLE_COLOR,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        side: DoubleSide,
      });
      const ring = new Mesh(this.geometry, material);
      ring.name = `ronds-surface-${i}`;
      ring.renderOrder = RIPPLE_RENDER_ORDER;
      ring.rotation.set(-Math.PI / 2, 0, 0);
      ring.visible = false;
      this.materials.push(material);
      this.rings.push(ring);
      this.object.add(ring);
    }
  }

  /** Affiche les ronds (`true`, par défaut) ou les coupe (« Réduire les mouvements »). */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.hideFrom(0);
    }
  }

  /** Pose les ronds actifs de `ripples` au temps simulé `time` (masqués sinon). */
  update(ripples: readonly SurfaceRipple[] | undefined, time: number): void {
    let shown = 0;
    if (this.enabled && ripples !== undefined) {
      for (const ripple of ripples) {
        if (shown < this.rings.length && this.place(shown, ripple, time)) {
          shown++;
        }
      }
    }
    this.hideFrom(shown);
  }

  /** Pose l'anneau `index` pour `ripple` ; faux si le rond n'est pas visible à `time`. */
  private place(index: number, ripple: SurfaceRipple, time: number): boolean {
    const shape = surfaceRippleAt(time - ripple.at);
    if (shape === null) {
      return false;
    }
    const ring = this.rings[index];
    ring.position.set(ripple.x, this.water.maxY + SURFACE_OFFSET, ripple.z);
    ring.scale.setScalar(shape.radius);
    ring.visible = true;
    this.materials[index].opacity = shape.opacity;
    return true;
  }

  /** Masque les anneaux à partir de `index`. */
  private hideFrom(index: number): void {
    for (let i = index; i < this.rings.length; i++) {
      this.rings[i].visible = false;
    }
    this.shown = index;
  }

  /** Luminosité des couleurs plates : 1 en plein jour (couleur d'origine). */
  setBrightness(factor: number): void {
    if (Number.isFinite(factor) && factor >= 0) {
      for (const material of this.materials) {
        material.color.copy(this.baseColor).multiplyScalar(factor);
      }
    }
  }

  /** Nombre de ronds affichés (tests). */
  get count(): number {
    return this.shown;
  }

  dispose(): void {
    this.geometry.dispose();
    this.primerMaterial.dispose();
    for (const material of this.materials) {
      material.dispose();
    }
  }
}
