# 0228 — Mutation : lots équilibrés sur le temps mesuré, fichiers coûteux coupés

- Statut : acceptée
- Date : 2026-12-29
- Auteur : Dev, cycle 573, issue #1323

## Contexte

`mutation.yml` répartissait les fichiers de `src/app/sim` en 12 lots de même nombre de lignes. Le
temps d'un lot dépend surtout des simulations relancées pour chaque mutant : au relevé du
29/12, le lot le plus lourd demande 395 400 s de tests, le plus léger 15 600 s. Même sans mutants
statiques (ADR 0225) ni simulations longues (ADR 0226), les plus lourds dépassent les 340 min du job
et sont annulés sans rapport.

## Décision

1. `frontend/scripts/lots-mutation.mjs` calcule les lots, le workflow le lance. Il équilibre
   **40 lots** sur le temps de test mesuré par fichier (`frontend/scripts/mutation-couts.json`) ; un
   fichier sans mesure compte pour ses lignes.
2. Un fichier de plus de 8 000 s est coupé en tranches de lignes (`fichier.ts:52-199`). Stryker ne
   garde que les mutants entièrement dans une tranche : on ne coupe qu'au début d'une déclaration de
   module, et un test vérifie qu'aucune instruction n'est à cheval.
3. Le bilan ajoute les tranches d'un même fichier, comme avant. Il écrit « Lots lus : N sur M » : si un
   lot manque, le score d'un fichier coupé est partiel.

## Options écartées

- **Plus de lots, répartis par lignes** : `flocking.ts` (277 lignes) demande à lui seul 155 000 s.
- **Relever la durée du job** : GitHub la limite à 6 h.
- **Coût par fonction** : plus juste, mais périmé dès qu'un fichier change.

## Conséquences

- Relevé sur les 39 722 mutants : chacun est dans un seul lot. Le lot le plus lourd demande 70 700 s,
  soit 295 min à quatre processus si chaque mutant va au bout de ses tests, exécution à blanc non
  comprise. Un mutant tué arrête ses tests : les échantillons du cycle 566 donnent 20 à 45 % de ce
  temps.
- GitHub lance vingt jobs à la fois : la mutation passe en deux vagues.
- Les coûts vieillissent. Les relever de nouveau si un lot approche de sa limite (méthode :
  `docs/PIEGES.md`).
