# 0193 — Prototype de rendu plus fin : silhouettes générées et taille du pixel

- Statut : acceptée (choix de Mathis du 2026-11-29 : ×3)
- Date : 2026-11-29
- Auteur : Mathis

## Contexte

Décision de Mathis du 2026-11-29 (`docs/EDITION-GRAND-PUBLIC.md` § 5) : à la finesse actuelle,
on reconnaît mal les espèces. Un néon fait 10 × 4 voxels de profil, une koï 13 × 4 ; chaque
pixel de l'image fait `PIXEL_SIZE` = 3 pixels d'écran (`render/pixel-art.ts`). Les gabarits
sont dessinés à la main, en lignes de caractères (`render/fish-model.ts`).

Deux réglages sont liés :

1. **La finesse des modèles** (voxels par longueur de corps). La taille d'un voxel se déduit
   déjà de la largeur du gabarit (`voxelSize`) : un gabarit plus fin s'affiche à la même taille.
2. **La taille du pixel à l'écran.** À zoom normal, un néon de 6 cm (taille de jeu) couvre
   environ 55 pixels d'écran dans le bac de 1,2 m, donc 18 pixels de scène à `PIXEL_SIZE` = 3 :
   moins de 2 pixels par voxel aujourd'hui. Un gabarit deux fois plus fin sans pixel plus petit
   ne montrerait **aucun** détail de plus.

Dessiner à la main 30 espèces à 20 ou 30 colonnes, avec leurs variantes, n'est pas tenable.

## Ce que le prototype apporte

- `render/fish-shape.ts` : une espèce est décrite par ses **proportions** (profils du dos et du
  ventre, demi-largeur vue de dessus, zones de couleur, nageoires, œil, caudale, en longueurs de
  corps), puis **rastérisée** en `FishTemplate` à n'importe quelle finesse. Les nageoires du corps
  sont rendues sur une seule couche d'épaisseur (`bodyFins`) : dans les gabarits actuels, une
  dorsale prend l'épaisseur de sa colonne de corps, ce qui devient visible quand la finesse monte.
- `render/fish-shapes.ts` : néon, guppy mâle et koï kohaku, en approximations de jeu à valider
  par un aquariophile.
- Tests : `render/fish-shape.spec.ts` (gabarits cohérents à ×1, ×2, ×3, parité des épaisseurs,
  déterminisme).
- Rien n'est branché dans l'application : les gabarits actuels restent utilisés.

## Résultats

Planches comparatives (actuel, ×2 avec pixel 2, ×3 avec pixel 1), rendues avec
`buildVoxelMesh` et la palette du projet : `docs/prototypes/rendu-fin/vue-par-defaut.png` et
`vue-rapprochee.png`.

| Espèce | Faces : actuel | ×2 | ×3 |
|---|---|---|---|
| Néon | 140 | 524 | 1 094 |
| Guppy mâle | 174 | 798 | 1 676 |
| Koï | 318 | 1 150 | 2 494 |

Fluidité de l'application en rendu logiciel (SwiftShader, proche d'un vieux PC sans carte
graphique), bac de départ, selon la seule taille du pixel :

| Taille du pixel | 1280 × 720 | 1920 × 1080 |
|---|---|---|
| 3 (actuel) | 18,3 images/s | 10,0 images/s |
| 2 | 11,8 images/s | 6,6 images/s |
| 1 | 4,9 images/s | 2,3 images/s |

Mesure : build de développement, Chromium sans tête avec SwiftShader, 8 s après 6 s de
chargement, conteneur partagé. Seuls les **rapports** comptent : pixel 2 coûte environ 35 % de
fluidité, pixel 1 environ 75 %. Le surcoût des faces (×4 à ×8 par poisson) n'est pas compté ici :
à mesurer au premier lot. Le guide du débutant était ouvert au premier lancement, la scène
restant rendue derrière lui.

## Options

| Option | Pour | Contre |
|---|---|---|
| ×2, pixel 2 | Espèces reconnaissables à zoom normal ; coût raisonnable (≈ 2,3 fois plus de pixels, ≈ 4 fois plus de faces par poisson) | Le néon reste petit à zoom normal |
| ×3, pixel 1 | Détail maximal (barbillons, drapeau du guppy) | ≈ 9 fois plus de pixels et ≈ 8 fois plus de faces ; 2 à 5 images/s en rendu logiciel : **inutilisable sur un vieux PC** sans repli ; le grain pixel art disparaît presque à zoom normal |
| Mixte : ×3, pixel 2 | Détail visible en vue rapprochée, grain conservé | Détail perdu à zoom normal |

## Décision

Mathis retient la finesse ×3, en sachant qu'au-delà, à zoom normal, un voxel deviendrait plus
petit qu'un pixel d'écran : le réalisme se gagne ensuite par la lumière, la palette, les
proportions et le mouvement, pas par plus de voxels.

1. **Modèles en ×3**, **générés** à partir des proportions (`fish-shape.ts`), plus dessinés à la
   main ; données de forme sourcées ou marquées « approximation de jeu ».
2. **Taille du pixel adaptative** : 1 si la fluidité tient, 2 puis 3 sinon. Elle devient un
   réglage d'exécution au lieu d'une constante.
3. **Bouton « Mode faible capacité »** (demande de Mathis) : pixel 3, gabarits actuels (×1),
   effets réduits, choix mémorisé sur l'appareil. Les gabarits dessinés à la main sont donc
   conservés pour ce mode.
4. **Ombres et palette élargie** en priorité après le branchement : les poissons paraissent
   plats aujourd'hui, c'est le plus gros gain de réalisme. Palette : ADR à part.
5. Nageoires du corps fines (une couche) ; épaisseur par voxel quand la finesse le permet.
6. **Modèle ×6** pour le seul animal suivi en vue rapprochée, plus tard.

## Conséquences

- Lots #926 à #934, dans l'ordre : branchement, pixel adaptatif et bouton (#926) ; ombres et
  palette (#927) ; formes fidèles des 29 espèces par groupes (#928 à #933) ; ×6 en vue
  rapprochée (#934). Ils viennent après les lots grand public #912 à #922.
- Le lot #921 ne traite plus que le fonctionnement hors ligne.
- Les empreintes de non-régression ne changent pas : la simulation n'est pas touchée.
