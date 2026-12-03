import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

/**
 * État partagé de la page « À propos » (#922) : ouverte ou non. Les réglages et le parcours
 * « Mon premier aquarium » l'ouvrent ; le dialogue (`AboutPage`) le lit et rend le focus, à la
 * fermeture, à l'élément qui l'avait ouvert.
 */
@Injectable({ providedIn: 'root' })
export class AboutState {
  private readonly document = inject(DOCUMENT);

  /** Dialogue ouvert. */
  readonly open = signal(false);

  /** Élément qui avait le focus à l'ouverture, qui le retrouve à la fermeture. */
  private opener: HTMLElement | null = null;

  show(): void {
    const active = this.document.activeElement;
    this.opener = active instanceof HTMLElement && active !== this.document.body ? active : null;
    this.open.set(true);
  }

  /** Ferme la page et rend le focus à l'élément qui l'avait ouverte, s'il est encore là. */
  hide(): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    const opener = this.opener;
    this.opener = null;
    if (opener?.isConnected) {
      opener.focus({ preventScroll: true });
    }
  }
}
