# 0203 — Faim recalée sur le jour de jeu

- Statut : acceptée
- Date : 2026-12-02
- Auteur : Dev, cycle 354, issue #964 (partie B)

## Contexte

La spécification de l'édition grand public (`docs/EDITION-GRAND-PUBLIC.md` § 8) définit
l'entretien normal comme **un repas par jour de jeu** et 20 à 30 % d'eau changée par semaine.
Or la faim (`Fish.hunger` ∈ [0, 1], ADR 0023) monte en secondes simulées : de 0 à 1 en
`1 / hungerRate` secondes, soit 150 s pour un guppy et 400 s au plus, quand un jour de jeu dure
1 200 s. Nourri une fois par jour, un poisson reste affamé au maximum la plus grande partie du
jour et sa santé tombe au plancher (0,20) sans que l'eau se dégrade (relevé de #962,
`docs/ECOSYSTEME.md` § 4). Le harnais des scénarios nourrissait donc chaque minute simulée.

L'azote, lui, a été recalé sur le jour de jeu (ADR 0170, facteur 1/8). Pour que la ration par
jour de jeu donne l'azote voulu, le poids d'un granulé (`PELLET_FOOD_MG`) avait été divisé par
8 : « les repas suivent la faim, comptée en secondes ».

Ce que disent les sources sur le jeûne :

- un poisson tropical adulte en bonne santé supporte plusieurs jours sans nourriture ; pour un
  week-end ou quelques jours d'absence, il est conseillé de ne pas nourrir plutôt que de
  surnourrir (Aquarium Co-Op, « How to Care for Aquarium Fish While on Vacation »,
  https://www.aquariumcoop.com/blogs/aquarium/vacation-care ; Petco, « Feeding fish on
  vacation »,
  https://www.petco.com/pet-education/fish/food-nutrition/feeding-fish-on-vacation) ;
- l'axolotl adulte se nourrit tous les deux ou trois jours (PetMD, « What Do Axolotls Eat? »,
  https://petmd.com/exotic/what-do-axolotls-eat ; NSW Department of Education, « Axolotls –
  food and water »,
  https://education.nsw.gov.au/teaching-and-learning/animals-in-schools/animals-in-schools-species/axolotls/axolotls-food-water) ;
- les guides usuels nourrissent les poissons d'aquarium une ou deux fois par jour.

## Décision

**La faim se recale sur le jour de jeu**, par un facteur unique `HUNGER_DAY_SCALE` = **1/16**
(`sim/feeding-constants.ts`, puissance de deux : multiplication exacte), appliqué à la montée de
la faim de **toutes** les espèces (poissons, amphibiens, invertébrés) par `hungerPerSecond`
(`sim/feeding.ts`), utilisée par `growHunger` et par l'appétit réduit des koïs en eau froide
(`sim/pond-season.ts`). Les `hungerRate` des fiches d'espèce gardent leurs valeurs (rapports
entre espèces inchangés).

- **Durée de jeûne** : un guppy (le plus vorace, `1/150`) passe de 0 à la faim maximale en
  2 jours de jeu (2 400 s), de la sortie d'un repas (faim < 0,3) à la faim maximale en 1,4 jour
  au moins ; les espèces les plus lentes (`1/400`) en 5 jours. Nourri une fois par jour, aucun
  animal n'atteint la faim maximale.
- **Effet sur la santé** : inchangé. La faim ne fait souffrir qu'au maximum (`STARVING_HUNGER`),
  puis la santé baisse comme avant (8 minutes simulées jusqu'au plancher pour cette seule
  cause) : un poisson jamais nourri s'affaiblit après 1,5 à 5 jours de jeu, et non plus après
  quelques minutes.
- **Effet sur la recherche de nourriture** : seuils inchangés (`HUNGRY_THRESHOLD` 0,3,
  `HUNGER_START` 0,5, `PELLET_SATIATION` 0,25). Un poisson qui sort d'un repas ne s'intéresse
  plus aux granulés avant plusieurs minutes simulées (au lieu de quelques secondes) : nourrir
  deux fois de suite laisse des granulés tomber au fond, ce qui est le comportement réel.
- **Ration préservée** : un animal mange seize fois moins de granulés par jour de jeu, chaque
  granulé pèse donc seize fois plus : `PELLET_FOOD_MG = 31,25 × NITROGEN_DAY_SCALE /
  HUNGER_DAY_SCALE` (62,5 mg au lieu de 3,9). L'azote apporté par la nourriture mangée **par
  jour de jeu** reste celui des ADR 0170 et 0201 (nitrates des bacs de départ inchangés au
  dixième près). Un granulé non mangé qui pourrit pèse aussi seize fois plus : la surcharge
  coûte davantage à l'eau, ce qui correspond au conseil des sources (ne pas surnourrir).
- **Brouteurs** : la plaque d'algues calme seize fois moins la faim
  (`GRAZE_SATIATION_PER_COVER` × `HUNGER_DAY_SCALE`), pour que les algues mangées par jour de
  jeu restent les mêmes (rôle de nettoyage inchangé).
- **Harnais** (`sim/testing/ecosystem-scenario.ts`) : l'entretien normal `NORMAL_CARE` nourrit
  **une fois par jour de jeu**, comme la spécification.

## Options écartées

- **Ne pas recaler, documenter l'écart** : l'entretien de la spécification (un repas par jour)
  resterait impossible, et le joueur devrait nourrir toutes les deux minutes pour garder ses
  poissons en bonne santé, sans rapport avec la réalité.
- **Facteur 1/8 (comme l'azote)** : un guppy affamé au maximum en un jour de jeu tout juste ;
  nourri une fois par jour, il atteindrait la faim maximale avant le repas suivant.
- **Facteur 1/32 et plus** : jeûne de 3 à 10 jours sans dommage, mais un poisson ne mangerait
  plus qu'un granulé par jour et resterait indifférent à la nourriture pendant près d'un jour
  après un repas ; le nourrissage, visible et attendu du public, deviendrait rare.
- **Diviser `PELLET_SATIATION` au lieu d'alourdir le granulé** : un poisson mangerait trente
  granulés à chaque repas ; il faudrait des dizaines de clics par jour.
- **Alourdir seulement l'azote du granulé mangé** (pas celui qui pourrit) : un granulé mangé
  polluerait huit fois plus qu'un granulé laissé à pourrir, incohérent.
- **Ralentir aussi la perte de santé à la faim maximale** : non demandé ; la durée de jeûne
  tolérée vient déjà du temps mis à atteindre la faim maximale.

## Conséquences

- Changement de comportement de tout le jeu : empreintes de non-régression (faim, repas,
  azote du pas) relevées de nouveau ; les tests qui comptaient la faim en secondes parlent en
  `hungerPerSecond`.
- Bacs de départ (`docs/ECOSYSTEME.md` § 4) : nourris une fois par jour de jeu, « bonne » sur
  90 jours, santé 1 ; nitrates inchangés ; le pic d'ammoniaque du bac tropical monte un peu
  (repas en une fois au lieu d'un filet continu), toujours sous le seuil « à surveiller ».
- Les sauvegardes restent lisibles : la faim enregistrée garde son sens (∈ [0, 1]).
- Les seuils d'interface (humeur, alertes « a faim ») sont inchangés ; ils s'allument
  seulement plus tard après un repas.
