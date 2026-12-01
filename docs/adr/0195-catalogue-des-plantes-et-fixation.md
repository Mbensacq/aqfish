# 0195 — Catalogue des espèces de plantes et fixation

- Statut : acceptée
- Date : 2026-11-30
- Auteur : Dev

## Contexte

L'édition grand public (`docs/EDITION-GRAND-PUBLIC.md` § 6, lot 1 de #912, issue #940)
demande des plantes réelles à la place des trois formes génériques de `sim/plant.ts`
(`tall`, `tuft`, `floating`), avec leurs besoins (lumière, fixation, milieux, mangeurs) et
une règle de fixation des épiphytes. Les sauvegardes et liens de partage existants doivent
se relire, et la simulation des décors existants ne doit pas changer.

## Décision

- **Catalogue en données** : `sim/plant-species-data.ts` (16 espèces, `as const`) et ses
  lectures dans `sim/plant-species.ts`. Par espèce : identifiant, nom courant, nom
  scientifique, forme provisoire (une des trois existantes, en attendant le lot 4, #915),
  `PlantKind`, lumière, fixation (`sol`, `epiphyte` ou `surface` pour les flottantes),
  milieux, mangeurs. Chaque donnée a sa source dans `sources`, ou n'en a pas : elle vaut alors
  « approximation de jeu » (`plantFieldSource`).
- **Champ `species` optionnel** sur les plantes du décor (`DecorItem`), validé (espèce connue,
  de la même forme que la plante, réservé aux plantes). **Absent, il vaut l'espèce par défaut
  de la forme** (`DEFAULT_SPECIES_BY_FORM` : élodée dense, cryptocoryne de Wendt, salvinia),
  du même type d'absorption que la forme avant #940. C'est la migration des sauvegardes : rien
  n'est réécrit, aucune plante n'est supprimée, et l'état du monde reste identique au bit près
  (empreintes de non-régression inchangées), comme pour la matière des rochers (ADR 0181).
- L'absorption d'azote lit le type de l'**espèce** (`plantSpeciesOf`).
- **Fixation** (`sim/plant-anchor.ts`) : le support d'une plante est le sable (élévation
  nulle), le rocher ou le bois le plus proche de sa base, ou la surface (flottante). Une
  épiphyte est refusée sur le sable ; l'éditeur ne pose pas une épiphyte dont la chute finit
  sur le sable et affiche le refus en cartel. Un clic sur un rocher ou un bois avec une
  épiphyte l'y pose (au lieu de le sélectionner). Une plante de sol reste acceptée partout où
  elle l'était (sable, ou sur un élément).

## Options écartées

- **Écrire l'espèce de chaque plante au décodage** : migration explicite, mais toutes les
  sauvegardes et tous les décors par défaut changeraient (empreintes, liens de partage), sans
  changement de comportement.
- **Un mode de fixation à deux valeurs** (`sol`, `epiphyte`) comme le proposait l'issue : une
  plante flottante n'a pas de sol ; la troisième valeur `surface` évite un cas faux.

## Conséquences

- Les nouvelles espèces se dessinent avec leur forme provisoire : la capture de départ est
  inchangée. Le rendu propre à chaque espèce viendra avec le lot 4 (#915).
- Une épiphyte dont on retire le support retombe sur le sable (`releaseUnsupportedDecor`) :
  ce cas n'est pas refusé dans cette tranche.
- Croissance selon la lumière, broutage et concurrence avec les algues lisent ce catalogue
  dans la partie B de #912.
- Suites de revue (#942) : le texte du refus suit le mode de fixation de l'espèce
  (`anchorRefusalText`) ; un rocher ou un bois ne compte comme support que s'il est à portée
  de la base de la plante (sa plus grande sphère plus les tolérances de contact), sinon la
  plante est comptée sur le sable. L'outil de l'éditeur `fougere` devient `java-fern`
  (identifiant de code, jamais sérialisé). Les **identifiants d'espèce** (`fougere-java`,
  `sagittaire`…) restent les noms courants français : ce sont des valeurs de données écrites
  dans les sauvegardes et les liens de partage, pas des identifiants de code ; les traduire
  imposerait une migration de lecture sans gain pour le joueur.
