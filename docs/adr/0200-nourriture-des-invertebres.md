# 0200 — Nourriture des invertébrés : famille dédiée et faim des crevettes

- Statut : acceptée
- Date : 2026-12-01
- Auteur : Dev, cycle 346, issue #959

## Contexte

Lot 2/11 « Grand public », partie B de #913 (la partie A, #943, ADR 0196, a livré les familles
de nourriture, la compétition et les carences). Seule la néritine s'affaiblissait faute de
nourriture (`starves`, ADR 0179) ; la crevette cerise vivait d'un biofilm implicite, et aucune
nourriture ne visait les invertébrés. Les charognards (crevettes, néritines) mangeaient déjà les
restes posés au fond (`sim/scavenging.ts`, ADR 0180).

## Décision

1. **Quatrième famille** « Spéciale invertébrés » dans `sim/food-kind-catalog.ts`, en fin de
   catalogue (les indices et l'ordre des types existants ne bougent pas) :
   - `crevettes` : granulés minuscules, nutrition **mixte**, coulent aussitôt (10 cm/s),
     45 s au fond ;
   - `calcium` : bloc végétal minéralisé, nutrition **végétale** (adapté à l'escargot
     herbivore, inadapté aux carnivores), coule aussitôt, **90 s** au fond.
     Toutes valeurs : approximations de jeu.
2. **Aucune nouvelle règle de repas** : les deux types tombent au fond, où les charognards les
   mangent (`scavengeFoodInPlace`) et où les poissons de fond rapides (corydoras) les prennent
   en nageant (`sim/feeding.ts`) : la compétition de #943 s'applique telle quelle.
3. **Faim des crevettes** : `GRAZERS.cerise.starves` passe à `true`. Sans algues, sans restes ni
   nourriture d'appoint, la faim maximale devient une cause de souffrance et de mortalité, au
   même seuil et avec les mêmes conséquences que la néritine (`hungerCounts`).
4. **Cartels** : `recommendedKinds` donne pour la crevette cerise « nourriture pour crevettes
   ou pastilles végétales », pour la néritine « pastilles végétales ou complément calcium » ;
   aucune quantité imposée.

## Options écartées

- **Règle de repas propre aux invertébrés** (réserver la nourriture pour crevettes aux
  crevettes) : contraire au critère de compétition de #943 et à la pratique (les poissons de
  fond la mangent aussi).
- **Biofilm simulé** comme ressource de fond : hors périmètre (#959), la faim des crevettes
  reste lisible sans lui.

## Conséquences

- Les bacs par défaut n'ont pas de crevettes : empreintes de non-régression inchangées.
- Un bac de crevettes jamais nourri et sans algues voit sa colonie s'affaiblir en une dizaine
  de minutes de jeu ; le nourrissage simplifié des scénarios (`feedAnimalsInPlace`) nourrissait
  déjà les charognards : scénarios de `docs/ECOSYSTEME.md` § 4 inchangés.
- Anciennes sauvegardes : lues sans changement (types connus, champ `kind` facultatif).
- Le biofilm reste non simulé.
- Captures : outre la nouvelle vue `three-quarter-nourriture-calcium`, `front-mues.png` et
  `top-mues.png` changent (constat de la QA, #961) : la scène « mues » contient des crevettes
  dont la faim compte désormais, ce qui modifie leurs déplacements au temps de capture.
- Le bloc de complément calcium, d'abord très discret (quelques pixels), est une tablette deux
  fois plus large depuis le cycle 348 (#961), mêmes couleurs de la palette : voir
  `KIND_FOOTPRINT` dans `render/food-layer.ts`.
