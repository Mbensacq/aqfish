import { Injectable, signal } from '@angular/core';

import type { SpeciesId } from '../../sim/species';

/** Animal désigné sous le pointeur (#919) et point de l'écran où il l'a été (pixels CSS). */
export interface AnimalSpot {
  readonly id: number;
  readonly species: SpeciesId;
  readonly clientX: number;
  readonly clientY: number;
}

/**
 * Temps pendant lequel le cartel reste affiché après que le pointeur a quitté l'animal, en
 * millisecondes de temps réel : de quoi aller cliquer « Fiche ».
 */
export const SPOT_LINGER_MS = 1500;

/**
 * Animal montré par le cartel de survol (issue #919, `docs/EDITION-GRAND-PUBLIC.md` § 4) :
 * désigné par le pointeur (`listenAnimalSpot`), effacé un moment après qu'il l'a quitté, sauf
 * tant que le pointeur est sur le cartel lui-même. État de vue seulement : jamais sauvegardé.
 */
@Injectable({ providedIn: 'root' })
export class AnimalSpotStore {
  /** Animal montré, `null` sans cartel. */
  readonly spot = signal<AnimalSpot | null>(null);
  /** Effacement prévu du cartel. */
  private lingerTimer: ReturnType<typeof setTimeout> | null = null;
  /** Vrai tant que le pointeur est sur le cartel : il ne s'efface pas. */
  private held = false;

  /**
   * Montre `spot`. Le même animal déjà montré garde la place de son cartel (le cartel ne
   * suit pas le pointeur, on peut l'atteindre) ; un effacement prévu est annulé.
   */
  show(spot: AnimalSpot): void {
    this.cancelLinger();
    if (this.spot()?.id !== spot.id) {
      this.spot.set(spot);
    }
  }

  /** Le pointeur ne désigne plus d'animal : le cartel s'efface après `SPOT_LINGER_MS`. */
  leave(): void {
    if (this.spot() === null || this.held || this.lingerTimer !== null) {
      return;
    }
    this.lingerTimer = setTimeout(() => {
      this.lingerTimer = null;
      this.spot.set(null);
    }, SPOT_LINGER_MS);
  }

  /** Pointeur entré sur le cartel (`true`) ou sorti (`false`, l'effacement reprend). */
  hold(held: boolean): void {
    this.held = held;
    if (held) {
      this.cancelLinger();
    } else {
      this.leave();
    }
  }

  /** Efface le cartel tout de suite (choix de « Fiche », bac changé). */
  clear(): void {
    this.cancelLinger();
    this.held = false;
    this.spot.set(null);
  }

  private cancelLinger(): void {
    if (this.lingerTimer !== null) {
      clearTimeout(this.lingerTimer);
      this.lingerTimer = null;
    }
  }
}
