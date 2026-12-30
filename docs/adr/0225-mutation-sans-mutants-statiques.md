# 0225 — Mutation : ignorer les mutants statiques

- Statut : acceptée
- Date : 2026-12-28
- Auteur : Dev, cycle 565, issue #1323

## Contexte

La mutation hebdomadaire de `src/app/sim` ne donne plus de score depuis le 06/12 : les lots qui
passent l'exécution à blanc sont annulés après 5 h 40, sans rapport. Un **mutant statique** touche du
code exécuté au chargement du module (table de données, constante calculée). Stryker relance pour lui
tous les tests liés, soit 10 à 24 min par mutant. Le 27/12, ils étaient 38 à 56 % des mutants d'un lot,
pour 99 à 100 % du temps estimé.

## Décision

`ignoreStatic: true` dans `frontend/stryker.config.json`, vérifié par
`scripts/mutation-config.test.mjs`. L'option distingue deux cas :

- **statique pur** (exécuté seulement au chargement) : ignoré, hors du score ;
- **hybride** (exécuté au chargement et pendant un test) : gardé, mais jugé seulement par les tests qui
  l'exécutent.

## Options écartées

- **Garder les mutants statiques avec plus de lots** : à une dizaine de minutes par mutant, il
  faudrait des centaines d'heures de machine par semaine.
- **Retirer de `mutate` les fichiers de données** : liste à tenir à la main, et les constantes des
  autres fichiers resteraient.

## Conséquences

- Le score ne dit plus rien des valeurs calculées seulement au chargement : une constante fausse
  qu'aucun test ne vérifie n'apparaît plus comme survivante. Les tests de données et les empreintes
  de `sim/non-regression.spec.ts` restent la seule garde.
- Un hybride dont l'effet ne se voit qu'au chargement peut survivre à tort.
- Le score n'est **pas comparable** à ceux d'avant le 28/12/2026 (86,95 % le 15/11 sur 5 lots,
  85,38 % le 29/11 sur 2 lots). La nouvelle série part du premier bilan complet.
- Les hybrides restent lents. Au lot 10, ils sont 608 et pèsent 95 % du temps de test restant : la
  limite de 340 min par lot n'est pas assurée. Suite proposée dans `docs/PIEGES.md`.
