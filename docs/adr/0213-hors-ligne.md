# 0213 — Hors ligne : service worker écrit à la main, précache généré au build

- Statut : acceptée
- Date : 2026-12-04
- Auteur : Dev, cycle 375, issue #921 (Grand public 10/11)

## Contexte

`docs/EDITION-GRAND-PUBLIC.md` § 9 veut une application web installable, utilisable hors ligne
après une première visite : les vieux PC de collège et les réseaux filtrés sont une cible
prioritaire. L'application est un build Angular statique servi par GitHub Pages sous
`/aqfish/` (`--base-href`, `release.yml`), sans routeur, avec des fragments chargés à la
demande (scène, Three.js, moteur physique de l'éditeur de 4,3 Mo, ADR 0046). Les tests de bout
en bout tournent sur un build de **développement** (`ng build --configuration development` en
CI, `ng serve` en local), qui ne passe pas par `postbuild`.

## Décision

1. **Worker écrit à la main**, `public/sw.js` (copié tel quel dans le build), sans dépendance.
   Il ne sert que les requêtes `GET` de son périmètre (le dossier de l'application) :
   - navigation : réseau d'abord, la réponse HTML est gardée comme page d'accueil ; hors ligne,
     toute navigation reçoit la page d'accueil (l'application lit ses paramètres dans l'URL) ;
   - fichier dont le nom porte une empreinte (`-ABCD1234.js|css`) : cache d'abord (jamais
     modifié) ;
   - autre fichier : réseau d'abord, cache en repli. En ligne, tout reste à jour ; aucune
     requête vers un autre site n'est interceptée, aucune n'est émise.
   Le cache est lu sans tenir compte de `Vary` (`ignoreVary`) : un script de module est
   demandé avec un en-tête `Origin` que la requête du worker n'a pas, et un serveur qui répond
   `Vary: Origin` (serveur de développement) ou `Vary: Accept-Encoding` le rendrait introuvable.
2. **Précache généré au build** : `scripts/generer-precache.mjs` (`postbuild`, donc aussi pour
   Pages) remplace dans `dist/…/sw.js` la ligne `PRECACHE` par la liste des fichiers du build
   (sans cartes des sources, textes de licence, image de partage, page et worker) et `VERSION`
   par une empreinte de leurs noms et contenus. Il échoue si un script ou une feuille de style
   de `index.html` manque à la liste. Les fichiers de plus de 2 Mo (moteur physique de
   l'éditeur) n'y sont pas : ils sont gardés à leur premier usage. Le moteur manquant hors ligne
   est déjà prévu (pose sur le sable avec un message, ADR 0046).
3. **Fichiers déjà chargés** : la page n'est pas contrôlée par le worker à la première visite.
   Une fois que le worker contrôle la page (`controllerchange`) et que le nombre de ressources
   chargées ne bouge plus d'une seconde à l'autre (chargements commencés avant lui terminés),
   `ui/offline/offline-support.ts` lui envoie leur liste
   (`performance.getEntriesByType('resource')`, tampon porté à 2 000 entrées) ; il les met en
   cache et répond, puis
   la page pose `data-aqfish-hors-ligne="pret"` sur `<html>` (contrat des tests). Cela suffit
   au hors-ligne d'un build de développement, dont la liste de précache est vide.
4. **Mise à jour sans rechargement forcé** : un nouveau build change le worker ; le navigateur
   l'installe et il attend la fermeture des pages ouvertes (pas de `skipWaiting`), puis efface
   les caches `aqfish-*` d'une autre version. La première installation prend aussitôt la page
   (`clients.claim`) pour garder les fragments chargés ensuite.
5. **Installable** : `public/manifest.webmanifest` (nom, `display: standalone`, `start_url` et
   `scope` relatifs `./`, couleurs de la charte), icônes 192 et 512 px tirées du dessin de
   l'icône (`scripts/generer-icone.mjs`), lien dans `index.html`. `scripts/manifeste.test.mjs`
   le vérifie.
6. **Tests** : les service workers sont bloqués dans Playwright (`serviceWorkers: 'block'`),
   sauf dans `e2e/hors-ligne.spec.ts` : un worker intercepterait les requêtes avant
   `page.route` (`blockEngine`) et garderait des fichiers d'un test à l'autre. Captures
   inchangées.
7. Le mode faible capacité (ADR 0194) et la sauvegarde sont lus dans `localStorage` : rien à
   faire pour eux hors ligne ; un test e2e le vérifie.

## Options écartées

- **`@angular/service-worker`** : dépendance et configuration (`ngsw-config.json`) de plus,
  manifeste généré seulement par le build de production, donc rien en e2e ; stratégie de mise à
  jour à piloter par `SwUpdate`. Le besoin (précache d'une liste, deux stratégies) tient en une
  centaine de lignes.
- **Workbox** : même raison, plus une chaîne de build à ajouter.
- **Cache à l'exécution seul, sans liste** : la page d'accueil et le bundle initial, chargés
  avant le worker, ne seraient jamais gardés, et les fragments non visités (bassin, récif…)
  manqueraient hors ligne.
- **Cache d'abord pour la page d'accueil** : plus rapide, mais une version publiée ne
  s'afficherait qu'à la deuxième visite.

## Conséquences

- Après une première visite en ligne, l'application se recharge sans réseau ; elle s'installe
  depuis le navigateur (Chrome, Edge) comme une application.
- Le premier chargement télécharge en arrière-plan les fragments de l'application (environ la
  taille du build hors moteur physique), une seule fois par version.
- Un fichier ajouté dans `public/` est précaché d'office ; un fichier lourd à ne pas précacher
  s'ajoute aux exclusions de `generer-precache.mjs`.
- `servir-dist.mjs` sert le manifeste avec son type (`application/manifest+json`).
