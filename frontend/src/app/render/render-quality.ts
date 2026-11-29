import type { RenderFilter } from '../core/render-filter/render-filter';
import { PIXEL_SIZE } from './pixel-art';

/**
 * Qualité du rendu (ADR 0193 et 0194) : finesse des poissons et taille du pixel de scène.
 *
 * - `fishDetail` : `simple`, les gabarits dessinés à la main (mode faible capacité, tests,
 *   captures) ; `fin`, les silhouettes générées à finesse ×3 quand l'espèce en a une.
 * - `pixelSize` : pixels CSS par pixel de scène (1 à 3). Lue à chaque image par le pipeline
 *   (`frame-pipeline.ts`), qui recrée ses cibles quand elle change.
 *
 * État de module, réglé une fois au démarrage par `RenderQualityState` (avant la création de
 * la vue), puis par la taille de pixel adaptative (`observeFrame`). Valeurs par défaut : le
 * rendu d'avant l'ADR 0194, pour que tests et captures n'en dépendent pas.
 */

export type FishDetail = 'simple' | 'fin';

/** Tailles de pixel possibles, de la plus fine à la plus grossière. */
export const PIXEL_SIZES = [1, 2, 3] as const;
export type PixelSize = (typeof PIXEL_SIZES)[number];

export interface RenderQuality {
  readonly fishDetail: FishDetail;
  readonly pixelSize: PixelSize;
  /** Vrai si la taille du pixel grossit d'elle-même quand l'image rame. */
  readonly adaptive: boolean;
  /**
   * Vrai si les couleurs de la palette s'appliquent toujours (demande de Mathis) : « Pixel
   * art » ne fait plus que grossir les pixels, le rendu direct sans palette disparaît.
   */
  readonly paletteAlways: boolean;
}

/** Rendu d'avant l'ADR 0194 : gabarits à la main, pixel 3, aucune adaptation. */
export const SIMPLE_QUALITY: RenderQuality = {
  fishDetail: 'simple',
  pixelSize: PIXEL_SIZE as PixelSize,
  adaptive: false,
  paletteAlways: false,
};

/** Qualité normale : silhouettes fines, pixel 1, grossi si l'image rame, palette toujours. */
export const FINE_QUALITY: RenderQuality = {
  fishDetail: 'fin',
  pixelSize: 1,
  adaptive: true,
  paletteAlways: true,
};

/**
 * Taille du pixel de scène affichée pour `filter` : en qualité fine, « Pixel art » donne les
 * gros pixels d'avant (`PIXEL_SIZE`), sinon la taille adaptative ; en rendu simple, la taille
 * courante (le filtre « aucun » y garde le rendu direct, `usesDirectRender`).
 */
export function displayedPixelSize(filter: RenderFilter): number {
  return current.paletteAlways && filter === 'pixel' ? PIXEL_SIZE : current.pixelSize;
}

/** Vrai si `filter` rend directement à l'écran, sans palette (rendu simple, filtre « aucun »). */
export function usesDirectRender(filter: RenderFilter): boolean {
  return filter === 'aucun' && !current.paletteAlways;
}

let current: RenderQuality = SIMPLE_QUALITY;

/** Qualité courante. */
export function renderQuality(): RenderQuality {
  return current;
}

/** Seuils de la taille de pixel adaptative (images par seconde, secondes). */
export const ADAPTIVE_THRESHOLDS = {
  /** En dessous, l'image rame : on grossit le pixel. */
  slowFps: 24,
  /** Durée continue sous `slowFps` avant de grossir le pixel. */
  slowSeconds: 3,
  /** Au pixel le plus gros, durée continue sous `slowFps` avant de proposer le mode faible. */
  suggestSeconds: 6,
  /** Intervalle au-delà duquel on ne mesure pas (onglet masqué, pause, chargement). */
  gapMs: 250,
} as const;

/** Effet d'une image mesurée : taille de pixel à appliquer, proposition du mode faible. */
export interface AdaptiveStep {
  readonly pixelSize: PixelSize | null;
  readonly suggestLowCapacity: boolean;
}

const NO_STEP: AdaptiveStep = { pixelSize: null, suggestLowCapacity: false };

/**
 * Taille de pixel adaptative : mesure l'intervalle entre images ; après `slowSeconds` sous
 * `slowFps`, grossit le pixel d'un cran ; au plus gros, propose une seule fois le mode faible
 * capacité. Ne revient jamais à un pixel plus fin pendant la session (pas d'oscillation).
 */
export class AdaptivePixel {
  private last: number | null = null;
  private slowSince: number | null = null;
  private suggested = false;

  /**
   * Mesure une image à `timestamp` (ms) pour la taille de pixel courante `size`. Renvoie le
   * cran à appliquer (`pixelSize` non nul) ou la proposition du mode faible.
   */
  observe(timestamp: number, size: PixelSize): AdaptiveStep {
    const previous = this.last;
    this.last = timestamp;
    if (previous === null) {
      return NO_STEP;
    }
    const dt = timestamp - previous;
    if (!(dt > 0) || dt > ADAPTIVE_THRESHOLDS.gapMs) {
      this.slowSince = null;
      return NO_STEP;
    }
    if (1000 / dt >= ADAPTIVE_THRESHOLDS.slowFps) {
      this.slowSince = null;
      return NO_STEP;
    }
    this.slowSince ??= previous;
    const slowFor = (timestamp - this.slowSince) / 1000;
    const coarser = PIXEL_SIZES.find((s) => s > size);
    if (coarser !== undefined) {
      if (slowFor < ADAPTIVE_THRESHOLDS.slowSeconds) {
        return NO_STEP;
      }
      this.slowSince = null;
      return { pixelSize: coarser, suggestLowCapacity: false };
    }
    if (this.suggested || slowFor < ADAPTIVE_THRESHOLDS.suggestSeconds) {
      return NO_STEP;
    }
    this.suggested = true;
    return { pixelSize: null, suggestLowCapacity: true };
  }
}

let monitor = new AdaptivePixel();

/** Règle la qualité (au démarrage, avant la création de la vue) et repart d'une mesure neuve. */
export function setRenderQuality(quality: RenderQuality): void {
  current = quality;
  monitor = new AdaptivePixel();
}
let suggestListener: (() => void) | null = null;

/** Appelé une fois quand le mode faible capacité mérite d'être proposé. */
export function onLowCapacitySuggestion(listener: (() => void) | null): void {
  suggestListener = listener;
}

/**
 * À chaque image rendue hors capture : applique la taille de pixel adaptative si la qualité
 * courante l'autorise. Le pipeline prend la nouvelle taille à l'image suivante.
 */
export function observeFrame(timestamp: number): void {
  if (!current.adaptive) {
    return;
  }
  const step = monitor.observe(timestamp, current.pixelSize);
  if (step.pixelSize !== null) {
    current = { ...current, pixelSize: step.pixelSize };
  }
  if (step.suggestLowCapacity) {
    suggestListener?.();
  }
}
