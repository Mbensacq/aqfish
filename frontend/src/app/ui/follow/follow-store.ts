import { Injectable, signal } from '@angular/core';

import type { SpeciesId } from '../../sim/species';

/** Animal suivi par la caméra (#893) : son espèce, et son identifiant une fois choisi. */
export interface FollowRequest {
  readonly species: SpeciesId;
  /** Identifiant de l'animal suivi, `null` jusqu'à l'image qui le choisit (`FramePainter`). */
  readonly id: number | null;
}

/**
 * Suivi d'un animal par la caméra (issue #893) : demandé par la tuile ou la fiche de l'espèce
 * (« Suivre »), mené par la boucle d'images (`FramePainter`), arrêté par « Arrêter de suivre »,
 * Échap, un geste sur la vue, un préréglage ou la mort de l'animal. État de vue seulement :
 * jamais sauvegardé ni partagé.
 */
@Injectable({ providedIn: 'root' })
export class FollowStore {
  /** Animal suivi, `null` sans suivi. */
  readonly request = signal<FollowRequest | null>(null);

  /** Suit le premier animal vivant de `species` (choisi à l'image suivante). */
  follow(species: SpeciesId): void {
    this.request.set({ species, id: null });
  }

  /** Fixe l'animal choisi pour la demande en cours (sans effet si elle a changé). */
  lock(species: SpeciesId, id: number): void {
    const current = this.request();
    if (current !== null && current.species === species && current.id === null) {
      this.request.set({ species, id });
    }
  }

  /** Arrête le suivi. */
  stop(): void {
    this.request.set(null);
  }
}
