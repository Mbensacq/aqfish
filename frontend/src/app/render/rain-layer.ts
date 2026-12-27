import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  LineBasicMaterial,
  LineSegments,
} from 'three';

import {
  createRainBuffer,
  fillRain,
  MAX_RAIN_DROPS,
  MAX_RIPPLES,
  RAIN_STREAK_LENGTH,
  RIPPLE_DURATION,
  RIPPLE_RING_GAP,
  rippleRadius,
} from '../sim/rain';
import type { Box3 } from '../sim/tank';
import type { Vec3 } from './camera-presets';
import { BUBBLE_RENDER_ORDER } from './bubble-layer';
import { PALETTE } from './palette';
import { fillRainCurtain, MAX_CURTAIN_DROPS, rainGround, rainGroundAlpha } from './rain-ground';
import { SURFACE_RENDER_ORDER } from './water-light';

/** Couleur des gouttes : la plus claire des eaux. */
export const RAIN_DROP_COLOR = PALETTE.eauTresClaire;
/** Couleur d'un rond jeune (première moitié de sa vie), puis d'un rond qui s'éteint. */
export const RIPPLE_YOUNG_COLOR = PALETTE.eauTresClaire;
export const RIPPLE_OLD_COLOR = PALETTE.eauClaire;
/** Segments d'un rond (cercle polygonal : au rayon maximal, ~12 pixels de scène vu de dessus). */
export const RIPPLE_SEGMENTS = 16;
/** Ronds concentriques par impact : extérieur, puis intérieur (`RIPPLE_RING_GAP` plus petit). */
export const RIPPLE_RINGS = 2;
/** Hauteur des ronds au-dessus de la surface, en mètres (évite le conflit de profondeur). */
export const RIPPLE_LIFT = 0.001;
/**
 * Ordres de rendu (opacité pleine, file des transparents : couleurs exactes de la palette,
 * ADR 0009) : les ronds juste après les rides de la surface et avant les nénuphars, qui les
 * cachent par la profondeur ; les gouttes après les poissons et les bulles.
 */
export const RIPPLE_RENDER_ORDER = SURFACE_RENDER_ORDER + 0.1;
export const RAIN_DROP_RENDER_ORDER = BUBBLE_RENDER_ORDER + 0.1;

/**
 * Fondu des gouttes (issue #125) : opacité nulle à `RAIN_FADE_TOP` et au-dessus de la
 * surface, pleine à `RAIN_FADE_BOTTOM` et en dessous, linéaire entre les deux, sommet par
 * sommet (le haut du trait est donc plus transparent que le bas). Une goutte ne se voit
 * qu'en fin de chute. En mètres au-dessus de la surface. Vue de biais, l'opacité dépend du
 * terrain derrière la goutte (issue #128, `rainGroundAlpha`).
 */
export const RAIN_FADE_TOP = 0.4;
export const RAIN_FADE_BOTTOM = 0.15;

/**
 * Ronds vus de biais (issue #125) : quand le sinus de l'élévation de la caméra (au-dessus
 * de l'horizontale) est dans ]`RIPPLE_OBLIQUE_MIN_SIN`, `RIPPLE_OBLIQUE_MAX_SIN`[, les
 * ronds, écrasés en ellipses de quelques pixels, se confondraient avec les reflets clairs
 * de la surface (`eauClaire`) : seul le rond extérieur est tracé, toujours dans la couleur
 * la plus claire (`RIPPLE_YOUNG_COLOR`). Vue de dessus (sinus ≈ 1), à fleur d'eau ou
 * par-dessous : tracé habituel, inchangé.
 */
export const RIPPLE_OBLIQUE_MIN_SIN = 0.2;
export const RIPPLE_OBLIQUE_MAX_SIN = 0.9;
/**
 * Largeur, en sinus d'élévation, des bandes de fondu des gouttes à l'intérieur de la plage de
 * biais (issue #1417) : tourner la caméra fait apparaître le rideau peu à peu. Le
 * trois-quarts des captures (sinus ≈ 0,4) reste au cœur de la plage, à poids plein.
 */
export const RAIN_OBLIQUE_FADE_SIN = 0.1;

