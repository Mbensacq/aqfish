# 0210 — Accueil à deux portes et prise en main en trois bulles

- Statut : acceptée
- Date : 2026-12-03
- Auteur : Dev, cycle 366, issue #917 (lot 6 de l'édition grand public)

## Contexte

`docs/EDITION-GRAND-PUBLIC.md` § 3 demande, à l'ouverture, deux portes (« Préparer mon futur
bac », « Explorer un bac ») puis une prise en main en trois bulles, affichées une seule fois et
réaffichables. Jusqu'ici l'application s'ouvrait sur le bac et, à la première visite, sur le
guide du débutant (ADR 0072). Les 143 fichiers e2e et le banc de captures ouvrent l'application
avec un stockage où seul le guide est marqué vu (`playwright.config.ts`).

## Décision

1. **Toute première visite = aucun guide vu et aucun accueil passé.** `WelcomeState.startup`
   (`ui/welcome/welcome-state.ts`) ouvre l'accueil seulement si `aqfish.guide-debutant.v1` et
   `aqfish.accueil.v1` sont absents. L'accueil remplace alors le guide, compté comme vu
   (`BeginnerGuideState.markSeen`) : il ne s'ouvrira pas à la visite suivante et reste dans le
   wiki et sous les alertes. Les visiteurs d'avant l'accueil (guide déjà vu) ne le voient pas
   d'eux-mêmes ; les e2e et les captures non plus, sans rien changer au banc.
2. **Deux portes, rien de dupliqué** (`ui/welcome/welcome.ts`) : « Préparer mon futur bac »
   affiche le verdict « avant d'acheter » existant (`ui/purchase-verdict`, ADR 0206, 0209) ;
   « Explorer un bac » propose les cinq milieux et passe par le changement d'environnement
   existant (`AquariumHost.setEnvironment`, ADR 0063), qui part du bac de départ stable du
   milieu (#914). Dialogue modal (voile, focus gardé, Échap = explorer le bac affiché).
3. **Bulles** (`ui/welcome/guided-tour.ts`, textes dans `tour-tips.ts`) : une à la fois, non
   modales, sans voile ni animation ; « Suivant », « Passer », Échap. Clé
   `aqfish.prise-en-main.v1` : `a-voir` dès l'accueil quitté (reprise si on recharge avant la
   fin), `vu` une fois finies ou passées.
4. **Réaffichage** : « Prise en main » dans l'en-tête de l'aide-mémoire « Commandes » (une ligne
   de plus le ferait défiler à 1280 × 720, `e2e/cadrage-panneaux-commandes.spec.ts`) ; « Accueil »
   dans l'en-tête de « Réglages », après « À propos » (qui reste le premier arrêt de Tab).
5. **Reprise** : rien de nouveau ; la sauvegarde automatique rend le bac laissé au rechargement.

## Options écartées

- **Accueil dès que sa clé est absente** : il serait apparu chez tous les utilisateurs actuels et
  dans tous les e2e (il aurait fallu une clé de plus dans le banc et un accueil surprise pour des
  bacs déjà soignés depuis des semaines).
- **Accueil puis guide du débutant puis bulles** : trois couches d'accueil d'affilée ; le guide
  reste à la demande.
- **Bulles accrochées à chaque contrôle** (flèches vers « Réglages »…) : la position des
  contrôles change avec la largeur d'écran et les panneaux ouverts ; une bulle centrée qui nomme
  le contrôle suffit et ne casse aucun cadrage.

## Conséquences

- `e2e/guide-debutant.spec.ts` (première visite) pose désormais la clé de l'accueil : il teste le
  guide d'un visiteur qui a déjà passé l'accueil. `e2e/accueil.spec.ts` couvre la première visite.
- Un test qui veut la toute première visite part d'un stockage vide et passe par l'accueil.
- Les textes de l'accueil et des bulles sont en dur, comme le reste de l'interface, jusqu'au lot
  d'internationalisation (#920).
