# 0217 — Ration du distributeur comptée au granulé, repas près de l'anémone des clowns

- Statut : acceptée
- Date : 2026-12-22
- Auteur : Dev, cycle 518, issue #1333

## Contexte

Depuis #1308, la ration du distributeur suit la faim du jour de chaque espèce
(`dailyPellets`), mais chaque part était arrondie au lâcher supérieur (`FOOD_PER_DROP`, 5
granulés), avec au moins un lâcher de paillettes. Mesures au pas fin, trois jours, une ration à
9 h (graines 1 à 3) :

- récif par défaut : 15 paillettes par jour pour 11,4 mangées ; tombées sur le sable près du
  point de chute, hors de la tranche des chirurgiens (au-dessus de 20 % de la hauteur d'eau) et
  hors de portée des clowns (laisse de 8 cm, perception de 15 cm, anémone à 12 à 30 cm) : 14,
  22 et 26 pourries sur 45, clowns à 1,00 dès le deuxième jour aux graines 2 et 3 ;
- bac d'eau froide par défaut : l'axolotl ne cherche pas la nourriture, mais le lâcher minimal
  tombait chaque jour : 15 paillettes lâchées, toutes pourries.

## Décision

1. **Ration au granulé.** `feederRation` renvoie des granulés (`flakePellets`,
   `bottomPellets`), chaque part arrondie au granulé supérieur, avec une marge
   `FEEDER_RATION_MARGIN` de 1,1 (à 1, un clown sur trois restait un jour sans rien). Le monde
   lâche par dépôts de 5, le dernier partiel (`dropPelletsInPlace`, `feedInPlace` avec une
   taille). Aucun granulé sans mangeur.
2. **Repas près de l'anémone.** Avec des poissons attachés à une anémone, le point d'arrivée des
   paillettes et de l'attente du repas est à 4 cm de l'anémone du premier d'entre eux, vers le
   milieu du bac (`sim/feeder-meal-point.ts`) ; sans anémone habitée, `feederFlakePoint`
   inchangé.
3. **Panneau.** Au bac sans mangeur de granulés, le distributeur reste proposé (un poisson rouge
   ou un white cloud peuvent y être ajoutés) et le panneau explique qu'il ne lâche rien.

## Options écartées

- **Une part des clowns lâchée à part sur l'anémone**, le reste au point de chute : clowns
  nourris, mais 20 à 33 % de pourris (arrondi au lâcher de chaque part).
- **Tout lâcher près de l'anémone sans y déplacer l'attente du repas** : les chirurgiens
  attendaient ailleurs ; jusqu'à 60 % de pourris.
- **Retirer le distributeur du bac d'eau froide** : il y deviendrait inutilisable avec des
  poissons rouges.

## Conséquences

- Récif, graines 1 à 3 : 2, 3 et 5 pourries sur 39 ; clowns sous 0,8 en fin de jours 2 et 3.
  Aux graines 5 et 6, un clown reste encore un jour sans rien (concurrence entre clowns).
- Bac tropical par défaut : 36 paillettes et 9 granulés coulants (45, comme avant) ; pourris
  sur trois jours, graines 1 à 3 : 15, 16 et 17 sur 135 à 139.
- Empreinte du scénario « Partir en vacances » changée (ration au granulé).
- Avec plusieurs anémones habitées, seule la première reçoit le repas.
