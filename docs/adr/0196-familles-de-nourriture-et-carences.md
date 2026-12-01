# 0196 — Familles de nourriture, compétition et carences

- Statut : acceptée
- Date : 2026-11-30
- Auteur : Dev

## Contexte

L'édition grand public (`docs/EDITION-GRAND-PUBLIC.md` § 7, lot 2 de #913, partie A, issue
#943) étend les trois types de nourriture de #892 (ADR 0192) à des familles réelles
(flottante ou coulante, végétale, congelée ou vivante), avec leurs conséquences : les
nageurs rapides mangent ce qui flotte, les poissons de fond n'ont rien si rien ne coule, une
nourriture inadaptée donne une carence, une suralimentation pollue. Les sauvegardes et la
simulation d'un bac nourri de paillettes ne doivent pas changer.

## Décision

- **Catalogue en données** (`sim/food-kind-catalog.ts`, sans dépendance) : neuf types, dans
  l'ordre du panneau. Par type : famille, couche (`surface`, `colonne`, `fond`), nutrition
  (`mixte`, `vegetale`, `animale`), flottaison d'abord ou non, vitesse de chute, durée posée
  avant de pourrir, charge de l'eau en pourrissant (`rotLoad`), cartel d'une ligne. Valeurs :
  approximations de jeu (`docs/SOINS.md`, « Types de nourriture »).
- **Identifiants gardés** : `paillettes`, `pastilles` et `proies` de l'ADR 0192 restent
  (sauvegardes, liens `nourriture=`) ; `proies` est désormais affiché « Proies congelées (vers
  de vase) ». Un granulé sans type reste une paillette (`pelletKind`).
- **Chute par type, calculée à la volée** (`sim/food.ts` : `floatSeconds`, `sinkSpeed`,
  `landingAge`, `expiryAge`) à partir du type, sans champ nouveau dans `FoodPellet` : la
  flottaison tirée au dépôt (`floatTime`) ne compte que pour un type qui flotte d'abord. Un
  type qui ne coule pas (granulés flottants) ne se pose jamais (`landingAge` = ∞) et pourrit à
  la surface. Les paillettes gardent exactement la chute d'avant : empreintes inchangées.
- **Gobée à la surface** (`SURFACE_REACH`, `sim/feeding.ts`) : l'évitement de la surface tient
  les poissons sous le niveau de l'eau, si bien qu'un granulé qui ne coule jamais était hors
  d'atteinte. Pour ces seuls granulés, l'écart vertical ne compte qu'au-delà de 4 cm.
- **Régime par nutrition** : `kindSatiation`, la priorité de visée (`foodTarget`) et la carence
  lisent la nutrition du type, plus son identifiant ; un aliment mixte vaut une paillette.
- **Carence** (`sim/food-deficiency.ts`) : champ facultatif `deficiency` ∈ [0, 1] de l'animal,
  +0,2 par granulé inadapté, −0,2 par granulé adapté ou mixte ; à 0,5, demi-cause de
  souffrance (comme un pH hors plage) : santé, nage et couleurs. Absent tant que rien
  d'inadapté n'a été mangé : un bac nourri de paillettes est inchangé. Sauvegardé, relu
  (borné), transféré avec l'animal.
- **Suralimentation** : rien de nouveau dans la chaîne (restes → ammoniaque, ADR 0145 et
  0168) ; la charge d'un granulé pourri est multipliée par `rotLoad` (vers et légumes 1,5).
- **Interface** : le panneau groupe les types par famille, chacun avec son cartel ; la fiche de
  chaque espèce gagne une ligne « À donner : … » (`sim/feeding-advice.ts`), déduite de son
  régime et de la hauteur où elle mange, avec la quantité prudente des fiches.

## Options écartées

- **Champs de chute dans chaque granulé** (vitesse, flottaison) : explicite, mais toute
  sauvegarde et toute empreinte changeraient sans changement de comportement.
- **Faire flotter les paillettes indéfiniment** pour la compétition : la moitié des
  empreintes de non-régression et des captures de nourriture changeraient ; les granulés
  flottants portent ce rôle.
- **Carence par nourriture « unique »** (un seul type, même adapté) : demanderait un historique
  des repas par animal ; écartée de cette tranche, la carence ne suit que l'inadapté.

## Conséquences

- Les pastilles et les proies coulent désormais aussitôt (avant : comme des paillettes) : les
  liens et captures `nourriture=pastilles|proies` montrent les mêmes granulés posés, plus tôt.
- La carence n'a pas encore d'alerte propre au tableau de bord : elle se voit par la santé
  (alerte existante, couleurs ternies).
- Crevettes, escargots et complément calcium : partie B de #913.
- Un animal carencé qu'on cesse de nourrir **reste carencé** : la carence ne se résorbe que
  par des repas adaptés ou mixtes, jamais avec le temps seul. Tranché au cycle 348 (#946) :
  comportement voulu, le jeu invite à donner la nourriture du régime plutôt qu'à attendre ; un
  animal à jeun souffre déjà de la faim. Documenté dans `docs/ECOSYSTEME.md` § 3.3.
- `preferredKind` et `hasKind` (ADR 0192) ont laissé place à `preferredNutrition` et
  `hasNutrition` ; elles n'existent plus dans `sim/food-kind.ts` (vérifié au cycle 348, #946).
