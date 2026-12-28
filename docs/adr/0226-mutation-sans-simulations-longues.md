# 0226 — Mutation : écarter les simulations longues

- Statut : acceptée
- Date : 2026-12-28
- Auteur : Dev, cycle 566, issue #1323

## Contexte

L'ADR 0225 ignore les mutants statiques purs, mais laisse les mutants exécutés au chargement et
pendant un test. Au lot 10, le temps de test prévu restait de 276 200 s : la limite de 340 min par lot
n'était pas assurée. Ce temps vient des simulations de plusieurs jours, relancées pour chaque mutant
qu'elles exécutent. La liste `SANS_COUVERTURE` (`frontend/scripts/tests-couverture.mjs`) les nomme
déjà, pour la même raison de durée (#1313).

## Décision

`frontend/vitest.mutation.config.ts` exclut les specs de `SANS_COUVERTURE`. La liste n'existe qu'à un
endroit ; `scripts/mutation-config.test.mjs` vérifie que la mutation la lit. Une spec ajoutée à la
liste sort donc de la couverture **et** de la mutation. La CI des PR lance toujours toutes les specs.

## Options écartées

- **Plus de lots** : demande de modifier `mutation.yml` (zone protégée) et garde un coût par mutant
  dominé par des tests qui n'apportent presque aucune couverture propre.
- **Une seconde liste propre à la mutation** : deux listes à tenir à la main, qui divergeraient.

## Conséquences

- Un mutant tué **seulement** par ces simulations devient survivant, ou « sans couverture » si aucune
  autre spec ne l'exécute. Avant d'écrire un test pour un survivant, vérifier que ce n'est pas ce cas :
  lancer les specs exclues avec la mutation faite à la main. Un test court reste préférable.
- `sim/non-regression.spec.ts` fait partie des specs exclues : le score ne dit rien de ce que les
  empreintes détectent.
- Le score peut baisser à tests égaux et n'est pas comparable aux séries précédentes. Aucun bilan
  complet n'a été publié entre l'ADR 0225 et celle-ci : la nouvelle série part du même point.
- Au lot 10, le temps de test prévu passe de 276 200 à environ 50 000 s (deux relevés : 50 420 et
  44 074 s).
- Cela ne suffit pas pour tous les lots : le temps prévu reste de 334 000 s au lot 5, 441 000 s au lot 6
  et 320 000 s au lot 7. Ces lots risquent encore d'être annulés sans rapport ; la suite est un
  découpage plus fin dans `mutation.yml` (#1323).
