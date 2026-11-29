# 0192 — Types de nourriture selon le régime, champ facultatif du granulé

- Statut : acceptée (complète les ADR 0022 et 0023)
- Date : 2026-11-29
- Auteur : Dev, cycle 330, issue #892

## Contexte

Le bac ne connaissait qu'une nourriture (granulés, ADR 0022), qui calmait la faim de tous les
animaux de la même quantité (`PELLET_SATIATION`, ADR 0023). Les fiches portaient déjà un régime
(`speciesSheet(id).diet`, sourcé ou en approximation de jeu) sans effet sur le jeu. L'issue
demande trois types (paillettes, pastilles végétales, proies congelées), un effet du régime sur
la faim, une sauvegarde ancienne relue sans erreur et des empreintes de non-régression
inchangées pour le type par défaut.

## Décision

1. **Module `sim/food-kind.ts`** : `FOOD_KINDS`, `kindSatiation(régime, type)`,
   `satiateWith`, `preferredKind`, `dietOf`. Les paillettes calment la faim de tous de
   `PELLET_SATIATION` (comme avant) ; la nourriture du régime davantage (0,35) ; un type
   inadapté à contrecœur (0,10) ; un omnivore mange tout comme des paillettes.
2. **Champ facultatif `FoodPellet.kind`**, absent pour les paillettes. Un granulé sans type
   est une paillette (`pelletKind`). Le format de sauvegarde ne change donc pas de version :
   une sauvegarde d'avant se relit telle quelle, et un monde nourri aux paillettes s'écrit à
   l'octet près comme avant. Un `kind` inconnu est refusé à la relecture, comme tout champ
   invalide.
3. **Le dépôt ne tire rien de plus** : `feedInPlace(monde, x, z, type)` dépose comme avant puis
   type les derniers granulés (`tagLastPelletsInPlace`). Le flux aléatoire de la nourriture
   n'est pas touché ; l'aspect (forme, nuance) reste tiré de l'identifiant, le rendu impose la
   forme et la teinte du type (`render/food-layer.ts`).
4. **Priorité au régime** : dans `foodTarget`, un herbivore ou un carnivore qui voit la
   nourriture de son régime la vise d'abord (masque des autres types sur `nearestPellet`) ;
   sinon, la plus proche comme avant. Sans granulé de son type, aucun calcul de plus.
5. **`constants` à part** : `PELLET_SATIATION` vit dans `sim/feeding-constants.ts` (réexporté
   par `sim/feeding.ts`) pour éviter un cycle d'import entre `feeding` et `food-kind`.
6. **Interface** : un bouton à pastille à côté de « Nourrir » ouvre le panneau de nourrissage
   (trois boutons à `aria-pressed`, Échap ferme). Le choix vit dans `FoodKindStore` (non
   sauvegardé) et vaut pour le bouton, la touche `G` et le clic sur l'eau.
7. **Capture** : `nourriture=pastilles|proies` type les dépôts de `nourrir=` ; captures
   `front-nourriture-pastilles` et `front-nourriture-proies`.

## Conséquences

- Empreintes de `sim/non-regression.spec.ts` et captures existantes inchangées.
- Le distributeur automatique reste aux paillettes (hors périmètre).
- Les valeurs de faim sont des approximations de jeu (`docs/ESPECES.md`).
