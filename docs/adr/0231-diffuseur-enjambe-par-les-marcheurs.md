# 0231 — Le diffuseur, relief du fond pour les animaux qui marchent

- Statut : acceptée ; remplace le point 1 de l'ADR 0204
- Date : 2026-12-30
- Auteur : Dev, cycle 584, issue #62 (point 2)

## Contexte

L'ADR 0204 laissait le diffuseur du bac tropical (2,4 × 1,2 cm) décoratif : en faire un obstacle
aurait changé les trajectoires de tout le bac, sans gain visible. L'issue #62 demande qu'aucun animal
ne le traverse et cite le corydora.

Mesures dans le décor de départ, huit animaux d'une même espèce :

- **Nageurs** : aucun ne le touche. Le centre du plus bas (corydora) reste à 3 cm du sable, le
  dessus du diffuseur à 1,2 cm. Ils passent au-dessus.
- **Marcheurs** (crevette cerise, neritine) : leurs pattes sont sur le sable, ils le traversent. En
  30 min simulées, c'est le cas sur 12 graines de crevettes sur 12, et 11 de neritines sur 12.

## Décision

Pour les marcheurs, le diffuseur est un **relief du fond**, pas un obstacle. `groundHeight`
(`sim/walker-ground.ts`) ajoute au sable `diffuserRelief` (`sim/diffuser.ts`) : pleine hauteur sur lui et sur un palier de 1,8 cm, puis
une rampe de 2,4 cm. L'animal monte dessus, passe et redescend. Un animal déjà dedans (ancienne
sauvegarde, bac redimensionné) monte à 12 cm/s au plus, soit 2 mm par pas.

Plus aucun relevé dans le diffuseur sur les mêmes 12 graines de crevettes, ni sur les graines des
tests.

## Options écartées

- **Obstacle dans `World.obstacles`** : écarterait aussi les nageurs, qui ne le touchent pas ; une
  boîte compterait comme un corail dans le volume d'eau (`boxObstaclesLiters`) ; les contrôles de la
  sauvegarde, de l'édition du décor et du redimensionnement comptent les obstacles.
- **Obstacle pour les marcheurs seulement** : essayé. Ils gardent 5 cm de marge ; entre le diffuseur
  et le rocher voisin se formait une poche où une crevette restait jusqu'à 29 min (12 graines, au
  moins 11 min chacune), contre 2 min avant.
- **Rester décoratif** : la crevette et la neritine continueraient de le traverser.

## Conséquences

- Les trajectoires des nageurs et les autres environnements sont inchangés ; celles des crevettes et
  des neritines du bac tropical changent près du diffuseur.
- Les pauses des crevettes près du diffuseur ne s'allongent pas : sur 40 graines, 14 dépassent une
  minute, contre 25 avant. La plus longue passe de 131 à 182 s.
- Un marcheur plus long que 10 cm ajouté au bac tropical demanderait un palier plus large
  (`DIFFUSER_APRON`).
