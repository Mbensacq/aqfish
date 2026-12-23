# 0220 — Le poisson-clown voit et atteint la nourriture au pied de son anémone

- Statut : acceptée
- Date : 2026-12-23
- Auteur : Dev, cycle 525, issue #1343

## Contexte

Depuis l'ADR 0217, le repas du distributeur tombe à 4 cm de l'anémone des clowns. Au pas fin,
trois jours, une ration à 9 h, graines 1 à 20 sur `main` au cycle 525 : aux graines 6 et 10, un
clown finit les jours 2 et 3 à 1,00 de faim (à la graine 5 avant #1344). Relevés pas à pas
(graine 6) :

- un clown qui a manqué les paillettes dans leur chute ne mange plus rien : celles posées sur
  le sable près de l'anémone sont **cachées** pour lui. Ramenée au plancher de nage du clown, une
  paillette à 4 cm du centre est à moins de 2,25 cm (`SIGHT_CLEARANCE_RATIO` × `wallMargin`) du
  pied de l'anémone (`anemoneBox`) : `hasLineOfSight` la refuse quel que soit le point de vue ;
- une fois visible, une paillette posée au pied de l'anémone reste hors d'atteinte : la paroi du
  fond (`SwimBounds.avoid`) repousse le point visé d'un poisson qui n'est pas de fond ; le clown
  plafonne à 1,9 à 2,2 cm du granulé, au-delà de `EAT_DISTANCE` (2 cm) aux graines 3 et 5.

## Décision

1. **L'anémone ne cache rien au poisson qui y vit.** Pour un poisson attaché à une anémone
   (`SpeciesDefinition.anemone`), la recherche de nourriture (`foodTarget`) ignore les pieds
   d'anémone (`bondedSightObstacles`, `sim/anemone-bond.ts`, en cache par tableau d'obstacles).
   L'anémone reste un obstacle pour sa nage et pour les autres espèces.
2. **Le fond ne repousse plus le point visé du clown vers une nourriture posée au fond**, en
   évitement rapproché (#1315) : pour un poisson attaché à une anémone, la contribution du fond
   à la force des parois est retirée (`picksFloorFood`, `sim/swim-steering.ts`). La boîte `hard`
   le garde dans l'eau. Les autres poissons de pleine eau laissent le fond aux poissons de fond.
3. `bondTarget` quitte `sim/world.ts` pour `sim/anemone-bond.ts` (place sous l'exception de
   lignes de `world.ts`, abaissée à 706).

## Options écartées

- **Éloigner le repas de l'anémone** (`ANEMONE_MEAL_OFFSET` à 7 cm, avec la décision 1) : la
  graine 5 retombait à 1,00 (un clown n'atteignait pas la paillette posée sur le sable).
- **Décision 2 pour toutes les espèces** : au bac tropical de graine 3, néons et guppys
  prenaient les granulés coulants des corydoras (corydoras à 0,91 de faim, 27 pourris sur 135).
- **La décision 1 seule** : la graine 3 tombait à 1,00 le jour 3 (paillettes vues mais hors
  d'atteinte au pied de l'anémone, 8 pourries sur 39).

## Conséquences

- Récif par défaut, graines 1 à 20 : clowns sous 0,7 en fin de jours 2 et 3, au plus 5
  paillettes pourries sur 39. Tests au pas fin ajoutés pour les graines 5, 6 et 10.
- Seul le comportement des poissons attachés à une anémone change : les empreintes de
  non-régression des bacs sans clown sont inchangées (détail dans la PR).
