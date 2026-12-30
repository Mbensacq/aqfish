# 0218 — Le gourami monte respirer l'air en surface

- Statut : acceptée
- Date : 2026-12-22
- Auteur : Dev

## Contexte

Issue #1325 : les gouramis nain et miel ont un organe labyrinthe et viennent respirer l'air
en surface. Ils avaient déjà une brève remontée aléatoire (`depth.ascentRate`, 4 s), arrêtée
sous la surface. Il fallait que le geste aille jusqu'à la surface, sans changer la nage des
autres espèces, en gardant la priorité de la nourriture, la défense du territoire et le nid de
bulles.

## Décision

- **Même excursion que le corydora** (ADR 0216) : `gourami` et `miel` rejoignent
  `AIR_BREATHERS` (`sim/air-gulp.ts`). Aucun champ d'état ni tirage nouveau : le tirage de
  déclenchement existait déjà pour ces deux espèces, et il a lieu à chaque pas comme avant.
- **Durée** : `ascentDuration` passe de 4 à 30 s (gourami nain, plus bas dans la colonne) et à
  20 s (miel). La montée en occupe la moitié au plus ; elle finit à la surface (sonde : 4 s ne
  suffisaient presque jamais, 19 excursions sur 20 touchent la surface à 30 s pour le nain).
  La fréquence ne change pas (1/90 et 1/75 s).
- **Territoire** : pendant une excursion, le gourami nain n'a pas de point visé de territoire
  (`world-behavior-targets.ts`). Sinon ce point, pris pour une cible, coupait l'excursion
  (`nextGulpAscent`) avant la surface. Le territoire reprend dès la fin de l'excursion. La
  fouille du corydora ne change pas.
- **Geste de rendu** : `airGulpNod` (`sim/air-gulp.ts`, pur) ajoute un hochement museau vers
  le haut pendant la montée des poissons à labyrinthe, multiplié par le réglage
  « Réduire les mouvements » (`MotionFactors.behaviorGesture`), nul à 0. La simulation
  ne le lit jamais.

Vitesse, durée et fréquence : approximations de jeu (la fiche le dit).

## Options écartées

- **Calendrier sans état de `sim/behaviors.ts`** (critère commun de l'issue) : il aurait fallu
  un second calendrier par espèce à côté du territoire, et une seconde excursion vers la
  surface à côté de celle du corydora. L'excursion existante ne prend aucun tirage de plus et
  aucun état nouveau ; le déterminisme est testé (même graine, même bac au bit près).
- **Suspendre le territoire à tout moment de l'excursion, corydora compris** : changeait la
  fouille du corydora quand un granulé se pose pendant sa montée.

## Conséquences

- Empreintes changées pour les bacs qui contiennent un gourami seulement (PR).
- Les bulles et rides en surface restent à faire (#1326).