/**
 * Opacité d'un sommet de goutte à `height` mètres au-dessus de la surface (`RAIN_FADE_TOP`,
 * `RAIN_FADE_BOTTOM`), dans [0, 1]. `NaN` donne 0.
 */
export function rainDropAlpha(height: number): number {
  if (Number.isNaN(height)) {
    return 0;
  }
  const t = (RAIN_FADE_TOP - height) / (RAIN_FADE_TOP - RAIN_FADE_BOTTOM);
  return Math.min(1, Math.max(0, t));
}

/**
 * Part du tracé de biais des gouttes pour une caméra en `camera` qui vise `target`, dans
 * [0, 1] : 0 hors de ]`RIPPLE_OBLIQUE_MIN_SIN`, `RIPPLE_OBLIQUE_MAX_SIN`[, 1 à
 * `RAIN_OBLIQUE_FADE_SIN` des seuils et plus loin, linéaire entre les deux. 0 pour une caméra
 * confondue avec sa cible ou des coordonnées non finies.
 */
export function obliqueWeight(camera: Vec3, target: Vec3): number {
  const dy = camera[1] - target[1];
  const length = Math.hypot(camera[0] - target[0], dy, camera[2] - target[2]);
  if (!(length > 0) || !Number.isFinite(length)) {
    return 0;
  }
  const sin = dy / length;
  const inside = Math.min(sin - RIPPLE_OBLIQUE_MIN_SIN, RIPPLE_OBLIQUE_MAX_SIN - sin);
  return Math.min(1, Math.max(0, inside / RAIN_OBLIQUE_FADE_SIN));
}

/** Vrai si une caméra en `camera` qui vise `target` voit la surface de biais (`obliqueWeight`). */
export function isObliqueView(camera: Vec3, target: Vec3): boolean {
  return obliqueWeight(camera, target) > 0;
}

/** Gouttes au plus dans les tampons : celles de l'eau, puis le rideau. */
const MAX_DROPS = MAX_RAIN_DROPS + MAX_CURTAIN_DROPS;

/** Sommets d'un rond (deux par segment, `LineSegments`). */
const RING_VERTICES = 2 * RIPPLE_SEGMENTS;

/** Cosinus et sinus des sommets d'un cercle unité, calculés une fois. */
const CIRCLE = Array.from({ length: RIPPLE_SEGMENTS + 1 }, (_, i) => {
  const a = (2 * Math.PI * i) / RIPPLE_SEGMENTS;
  return [Math.cos(a), Math.sin(a)] as const;
});

/**
 * Couche de la pluie (issue #106, ADR 0032) : gouttes en traits verticaux et ronds
 * concentriques à la surface, posés à chaque image selon `fillRain` au temps simulé
 * (contrat de capture). Lignes d'un pixel de la cible (donc d'un pixel de scène en pixel
 * art), sans lissage. Tout est alloué à la construction : `update` réécrit les positions en
 * place, sans allocation. Masquée tant que la pluie n'est pas activée (`setEnabled`).
 */
