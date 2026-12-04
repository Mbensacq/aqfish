import { afterNextRender, DestroyRef, DOCUMENT, ElementRef, inject } from '@angular/core';

import { embedHeightMessage } from './embed-mode';

/**
 * Prévient le site parent de la hauteur de l'hôte du composant courant (#918) : à chaque
 * changement de taille, un message `aqfish:hauteur` (`embed-mode.ts`) part vers la fenêtre
 * parente, qui peut ajuster la hauteur de l'`iframe`. Le message ne porte que la hauteur, d'où
 * la cible `'*'` : le module ne connaît pas l'adresse du site qui l'affiche.
 *
 * À appeler dans un contexte d'injection. Rien n'est envoyé hors `iframe` (la fenêtre est sa
 * propre parente) ni sans `ResizeObserver` (jsdom). Même schéma que `publishHostHeight`.
 */
export function postHostHeightToParent(): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const win = inject(DOCUMENT).defaultView;
  let observer: ResizeObserver | null = null;
  afterNextRender(() => {
    if (win === null || win.parent === win || typeof ResizeObserver === 'undefined') {
      return;
    }
    let last = -1;
    observer = new ResizeObserver(() => {
      const message = embedHeightMessage(host.getBoundingClientRect().height);
      if (message.hauteur !== last) {
        last = message.hauteur;
        win.parent.postMessage(message, '*');
      }
    });
    observer.observe(host);
  });
  inject(DestroyRef).onDestroy(() => observer?.disconnect());
}
