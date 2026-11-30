# 0197 — Plantes : besoin de lumière, plantes mangées, concurrence avec les algues

- Statut : acceptée
- Date : 2026-11-30
- Auteur : Dev

## Contexte

Le catalogue des plantes (#940, ADR 0195) donne à chaque espèce un besoin de lumière et la
liste des animaux qui la mangent, en données seules. La partie B du lot 1 de l'édition grand
public (#948, partie B de #912) leur donne un effet : croissance selon la lumière, plantes
mangées, concurrence avec les algues. Les bacs par défaut (plantes sans espèce écrite, donc
égéria à besoin moyen pour les tiges) ne doivent changer que là où l'effet est voulu.

## Décision

- **Lumière** (`sim/plant-light.ts`) : réponse d'une espèce à la lumière du bac
  (`plantLightFactor`, dans [0, 1]). Besoin moyen : la règle d'avant (la pousse suit la
  lumière), au calcul près, pour que les empreintes des bacs par défaut ne bougent pas
  (`lightScaleOf` vaut exactement 1). Besoin faible : pousse pleine dès la moitié de la
  lumière. Besoin fort : rien sous la moitié, puis une remontée jusqu'à la pleine lumière ;
  sous la moitié, la pousse **recule** (dépérissement, au plus la moitié du rythme dans le
  noir), jamais sous la hauteur d'origine. `stepPlantGrowthInPlace` reçoit
  `{ factor, light }` (un nombre seul reste accepté : lumière pleine).
- **Plantes mangées** (`sim/plant-grazing.ts`) : chaque animal d'une espèce de
  `PLANT_EATERS` (poisson rouge, koï) retire de la pousse des plantes à tige qu'il mange
  (`eatenBy`), en proportion de leur pousse, après la pousse du pas. Seuil minimal : la
  hauteur d'origine ; une plante n'est jamais retirée du décor et repousse. Le grignotage ne
  calme pas la faim.
- **Concurrence** (`sim/algae-competition.ts`) : la capacité d'absorption des plantes rapides
  et flottantes, en mg d'azote par litre et par jour, multiplie la pousse des algues par
  1 / (1 + C / 0,5). Exactement 1 sans plante forte. Elle s'ajoute à l'effet des nitrates déjà
  retirés par les plantes (#821) : l'azote est disputé avant de s'accumuler (Walstad).
- **Cartel** (`sim/plant-cartel.ts`) : une ligne « Lumière : … · mangée par : … », ajoutée à la
  consigne de pose des plantes de l'éditeur de décor, en attendant les fiches du wiki.
- Aucun champ nouveau dans la sauvegarde : tout passe par la pousse existante
  (`WaterState.plantGrowth`).

## Options écartées

- **Une biomasse par plante pour toutes les formes** (touffes et flottantes réduites aussi) :
  un nouvel état sauvegardé sans rendu pour le montrer ; reporté au lot des formes (#915).
- **Multiplier le facteur de pousse par la réponse de l'espèce** pour toutes les plantes : le
  calcul flottant aurait changé (au dernier bit) la pousse des bacs par défaut, donc toutes
  les empreintes.
- **Faire calmer la faim par le grignotage** : interfère avec les repas et la santé des poissons
  rouges, hors du périmètre.

## Conséquences

- Les bacs d'eau froide (poissons rouges et égéria) ont des plantes plus courtes ; les bacs
  plantés dont les algues poussent en ont moins. Les empreintes de non-régression concernées
  changent, pour ce changement voulu.
- Touffes et plantes flottantes ne sont pas encore réduites par les mangeurs (pas de pousse
  simulée) ; le koï mange dans le bassin, où les plantes ne poussent pas encore
  (`hasPlantGrowth`) : sa donnée est prête, sans effet aujourd'hui.
- Toutes les constantes nouvelles sont des approximations de jeu ; le classement des besoins et
  des mangeurs vient du catalogue sourcé (ADR 0195).