export class RainLayer {
  readonly object = new Group();
  private readonly buffer = createRainBuffer();
  /** Rideau de pluie (issue #128), tracé après les gouttes de l'eau, en vue de biais seulement. */
  private readonly ground: Box3;
  private readonly curtainDrops = new Float64Array(3 * MAX_CURTAIN_DROPS);
  private readonly dropGeometry = new BufferGeometry();
  private readonly dropPositions = new BufferAttribute(new Float32Array(MAX_DROPS * 6), 3);
  /** Blanc et opacité par sommet (`paintDrops`), multipliés par la couleur du matériau. */
  private readonly dropColors = new BufferAttribute(new Float32Array(MAX_DROPS * 8).fill(1), 4);
  private readonly dropMaterial = new LineBasicMaterial({
    color: RAIN_DROP_COLOR,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    // Le haut des gouttes, transparent, ne doit rien masquer.
    depthWrite: false,
  });
  private readonly rippleGeometry = new BufferGeometry();
  private readonly ripplePositions = new BufferAttribute(
    new Float32Array(MAX_RIPPLES * RIPPLE_RINGS * RING_VERTICES * 3),
    3,
  );
  private readonly rippleColors = new BufferAttribute(
    new Float32Array(MAX_RIPPLES * RIPPLE_RINGS * RING_VERTICES * 3),
    3,
  );
  private readonly rippleMaterial = new LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 1,
  });
  private readonly dropBase = new Color(RAIN_DROP_COLOR);
  private readonly youngColor = new Color(RIPPLE_YOUNG_COLOR);
  private readonly oldColor = new Color(RIPPLE_OLD_COLOR);
  private seed = 0;
  private enabled = false;
  private brightnessFactor = 1;
  private drops = 0;
  private curtain = 0;
  private ripples = 0;
  private rings = 0;
  /** Ronds vus de biais (`isObliqueView`) : rond extérieur seul, couleur la plus claire. */
  private readonly obliqueGeometry = new BufferGeometry();
  private readonly obliquePositions = new BufferAttribute(
    new Float32Array(MAX_RIPPLES * RING_VERTICES * 3),
    3,
  );
  private readonly obliqueMaterial = new LineBasicMaterial({
    color: RIPPLE_YOUNG_COLOR,
    transparent: true,
    opacity: 1,
  });
  private readonly obliqueBase = new Color(RIPPLE_YOUNG_COLOR);
  private readonly rippleLines: LineSegments;
  private readonly obliqueRipples: LineSegments;
  /** Part du tracé de biais (`obliqueWeight`) : 0 hors de la plage, 1 en son cœur. */
  private oblique = 0;
  private camera: Vec3 = [0, 0, 0];

  constructor(private readonly water: Box3) {
    this.ground = rainGround(water);
    this.object.name = 'pluie';
    this.object.visible = false;
    this.dropPositions.setUsage(DynamicDrawUsage);
    this.dropColors.setUsage(DynamicDrawUsage);
    this.dropGeometry.setAttribute('position', this.dropPositions);
    this.dropGeometry.setAttribute('color', this.dropColors);
    this.dropGeometry.setDrawRange(0, 0);
    this.ripplePositions.setUsage(DynamicDrawUsage);
    this.rippleColors.setUsage(DynamicDrawUsage);
    this.rippleGeometry.setAttribute('position', this.ripplePositions);
    this.rippleGeometry.setAttribute('color', this.rippleColors);
    this.rippleGeometry.setDrawRange(0, 0);
    const drops = new LineSegments(this.dropGeometry, this.dropMaterial);
    drops.name = 'pluie-gouttes';
    drops.renderOrder = RAIN_DROP_RENDER_ORDER;
    const ripples = new LineSegments(this.rippleGeometry, this.rippleMaterial);
    ripples.name = 'pluie-ronds';
    ripples.renderOrder = RIPPLE_RENDER_ORDER;
    this.obliquePositions.setUsage(DynamicDrawUsage);
    this.obliqueGeometry.setAttribute('position', this.obliquePositions);
    this.obliqueGeometry.setDrawRange(0, 0);
    const oblique = new LineSegments(this.obliqueGeometry, this.obliqueMaterial);
    oblique.name = 'pluie-ronds-biais';
    oblique.renderOrder = RIPPLE_RENDER_ORDER;
    oblique.visible = false;
    // Les positions changent à chaque image : la sphère englobante n'a pas de sens.
    drops.frustumCulled = false;
    ripples.frustumCulled = false;
    oblique.frustumCulled = false;
    this.rippleLines = ripples;
    this.obliqueRipples = oblique;
    this.object.add(ripples, oblique, drops);
  }

  /** Graine du monde affiché : à appeler une fois par monde. */
  setSeed(seed: number): void {
    this.seed = seed;
  }

  /** Affiche la pluie (`true`) ou la masque ; masquée, `update` ne calcule rien. */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.object.visible = enabled;
    if (!enabled) {
      this.drops = 0;
      this.curtain = 0;
      this.ripples = 0;
      this.rings = 0;
      this.dropGeometry.setDrawRange(0, 0);
      this.rippleGeometry.setDrawRange(0, 0);
      this.obliqueGeometry.setDrawRange(0, 0);
    }
  }

  /** Vrai si la pluie est affichée. */
  get isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Luminosité des couleurs plates (`render/night-shade.ts`), comme les bulles : 1 en plein
   * jour (couleurs d'origine, exactement). Une valeur non finie ou négative est ignorée.
   */
  setBrightness(factor: number): void {
    if (!Number.isFinite(factor) || factor < 0) {
      return;
    }
    this.brightnessFactor = factor;
    this.dropMaterial.color.copy(this.dropBase).multiplyScalar(factor);
    // Couleurs des sommets multipliées par la couleur du matériau.
    this.rippleMaterial.color.setScalar(factor);
    this.obliqueMaterial.color.copy(this.obliqueBase).multiplyScalar(factor);
  }

  /** Luminosité appliquée (tests). */
  get brightness(): number {
    return this.brightnessFactor;
  }

  /**
   * Adapte le tracé à une caméra en `camera` qui vise `target`. Vue de biais (`isObliqueView`) :
   * ronds simplifiés, gouttes visibles sur toute leur chute devant le terrain (`rainGroundAlpha`),
   * complétées par le rideau. Sinon : tracé habituel, gouttes en fondu selon la hauteur
   * (`rainDropAlpha`). Près des seuils, les gouttes passent d'un tracé à l'autre en fondu
   * (`obliqueWeight`) ; les ronds basculent. À appeler avant chaque rendu : la caméra bouge aussi en pause.
   */
  setView(camera: Vec3, target: Vec3): void {
    this.oblique = obliqueWeight(camera, target);
    this.camera = camera;
    this.rippleLines.visible = !this.obliqueView;
    this.obliqueRipples.visible = this.obliqueView;
    if (this.enabled) {
      this.paintDrops();
    }
  }

  /** Vrai si les ronds sont tracés pour une vue de biais (tests). */
  get obliqueView(): boolean {
    return this.oblique > 0;
  }

  /** Pose gouttes et ronds au temps simulé `time` (secondes), sans allocation. */
  update(time: number): void {
    if (!this.enabled) {
      return;
    }
    const rain = this.buffer;
    fillRain(this.seed, Math.max(0, time), this.water, rain);
    this.drops = rain.dropCount;
    this.curtain = fillRainCurtain(this.seed, Math.max(0, time), this.ground, this.curtainDrops);
    this.writeDrops(rain.drops, rain.dropCount, 0);
    this.writeDrops(this.curtainDrops, this.curtain, this.drops);
    this.dropPositions.needsUpdate = true;
    this.paintDrops();

    const surfaceY = this.water.maxY + RIPPLE_LIFT;
    let rings = 0;
    let outer = 0;
    for (let i = 0; i < rain.rippleCount; i++) {
      const x = rain.ripples[3 * i];
      const z = rain.ripples[3 * i + 1];
      const age = rain.ripples[3 * i + 2];
      const radius0 = rippleRadius(age);
      const color = age < RIPPLE_DURATION / 2 ? this.youngColor : this.oldColor;
      if (radius0 > 0) {
        this.writeObliqueRing(outer++, x, surfaceY, z, radius0);
      }
      // Le rond extérieur, puis l'intérieur dès qu'il a un rayon.
      for (let ring = 0; ring < RIPPLE_RINGS; ring++) {
        const radius = radius0 - ring * RIPPLE_RING_GAP;
        if (radius <= 0) {
          break;
        }
        this.writeRing(rings, x, surfaceY, z, radius);
        this.paintRing(rings++, color);
      }
    }
    this.ripples = rain.rippleCount;
    this.rings = rings;
    this.rippleGeometry.setDrawRange(0, rings * RING_VERTICES);
    this.ripplePositions.needsUpdate = true;
    this.rippleColors.needsUpdate = true;
    this.obliqueGeometry.setDrawRange(0, outer * RING_VERTICES);
    this.obliquePositions.needsUpdate = true;
  }

  /** Gouttes au-dessus de l'eau posées par le dernier `update` (tests). */
  get dropCount(): number {
    return this.drops;
  }

  /** Gouttes du rideau posées par le dernier `update` (tests). */
  get curtainDropCount(): number {
    return this.curtain;
  }

  /** Ronds (impacts) posés par le dernier `update` (tests). */
  get rippleCount(): number {
    return this.ripples;
  }

  /** Cercles dessinés par le dernier `update`, intérieurs compris (tests). */
  get ringCount(): number {
    return this.rings;
  }

  dispose(): void {
    this.dropGeometry.dispose();
    this.dropMaterial.dispose();
    this.rippleGeometry.dispose();
    this.rippleMaterial.dispose();
    this.obliqueGeometry.dispose();
    this.obliqueMaterial.dispose();
  }

  /** Écrit les traits de `count` gouttes (`source` : bas de chacune) à partir du trait `first`. */
  private writeDrops(source: Float64Array, count: number, first: number): void {
    const positions = this.dropPositions.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const j = 6 * (first + i);
      positions[j] = positions[j + 3] = source[3 * i];
      positions[j + 1] = source[3 * i + 1];
      positions[j + 4] = source[3 * i + 1] + RAIN_STREAK_LENGTH;
      positions[j + 2] = positions[j + 5] = source[3 * i + 2];
    }
  }

  /**
   * Opacité des gouttes posées pour la vue courante : mélange du tracé habituel et de celui de
   * biais selon `oblique`. Le rideau n'a que le second, il s'efface donc hors de la plage. De
   * biais, tout le trait prend l'opacité de son sommet, le plus près de sortir du terrain : un
   * dégradé le long du trait laisserait des pixels clairs sur le fond.
   */
  private paintDrops(): void {
    const positions = this.dropPositions.array as Float32Array;
    const colors = this.dropColors.array as Float32Array;
    const weight = this.oblique;
    const count = this.drops + (weight > 0 ? this.curtain : 0);
    for (let i = 0; i < count; i++) {
      const j = 6 * i;
      const top = positions[j + 4];
      const ground =
        weight > 0
          ? weight * rainGroundAlpha(positions[j], top, positions[j + 2], this.camera, this.ground)
          : 0;
      const usual = i < this.drops ? 1 - weight : 0;
      const k = 8 * i;
      colors[k + 3] = ground + usual * rainDropAlpha(positions[j + 1] - this.water.maxY);
      colors[k + 7] = ground + usual * rainDropAlpha(top - this.water.maxY);
    }
    this.dropGeometry.setDrawRange(0, 2 * count);
    this.dropColors.needsUpdate = true;
  }

  /** Écrit le cercle n° `index` (centre, rayon) dans le tampon des ronds vus de biais. */
  private writeObliqueRing(index: number, x: number, y: number, z: number, radius: number): void {
    const positions = this.obliquePositions.array as Float32Array;
    let v = index * RING_VERTICES * 3;
    for (let k = 0; k < RING_VERTICES; k++) {
      const point = CIRCLE[(k >> 1) + (k & 1)];
      positions[v] = x + radius * point[0];
      positions[v + 1] = y;
      positions[v + 2] = z + radius * point[1];
      v += 3;
    }
  }

  /** Écrit le cercle n° `index` (centre, rayon) dans le tampon des positions des ronds. */
  private writeRing(index: number, x: number, y: number, z: number, radius: number): void {
    const positions = this.ripplePositions.array as Float32Array;
    let v = index * RING_VERTICES * 3;
    // Segment s : du sommet s au sommet s + 1 du cercle.
    for (let k = 0; k < RING_VERTICES; k++) {
      const point = CIRCLE[(k >> 1) + (k & 1)];
      positions[v] = x + radius * point[0];
      positions[v + 1] = y;
      positions[v + 2] = z + radius * point[1];
      v += 3;
    }
  }

  /** Donne la couleur `color` à tous les sommets du cercle n° `index` des ronds. */
  private paintRing(index: number, color: Color): void {
    const colors = this.rippleColors.array as Float32Array;
    let v = index * RING_VERTICES * 3;
    for (let k = 0; k < RING_VERTICES; k++) {
      colors[v] = color.r;
      colors[v + 1] = color.g;
      colors[v + 2] = color.b;
      v += 3;
    }
  }
}
