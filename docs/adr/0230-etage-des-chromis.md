# 0230 — Étage des chromis, au-dessus des chirurgiens

- Statut : acceptée
- Date : 2026-12-30
- Auteur : Dev, cycle 578, issue #424 (point 2)

## Contexte

Au récif, les chromis nageaient entre 45 et 75 % de la hauteur d'eau et les chirurgiens entre 40 et
60 %. Les deux bancs se mêlaient : vus de face, les chromis vert clair couvraient les chirurgiens.

Mesure : part des relevés où un chromis chevauche un chirurgien en projection x, y (écart inférieur à
la demi-somme des longueurs de corps en x, à la moitié de celle-ci en y), effectifs du lot 3, 300 s
sans repas.

## Décision

L'étage des chromis (`CHROMIS.depth`, `sim/species.ts`) passe à 63 à 80 % de la hauteur d'eau, au-dessus
de celui des chirurgiens et sous les reflets de la surface. Leur tranche de repas ne change pas (dès
30 %). Aucun code nouveau, aucun tirage nouveau.

| Étage            | Chevauchement, 8 graines | 16 autres graines |
| ---------------- | ------------------------ | ----------------- |
| 45 à 75 %, avant | 21,6 %                   | 17,0 %            |
| **63 à 80 %**    | **9,8 %**                | **9,7 %**         |
| 65 à 80 %        | 8,6 %                    | 7,2 %             |
| 65 à 82 %        | 8,9 %                    | 7,6 %             |

Les trois étages remplissent le critère (un tiers de moins). Le premier est retenu pour deux
raisons : à l'instant des captures `recif-*-lot3` (graine 42, 30 s), les deux bancs y sont séparés de face
et de trois quarts, alors qu'à 65 à 80 % le banc cache les chirurgiens de trois quarts ; et les chromis
affamés y mangent tous en moins de 90 s sur 24 graines (101 s avant, 137 s à 65 à 82 %).

## Conséquences

- Les bancs peuvent encore se croiser vus de face, environ une fois sur dix, et la mesure ne porte que
  sur cette vue : de trois quarts, le résultat dépend de l'instant.
- Les chromis d'un bac sauvegardé montent vers leur nouvel étage à la reprise.
- Seule l'empreinte du chromis change dans `swim-caracterisation.spec.ts` ; le récif de départ n'a pas
  de chromis, ses empreintes sont intactes.
