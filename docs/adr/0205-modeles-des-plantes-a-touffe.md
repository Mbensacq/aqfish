# 0205 — Modèles voxel propres aux plantes à touffe

- Statut : acceptée
- Date : 2026-12-02
- Auteur : Dev, cycle 357, issue #968 (partie A de #915)

## Contexte

Les six espèces à touffe du catalogue (anubias nain, fougère de Java, mousse de Java,
cryptocoryne de Wendt, plante-épée de l'Amazone, sagittaire naine) partageaient la touffe
générique de `sim/plant.ts` : six à neuf brins d'un voxel. Aucune n'était reconnaissable.

Le modèle de `sim/plant.ts` sert aussi à la simulation : base de la plante, sphère de collision
au collet, feuilles où le triton pond (`sim/eggs-leaf.ts`). Le changer déplacerait des œufs et
changerait les empreintes de non-régression, pour un travail qui ne porte que sur l'apparence.

## Décision

1. **Rendu seulement.** Les modèles propres sont dans `render/tuft-species-models.ts`, tracés
   avec un pinceau voxel pur (`render/plant-voxel-brush.ts` : feuille = pétiole puis limbe dont
   la largeur suit un profil, le long d'un chemin qui s'arque). Ils produisent un `PlantModel`
   (même type que la simulation), donc le même maillage, la même ondulation (`plant-sway`) et
   le même contour. `decorPlantLook(item)` choisit le modèle affiché : celui de l'espèce pour une
   touffe (espèce écrite, sinon cryptocoryne par défaut), le générique sinon.
2. **Une fiche de rendu par espèce** (`TUFT_SPECIES_SHEETS`) : hauteur et rayon maximaux (en
   voxels à l'échelle 1, vérifiés par les tests), facteur d'ondulation (anubias 0,3 et mousse
   0,25 rigides, cryptocoryne 0,6, plante-épée 0,8, sagittaire 1, fougère 1,3 souple) et
   couleurs prises dans les teintes de végétation existantes de la palette (aucune couleur
   ajoutée).
3. **Épiphytes** (anubias, fougère) : rhizome couché sur la rangée du bas, d'où partent les
   feuilles ; il affleure son support comme le collet affleure le sable. La mousse est un
   coussin bas.
4. **Graine** : la phase d'ondulation est le premier tirage de la graine, comme dans le modèle
   générique ; la plante garde son rythme.
5. **Captures** : `plante=<espèce>` (mode capture) remplace le décor par une plante seule,
   posée sur une roche si c'est une épiphyte ; `front-plante-<espèce>` dans le harnais.

## Options écartées

- **Changer `sim/plant.ts`** : un modèle commun aurait aussi aligné la ponte du triton sur les
  feuilles visibles, mais au prix des empreintes et des trajectoires (collision des plantes à
  tige inchangée, mais ponte et base touchées), hors du périmètre « rendu ».
- **Modèles dessinés en lignes de caractères** : contraire à `docs/EDITION-GRAND-PUBLIC.md` § 5
  (formes générées depuis des proportions, pas dessinées).

## Conséquences

- Les décors existants gardent leurs données ; seules leurs touffes changent d'apparence (les
  touffes sans espèce deviennent des cryptocorynes). Captures du bac tropical modifiées.
- Limite connue : les œufs du triton se posent sur les feuilles du modèle générique ; sur une
  touffe (sagittaire en eau froide), ils peuvent ne pas coïncider avec une feuille visible.
  À aligner si la ponte est revue (partie B ou lot suivant).
- Les touffes ont plus de voxels qu'avant (de l'ordre de 150 à 500 contre 60) : fluidité
  mesurée dans la PR.
- La partie B (#915) pourra suivre le même schéma pour les plantes hautes et flottantes.
