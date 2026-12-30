# 0228 — Tenue d'étage : la blennie ne survole plus les coraux

- Statut : acceptée
- Date : 2026-12-29
- Auteur : Dev, cycle 576, issue #424 (point 3)

## Contexte

La blennie bicolore vit entre 6 et 24 % de la hauteur d'eau (ADR 0103), mais montait jusqu'à la
moitié du bac et survolait les coraux. Mesuré au récif sur 12 graines, 300 s sans repas, une ou
deux blennies, seules ou avec les six autres espèces. Deux causes :

1. **Les rivaux**, la principale : `enforceRivalDistance` écarte un gramma et une blennie à moins
   de 15 cm, le long de l'axe des centres. Un gramma sous la blennie la portait donc sur son dos :
   tous les dépassements de 40 % viennent de là, aucun n'arrive à une blennie seule.
2. **Le dessus des coraux** : au-dessus d'une boîte, l'évitement pousse vers le haut à force pleine
   et efface l'attrait vers l'étage (jusqu'à 5 % du temps au-dessus de 30 %, blennie seule).

## Décision

`sim/band-keeper.ts` : les espèces de `BAND_KEEPERS` (la blennie seule), **au-dessus de leur
hauteur préférée** :

- ne sont plus hissées par un rival plus bas : celui-ci s'écarte seul, de toute la distance. À la
  dernière passe, les deux s'écartent, pour un rival bloqué au sol ;
- voient les coraux comme des **colonnes** (`columnsOf`) qui ne repoussent qu'à l'horizontale, et
  ne sont plus soulevées par aucun obstacle, sauf en route vers un point visé (repas).

La liste est une table du module, comme `AIR_BREATHERS` (`sim/air-gulp.ts`) : `sim/species.ts` est
à sa limite de taille.

| 12 graines, 300 s    | Pire part au-dessus de 30 % | Hauteur maximale |
| -------------------- | --------------------------- | ---------------- |
| Une blennie seule    | 5,0 % → 0,9 %               | 33 % → 32 %      |
| Deux blennies seules | 2,5 % → 0,4 %               | 33 % → 32 %      |
| Une, récif peuplé    | 16,9 % → 0,4 %              | 45 % → 31 %      |
| Deux, récif peuplé   | 16,4 % → 1,2 %              | 52 % → 34 %      |

## Options écartées

- **Corriger les rivaux seulement** : le survol dû aux coraux restait (5,0 % à la graine 99).
- **Annuler la seule poussée vers le haut des obstacles** : la blennie passait alors au ras des
  coraux au lieu de les contourner (jusqu'à 7,8 % du temps au-dessus de l'un d'eux).
- **Changer l'évitement ou la distance des rivaux pour toutes les espèces** : changerait toutes les
  trajectoires et leurs empreintes.

## Conséquences

- Un gramma sous une blennie trop haute est repoussé deux fois plus : ses trajectoires changent
  dans les bacs avec blennie, et seulement là.
- L'écart minimal des rivaux descend parfois à 14,96 cm au lieu de 15 (gramma coincé).
- Les coraux vus comme des colonnes peuvent enfermer la blennie dans une poche : elle en sort par
  la règle de l'ADR 0229.
- Le gobie n'est pas concerné : aucun constat de survol.
