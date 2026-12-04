/**
 * Module intégrable « avant d'acheter » (#918, ADR 0211) : page autonome choisie par le
 * fragment de l'adresse, le déploiement étant statique (aucune route côté serveur).
 */

/** Fragment qui ouvre le module intégrable à la place du simulateur. */
export const EMBED_FRAGMENT = '#integrer';

/** Classe posée sur `<html>` en mode intégré : la page défile, à hauteur de son contenu. */
export const EMBED_DOCUMENT_CLASS = 'aqfish-integre';

/**
 * Type du message `postMessage` envoyé au site parent quand la hauteur du module change.
 * Seule donnée transmise : la hauteur en pixels (`hauteur`). Contrat public, documenté dans
 * `docs/INTEGRATION-ASSOCIATIONS.md` : ne pas le renommer.
 */
export const EMBED_HEIGHT_MESSAGE = 'aqfish:hauteur';

/** Message de hauteur envoyé au site parent. */
export interface EmbedHeightMessage {
  readonly type: typeof EMBED_HEIGHT_MESSAGE;
  readonly hauteur: number;
}

/** Vrai si le fragment `hash` (avec son `#`) demande le module intégrable. */
export function isEmbedFragment(hash: string): boolean {
  return hash === EMBED_FRAGMENT;
}

/** Adresse du bac complet : l'adresse du module sans requête ni fragment. */
export function fullTankUrl(location: Pick<Location, 'origin' | 'pathname'>): string {
  return `${location.origin}${location.pathname}`;
}

/** Message de hauteur pour `heightPixels`, arrondi au pixel supérieur. */
export function embedHeightMessage(heightPixels: number): EmbedHeightMessage {
  return { type: EMBED_HEIGHT_MESSAGE, hauteur: Math.ceil(Math.max(0, heightPixels)) };
}
