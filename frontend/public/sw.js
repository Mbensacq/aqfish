// Fonctionnement hors ligne (#921, ADR 0213) : service worker écrit à la main, sans dépendance.
//
// - Installation : met en cache la page d'accueil (la racine du périmètre) et la liste de
//   précache, que `scripts/generer-precache.mjs` écrit dans le build de production à la place
//   des deux constantes ci-dessous (build de développement : liste vide, version « dev »).
// - Page ouverte : la page envoie la liste des fichiers déjà chargés avant que le worker ne la
//   contrôle (message `aqfish-precache`), qu'il met en cache aussi ; il répond quand c'est fait.
// - Requêtes : réseau d'abord (fichiers toujours à jour en ligne), cache en repli hors ligne ;
//   cache d'abord pour les fichiers dont le nom porte une empreinte (jamais modifiés).
//   Toute navigation hors ligne reçoit la page d'accueil (paramètres de l'URL lus par l'appli).
// - Mise à jour : un nouveau build change ce fichier, donc le worker ; il attend que les pages
//   ouvertes soient fermées (aucun rechargement forcé) puis efface l'ancien cache.
// Aucune requête vers un autre site n'est interceptée.

const PRECACHE = []; // liste-precache
const VERSION = 'dev'; // version-precache

const CACHE = `aqfish-${VERSION}`;
const CACHE_PREFIX = 'aqfish-';
const INDEX = new URL('./', self.registration.scope).href;
/** Nom de fichier avec empreinte du build Angular (`chunk-ABCD1234.js`, `main-ABCD1234.js`). */
const HASHED = /-[A-Z0-9]{8}\.(?:js|css)$/;
/**
 * Recherche sans tenir compte de `Vary` : un serveur qui répond `Vary: Origin` (serveur de
 * développement) ou `Vary: Accept-Encoding` rendrait introuvable un script de module (requête
 * avec `Origin`) gardé par une requête du worker (sans).
 */
const MATCH = { ignoreVary: true };

/** Met une réponse en cache si elle est complète et vient de ce site. */
async function store(cache, request, response) {
  if (response.ok && response.status === 200 && response.type === 'basic') {
    await cache.put(request, response.clone());
  }
  return response;
}

/** Met en cache les adresses données (une adresse en échec n'empêche pas les autres). */
async function cacheAll(urls) {
  const cache = await caches.open(CACHE);
  const results = await Promise.allSettled(
    urls.map(async (url) => {
      if (!(await cache.match(url, MATCH))) {
        await store(cache, url, await fetch(url, { cache: 'no-cache' }));
      }
    }),
  );
  return results.filter((result) => result.status === 'fulfilled').length;
}

/** Adresses de ce périmètre seulement, sans fragment. */
function inScope(urls) {
  return urls
    .map((url) => new URL(url, self.registration.scope))
    .filter((url) => url.href.startsWith(self.registration.scope))
    .map((url) => url.href.split('#')[0]);
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    return await store(cache, request, await fetch(request));
  } catch (error) {
    const cached = await cache.match(request, MATCH);
    if (cached) return cached;
    throw error;
  }
}

/** Navigation : page du réseau, gardée comme page d'accueil ; page d'accueil en cache hors ligne. */
async function navigate(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if ((response.headers.get('content-type') ?? '').startsWith('text/html')) {
      await store(cache, INDEX, response);
    }
    return response;
  } catch (error) {
    const cached = await cache.match(INDEX, MATCH);
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, MATCH);
  return cached ?? store(cache, request, await fetch(request));
}

self.addEventListener('install', (event) => {
  event.waitUntil(cacheAll(inScope([INDEX, ...PRECACHE])));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'aqfish-precache' || !Array.isArray(data.urls)) return;
  const reply = event.ports[0];
  event.waitUntil(
    cacheAll(inScope([INDEX, ...data.urls.filter((url) => typeof url === 'string')])).then(
      (count) => reply?.postMessage({ type: 'aqfish-precache-fait', count }),
    ),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (!url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    event.respondWith(navigate(request));
    return;
  }
  event.respondWith(HASHED.test(url.pathname) ? cacheFirst(request) : networkFirst(request));
});
