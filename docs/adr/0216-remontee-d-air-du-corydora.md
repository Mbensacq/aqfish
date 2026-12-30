# 0216 — Remontée d'air du corydora jusqu'à la surface

- Statut : acceptée
- Date : 2026-12-22
- Auteur : Dev

## Contexte

Issue #1324 : le corydora a une respiration intestinale et monte brièvement avaler de l'air en
surface. Le jeu avait déjà une remontée aléatoire des espèces de fond (`depth.ascentRate`,
`ascentDuration`, `fish.ascent`), arrêtée à la limite `soft` de la surface (7 cm sous la
limite dure) ou au bout de 6 s : sommet médian à 56 à 59 % de la hauteur d'eau. Il fallait
achever ce geste sans en ajouter un second, sans changer la nage des autres espèces au bit
près, et garder la priorité de la nourriture.

## Décision

- **Espèces concernées** : `AIR_BREATHERS` dans `sim/air-gulp.ts` (le corydora seul). Les
  autres espèces à remontée gardent le code d'avant, tirage compris.
- **État sans champ nouveau** : `fish.ascent` compte toute l'excursion (`ascentDuration`,
  24 s pour le corydora). Au-dessus de la moitié, montée à l'inclinaison maximale ; à la limite
  dure moins `SURFACE_TOUCH` (5 mm), ou la moitié écoulée, `ascent` passe à la moitié : descente
  à l'inclinaison maximale (`SwimStep.diving`) jusqu'à la hauteur préférée. Vitesse visée
  `GULP_SPEED_RATIO` × `maxSpeed` (0,9) à l'aller et au retour. Pendant la montée, la surface
  ne repousse plus le point visé ; la boîte `hard` arrête le poisson juste dessous.
- **Priorité de la nourriture** : un granulé visé coupe l'excursion ; une montée en cours
  fait demi-tour dès que de la nourriture est dans le bac ; aucune excursion ne commence tant
  qu'il y en a, en chute ou posée (sinon un corydora parti pendant la chute d'un granulé
  redescendait lentement, loin du sable, pendant la fouille). Le tirage du déclenchement a
  lieu quand même : la nourriture ne change pas la suite des tirages du poisson.
- **Réglages d'un pas regroupés** : `stepFish(…, food, mode)`, où `mode: SwimMode`
  (`sim/swim-steering.ts`) porte `rest`, `hugWalls`, `closeAvoid` et `foodInTank`
  (`FREE_SWIM` par défaut), au lieu de paramètres de plus : 9 paramètres au lieu de 11.
  `world.ts` réécrit un objet de travail avant chaque pas (aucune allocation).
- **Fréquence** : `ascentRate` du corydora de 1/150 à 1/240 s, pour qu'au plus 3 des 6
  corydoras soient en excursion au même instant et que plus de 80 % du temps se passe sous
  25 % de la hauteur d'eau.

Vitesse, durée et fréquence : approximations de jeu, sans source chiffrée lue (la fiche le
dit).

## Options écartées

- **Champ `surfaceGulp` dans `DepthPreference`** : plus naturel, mais `species.ts` est au
  plafond de sa limite de taille (cliquet de `qualite-exceptions.json`).
- **Nouveau champ d'état du poisson pour la phase** : change le format de sauvegarde pour une
  information que `ascent` porte déjà.
- **Bloquer l'excursion seulement avec un granulé posé** : les corydoras partis pendant la
  chute restaient en pleine eau au début de la fouille (moyenne de hauteur 6,3 cm au lieu de
  moins de 5 cm, graine 1 de `behaviors.spec.ts`).

## Conséquences

- Empreintes changées pour les bacs avec corydoras seulement (`non-regression.spec.ts` :
  `tropical`, `tropical+nourri`, `nuit-repos` ; caractérisations de la nage et des
  sauvegardes ; empreinte de `room-state.spec.ts`).
- Les bulles et rides en surface restent à faire (#1326).
