/**
 * Fonctionnement hors ligne (#921, ADR 0213) : enregistrement du service worker
 * (`public/sw.js`) et envoi des fichiers déjà chargés, que le worker garde en cache. Après une
 * première visite, l'application se recharge sans réseau. Dépendances du navigateur injectées
 * pour les tests ; tout échec est silencieux (l'application marche en ligne sans worker).
 */

/** Adresse du worker, relative à `<base href>` : son périmètre couvre toute l'application. */
export const SERVICE_WORKER_URL = 'sw.js';

/** Message envoyé au worker : fichiers chargés avant qu'il ne contrôle la page. */
export const PRECACHE_MESSAGE = 'aqfish-precache';

/**
 * Attribut posé sur `<html>` quand le worker a gardé les fichiers de la page : l'application
 * peut alors se recharger hors ligne. Contrat des tests de bout en bout.
 */
export const OFFLINE_READY_ATTRIBUTE = 'data-aqfish-hors-ligne';
export const OFFLINE_READY_VALUE = 'pret';

/** Taille du tampon des mesures de chargement (fichiers relevés pour le worker). */
const RESOURCE_BUFFER_SIZE = 2000;

/** Sous-ensemble de `ServiceWorkerContainer` utilisé ici. */
export interface WorkerContainer {
  register(url: string): Promise<unknown>;
  readonly ready: Promise<{ readonly active: WorkerTarget | null }>;
  /** Worker qui contrôle la page, `null` tant qu'il ne l'a pas prise. */
  readonly controller: unknown;
  addEventListener(type: 'controllerchange', listener: () => void): void;
}

/** Worker actif : reçoit un message et un port de réponse. */
export interface WorkerTarget {
  postMessage(message: unknown, transfer: Transferable[]): void;
}

/** Environnement du navigateur nécessaire à l'enregistrement. */
export interface OfflineEnvironment {
  /** `navigator.serviceWorker`, `null` si absent (navigateur ancien, contexte non sécurisé). */
  readonly container: WorkerContainer | null;
  /** Adresses des fichiers déjà chargés par la page (scripts, styles, polices…). */
  loadedResources(): readonly string[];
  /** Appelé quand le worker a gardé ces fichiers. */
  onReady(): void;
  /** Attente en millisecondes (`setTimeout`, remplacé dans les tests). */
  wait(ms: number): Promise<void>;
}

/** Intervalle de relevé des fichiers chargés en attendant que la page ait fini d'en charger. */
export const SETTLE_STEP_MS = 1000;
/** Nombre maximal de relevés : au-delà, la liste est envoyée telle quelle. */
const SETTLE_MAX_STEPS = 30;

/** Adresses des ressources chargées par la page, d'après `performance`. */
export function loadedResourceUrls(performance: Pick<Performance, 'getEntriesByType'>): string[] {
  return performance.getEntriesByType('resource').map((entry) => entry.name);
}

/**
 * Enregistre le worker puis lui envoie les fichiers chargés. Renvoie `false` sans worker
 * possible ou si l'enregistrement échoue, `true` quand le worker a confirmé la mise en cache.
 */
export async function registerOfflineSupport(env: OfflineEnvironment): Promise<boolean> {
  if (!env.container) {
    return false;
  }
  try {
    await env.container.register(SERVICE_WORKER_URL);
    const { active } = await env.container.ready;
    if (!active) {
      return false;
    }
    // Les fichiers demandés avant que le worker ne prenne la page lui échappent : la liste est
    // relevée après, une fois les chargements en cours terminés ; les suivants passent par lui.
    await whenControlled(env.container);
    await sendPrecache(active, await settledResources(env));
    env.onReady();
    return true;
  } catch {
    return false;
  }
}

/** Attend que la page soit contrôlée par un worker (`clients.claim` à sa première activation). */
function whenControlled(container: WorkerContainer): Promise<void> {
  if (container.controller) {
    return Promise.resolve();
  }
  return new Promise((resolve) => container.addEventListener('controllerchange', resolve));
}

/** Fichiers chargés, relevés quand leur nombre ne bouge plus d'un relevé au suivant. */
async function settledResources(env: OfflineEnvironment): Promise<readonly string[]> {
  let urls = env.loadedResources();
  for (let step = 0; step < SETTLE_MAX_STEPS; step++) {
    await env.wait(SETTLE_STEP_MS);
    const next = env.loadedResources();
    if (next.length === urls.length) {
      return next;
    }
    urls = next;
  }
  return urls;
}

/** Envoie la liste au worker et attend sa réponse. */
function sendPrecache(worker: WorkerTarget, urls: readonly string[]): Promise<void> {
  const channel = new MessageChannel();
  const done = new Promise<void>((resolve) => {
    channel.port1.onmessage = () => {
      channel.port1.close();
      resolve();
    };
  });
  worker.postMessage({ type: PRECACHE_MESSAGE, urls: [...urls] }, [channel.port2]);
  return done;
}

/** Branche le hors-ligne sur la fenêtre, une fois la page chargée. */
export function startOfflineSupport(win: Window): void {
  // Tampon des mesures de chargement : 250 entrées par défaut, moins que les fichiers d'un build
  // de développement ; une entrée perdue serait un fichier absent hors ligne.
  win.performance.setResourceTimingBufferSize?.(RESOURCE_BUFFER_SIZE);
  const start = () =>
    void registerOfflineSupport({
      container: 'serviceWorker' in win.navigator ? win.navigator.serviceWorker : null,
      loadedResources: () => loadedResourceUrls(win.performance),
      onReady: () =>
        win.document.documentElement.setAttribute(OFFLINE_READY_ATTRIBUTE, OFFLINE_READY_VALUE),
      wait: (ms) => new Promise((resolve) => win.setTimeout(resolve, ms)),
    });
  if (win.document.readyState === 'complete') {
    start();
  } else {
    win.addEventListener('load', start, { once: true });
  }
}
