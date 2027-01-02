# 0234 — Meubles de la pièce remis en place au redimensionnement du bac

- Statut : acceptée
- Date : 2027-01-02
- Auteur : Dev, cycle 603, issue #200 (points 3 et 4)

## Contexte

Le meuble du bac, les murs et la porte de la pièce suivent les dimensions du bac
(`roomArea`), les poutres sa hauteur et celle de son meuble. Depuis l'ADR 0049, un
redimensionnement ne touchait pas aux meubles posés : allonger le bac faisait entrer son
meuble dans une table voisine, le réduire laissait un canapé dans un mur.

## Décision

- **Seuls les éléments gênés bougent** (`refitRoom`, `sim/room-refit.ts`) : hors de la pièce,
  dans le meuble du bac, devant la porte, dans un meuble support ou un bac posé, ou plus haut
  que le dessous des poutres. Les autres gardent leur pose à l'identique.
- **Place libre la plus proche au parquet**, d'un bloc avec ce que l'élément porte. Recherche
  exacte au centimètre : sur chaque axe, la place la plus proche est sur place, ou contre un
  bord de l'aire ou d'une emprise prise. À distance égale, vers l'avant puis vers la droite.
- **Rien n'est supprimé** : sans place libre, l'élément reste où il est.
- **Quand** : au geste de redimensionnement (`TankPlaceController`), pièce affichée ou non, et
  seulement pour le bac tropical, celui de la pièce. Ni à la relecture d'une sauvegarde, ni en
  capture.
- **Plante en pot gardée à 96 cm** (pot de 32 cm), après l'avoir regardée à côté du bac et du
  canapé. Au sol, elle dépasse à peine le dossier du canapé (80 cm) et s'arrête au tiers bas de
  la vitre (bac et meuble : 1,35 m) : la taille d'une vraie plante d'intérieur. Posée sur la
  table basse, elle arrive au haut du bac sans le cacher.

## Options écartées

- **Refuser le redimensionnement**, comme pour un meuble support (#311) : une table décorative
  empêcherait d'agrandir le bac.
- **Répartir les meubles selon les proportions**, comme le décor du bac (#185) : tous
  bougeraient à chaque cran, même loin du bac.
- **Revenir à la place d'origine quand le bac reprend sa taille** : il faudrait mémoriser une
  place de plus par élément, et un meuble non gêné bougerait.

## Conséquences

- Cran par cran, un élément est poussé juste assez : il ne dérive pas, et ne revient pas quand
  le bac rétrécit.
- La place la plus proche peut être devant le meuble du bac plutôt qu'à côté : un élément peu
  profond (étagère) masque alors des portes. Il se replace à la souris (ADR 0050).
- Aucun réglage de l'interface ne change la hauteur du meuble du bac ; `refitRoom` traite déjà
  ce cas, à appeler si un tel réglage arrive.
- Un élément dont la place dépend d'un autre, lui aussi gêné, est réessayé après lui. Dans une
  pièce presque pleine, une place qui demanderait d'écarter un élément non gêné n'est pas
  cherchée.
