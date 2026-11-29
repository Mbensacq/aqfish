import {
  COARSE_PIXELS_STORAGE_KEY,
  DEFAULT_RENDER_FILTER,
  RENDER_FILTER_STORAGE_KEY,
  type RenderFilter,
} from '../../core/render-filter/render-filter';
import type { RenderQuality } from '../../render/render-quality';
import { FINE_QUALITY, renderQuality, SIMPLE_QUALITY } from '../../render/render-quality';

/**
 * Mode « faible capacité » (ADR 0194) : choix mémorisé à part de la sauvegarde du monde, et
 * qualité de rendu du démarrage. Module pur : lecture et écriture tolérantes, le stockage (en
 * pratique `localStorage`) est injecté et peut manquer ou lever une exception.
 */

/** Clé du choix mémorisé dans le stockage du navigateur. */
export const LOW_CAPACITY_STORAGE_KEY = 'aqfish.faible-capacite';

/** Valeur mémorisée quand le mode est actif ; toute autre valeur : qualité normale. */
const ON_VALUE = 'active';

/** Paramètre d'URL qui impose la qualité (`qualite=fine` ou `qualite=faible`), captures comprises. */
export const QUALITY_PARAM = 'qualite';

/** Sous-ensemble de `Storage` utilisé ici (remplaçable par un double dans les tests). */
export interface LowCapacityStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Vrai si le mode faible capacité a été choisi ; faux sans choix ou sans stockage lisible. */
export function readStoredLowCapacity(storage: LowCapacityStorage | null): boolean {
  if (!storage) {
    return false;
  }
  try {
    return storage.getItem(LOW_CAPACITY_STORAGE_KEY) === ON_VALUE;
  } catch {
    return false;
  }
}

/** Mémorise le choix. Renvoie `false` si le stockage est indisponible ou refuse l'écriture. */
export function writeStoredLowCapacity(
  storage: LowCapacityStorage | null,
  enabled: boolean,
): boolean {
  if (!storage) {
    return false;
  }
  try {
    storage.setItem(LOW_CAPACITY_STORAGE_KEY, enabled ? ON_VALUE : 'coupe');
    return true;
  } catch {
    return false;
  }
}

/** Contexte du démarrage qui décide de la qualité. */
export interface QualityContext {
  /** Valeur de `qualite=` dans l'URL, `null` si absente. */
  readonly param: string | null;
  /** Mode capture (`capture=1`) : images reproductibles. */
  readonly capture: boolean;
  /** Navigateur piloté par un automate (`navigator.webdriver`), tests de bout en bout. */
  readonly automated: boolean;
  /** Vue fond d'écran (`fond=1`) : peu d'images par seconde, aucune adaptation possible. */
  readonly wallpaper: boolean;
  /** Mode faible capacité mémorisé. */
  readonly lowCapacity: boolean;
}

/**
 * Qualité du démarrage : `qualite=` prime ; sinon les captures, les navigateurs pilotés et le
 * fond d'écran gardent le rendu d'avant (`SIMPLE_QUALITY`) pour rester reproductibles et
 * légers ; sinon
 * le mode faible capacité mémorisé, ou la qualité fine.
 */
export function startupQuality(context: QualityContext): RenderQuality {
  if (context.param === 'fine') {
    return FINE_QUALITY;
  }
  if (context.param === 'faible') {
    return SIMPLE_QUALITY;
  }
  if (context.capture || context.automated || context.wallpaper || context.lowCapacity) {
    return SIMPLE_QUALITY;
  }
  return FINE_QUALITY;
}

/**
 * Clé du choix « Pixel art » pour la qualité courante (ADR 0195) : en qualité fine, le bouton
 * ne fait plus que grossir les pixels et son choix est rangé à part.
 */
export function renderFilterStorageKey(): string {
  return renderQuality().paletteAlways ? COARSE_PIXELS_STORAGE_KEY : RENDER_FILTER_STORAGE_KEY;
}

/** Filtre sans choix mémorisé : rendu fin en qualité fine, pixel art sinon (ADR 0195). */
export function defaultRenderFilter(): RenderFilter {
  return renderQuality().paletteAlways ? 'aucun' : DEFAULT_RENDER_FILTER;
}
