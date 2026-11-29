import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

import {
  QUALITY_PARAM,
  readStoredLowCapacity,
  startupQuality,
  writeStoredLowCapacity,
  type LowCapacityStorage,
} from './render-quality-pref';
import { onLowCapacitySuggestion, setRenderQuality } from '../../render/render-quality';

/** `localStorage` de la fenêtre, `null` s'il est inaccessible (l'accès lui-même peut lever). */
function windowStorage(win: Window | null): LowCapacityStorage | null {
  try {
    return win?.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Mode « faible capacité » (ADR 0194) : décide de la qualité du rendu au démarrage (avant la
 * création de la vue : `applyStartup`, appelé par le composant racine), l'expose aux réglages (section
 * « Affichage ») et relaie la proposition faite quand l'image rame au pixel le plus gros.
 * Changer de mode recharge la page (la sauvegarde automatique est écrite au départ).
 */
@Injectable({ providedIn: 'root' })
export class RenderQualityState {
  private readonly win = inject(DOCUMENT).defaultView;
  private readonly storage = windowStorage(this.win);

  /** Vrai si le mode faible capacité est choisi (graphismes simples). */
  readonly lowCapacity = signal(readStoredLowCapacity(this.storage));
  /** Vrai quand l'image rame encore au pixel le plus gros : le mode est proposé. */
  readonly suggested = signal(false);

  /**
   * Règle la qualité du rendu du démarrage (`startupQuality`) et écoute la proposition du mode
   * faible. Appelé une fois par le composant racine, avant la création de la vue ; jamais par
   * les réglages, pour que leurs tests ne touchent pas à la qualité globale.
   */
  applyStartup(): void {
    const search = new URLSearchParams(this.win?.location.search ?? '');
    setRenderQuality(
      startupQuality({
        param: search.get(QUALITY_PARAM),
        capture: search.get('capture') === '1',
        automated: this.win?.navigator.webdriver === true,
        wallpaper: search.get('fond') === '1',
        lowCapacity: this.lowCapacity(),
      }),
    );
    onLowCapacitySuggestion(() => this.suggested.set(!this.lowCapacity()));
  }

  /** Active ou coupe le mode, le mémorise et recharge la page pour l'appliquer. */
  setLowCapacity(enabled: boolean): void {
    if (enabled === this.lowCapacity()) {
      return;
    }
    this.lowCapacity.set(enabled);
    this.suggested.set(false);
    writeStoredLowCapacity(this.storage, enabled);
    this.win?.location.reload();
  }

  /** « Plus tard » : la proposition disparaît pour la session. */
  dismissSuggestion(): void {
    this.suggested.set(false);
  }
}
