import { DOCUMENT, Injectable, InjectionToken, inject, signal } from '@angular/core';

import { createFallbackStore, type KeyValueStore } from '../commands-help/commands-help-store';
import { TOUR_TIPS } from './tour-tips';

/**
 * Clé de l'accueil à deux portes (#917), hors de la sauvegarde du bac. Versionnée comme celle du
 * guide du débutant : passer à `.v2` rouvrirait l'accueil une fois chez tout le monde.
 */
export const WELCOME_STORAGE_KEY = 'aqfish.accueil.v1';
/** Clé de la prise en main en trois bulles (#917). */
export const TOUR_STORAGE_KEY = 'aqfish.prise-en-main.v1';

/** Valeur stockée une fois l'accueil passé, ou les bulles vues ou passées. */
export const WELCOME_SEEN = 'vu';
/** Bulles à montrer : l'accueil vient d'être quitté, pas encore les bulles (reprise au rechargement). */
export const TOUR_PENDING = 'a-voir';

/** `localStorage` de la fenêtre, `null` s'il est inaccessible (l'accès lui-même peut lever). */
function windowStorage(): Storage | null {
  try {
    return inject(DOCUMENT).defaultView?.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Magasin de l'accueil et des bulles (remplaçable dans les tests), repli en mémoire. */
export const WELCOME_STORE = new InjectionToken<KeyValueStore>('WELCOME_STORE', {
  providedIn: 'root',
  factory: () => createFallbackStore(windowStorage()),
});

/**
 * État de l'accueil à deux portes et de la prise en main (#917, `docs/EDITION-GRAND-PUBLIC.md`
 * § 3, ADR 0210). À la toute première visite (ni accueil ni guide du débutant déjà vus),
 * l'accueil s'ouvre à la place du guide ; le quitter, par l'une ou l'autre porte, lance les
 * trois bulles, une seule fois. Les « Réglages » rouvrent l'accueil (bouton « Accueil » de
 * l'en-tête) ; le lien « Prise en main » de l'aide-mémoire « Commandes » relance les bulles.
 */
@Injectable({ providedIn: 'root' })
export class WelcomeState {
  private readonly store = inject(WELCOME_STORE);

  /** Accueil affiché. */
  readonly open = signal(false);
  /** Bulle affichée (indice dans `TOUR_TIPS`), `null` : aucune. */
  readonly tip = signal<number | null>(null);

  /**
   * Au démarrage de l'interface : ouvre l'accueil si `newVisitor` (le guide du débutant n'a
   * jamais été vu) et qu'il n'a jamais été passé, sinon reprend des bulles laissées en attente.
   * Renvoie `true` si l'accueil s'est ouvert (le guide ne doit alors pas s'ouvrir).
   */
  startup(newVisitor: boolean): boolean {
    if (newVisitor && this.store.read(WELCOME_STORAGE_KEY) !== WELCOME_SEEN) {
      this.open.set(true);
      return true;
    }
    if (this.store.read(TOUR_STORAGE_KEY) === TOUR_PENDING) {
      this.tip.set(0);
    }
    return false;
  }

  /** Rouvre l'accueil (bouton « Accueil » des « Réglages ») ; les bulles en cours se referment. */
  show(): void {
    this.tip.set(null);
    this.open.set(true);
  }

  /**
   * Quitte l'accueil (porte choisie ou Échap) et le mémorise ; les bulles suivent si elles
   * n'ont jamais été vues.
   */
  leave(): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.store.write(WELCOME_STORAGE_KEY, WELCOME_SEEN);
    if (this.store.read(TOUR_STORAGE_KEY) !== WELCOME_SEEN) {
      this.store.write(TOUR_STORAGE_KEY, TOUR_PENDING);
      this.tip.set(0);
    }
  }

  /** « Revoir la prise en main » : les bulles reprennent à la première. */
  replayTour(): void {
    this.open.set(false);
    this.tip.set(0);
  }

  /** Bulle suivante ; après la dernière, la prise en main est finie. */
  next(): void {
    const tip = this.tip();
    if (tip === null) {
      return;
    }
    if (tip + 1 < TOUR_TIPS.length) {
      this.tip.set(tip + 1);
    } else {
      this.skip();
    }
  }

  /** « Passer » ou Échap : les bulles se referment et ne reviennent plus d'elles-mêmes. */
  skip(): void {
    this.tip.set(null);
    this.store.write(TOUR_STORAGE_KEY, WELCOME_SEEN);
  }
}
