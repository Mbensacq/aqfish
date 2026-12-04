import { bootstrapApplication } from '@angular/platform-browser';
import type { Type } from '@angular/core';
import { appConfig } from './app/app.config';
import { EMBED_DOCUMENT_CLASS, isEmbedFragment } from './app/ui/embed/embed-mode';
import { startOfflineSupport } from './app/ui/offline/offline-support';

/**
 * Composant racine : le module intégrable « avant d'acheter » pour `#integrer` (#918,
 * ADR 0211), le simulateur sinon. Chacun est chargé à part : le module ne télécharge ni la
 * scène 3D ni Three.js.
 */
async function rootComponent(): Promise<Type<unknown>> {
  if (!isEmbedFragment(window.location.hash)) {
    return (await import('./app/app')).App;
  }
  const { EmbedPage } = await import('./app/ui/embed/embed-page');
  document.documentElement.classList.add(EMBED_DOCUMENT_CLASS);
  document.querySelector('app-root')?.replaceWith(document.createElement('app-embed'));
  return EmbedPage;
}

rootComponent()
  .then((root) => bootstrapApplication(root, appConfig))
  .catch((err) => console.error(err));

// Hors ligne (#921, ADR 0213) : après une première visite, l'application se recharge sans réseau.
startOfflineSupport(window);
