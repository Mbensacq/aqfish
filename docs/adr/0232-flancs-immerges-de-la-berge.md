# 0232 — Flancs immergés de la berge éclairés comme une pente

- Statut : acceptée ; remplace, pour les seuls flancs immergés, les couleurs de l'ADR 0034
- Date : 2026-12-31
- Auteur : Dev, cycle 585, issue #1460

## Contexte

La pente immergée du paludarium est faite de marches de 1 cm : dessus `sable`, flancs
`sableSombre`. Moins éclairés, les flancs sortaient de la passe palette en `roche` (gris), deux
tons sous le dessus : la pente se lisait comme un peigne, et les racines, du même gris, s'y
perdaient.

## Décision

- Flancs des marches immergées en `sable`, comme le dessus.
- Leur normale d'éclairage est inclinée de 10° vers le haut (`UNDERWATER_FLANK_TILT`,
  `render/terrain-mesh.ts`). Ils s'affichent en `sableSombre`, un ton sous le dessus. Les positions
  ne changent pas.
- La coupe contre la vitre reste `sableSombre` : elle prend toujours le flanc de `terre`.

De 0,1 à 0,25 rad, l'image est la même en trois-quarts, dessus, face et côté, à sept heures de la
journée : 10° est au milieu de cette marge.

## Options écartées

- **`sable` sans inclinaison** : flancs affichés `sableOmbre`, les rayures restent.
- **`sableClair` sans inclinaison** : rayures douces devant la vitre, mais taches
  `vegetationLumineuse` sous la surface.
- **Inclinaison de 0,35 à 0,7 rad** : mêmes taches vertes.
- **Inclinaison de 0,9 rad et plus** : plus aucune marche, la pente devient un aplat sans relief.
- **Racines d'une autre couleur** : elles ne sont pas la cause ; une fois les flancs éclaircis,
  elles se détachent.

## Conséquences

- Seules les captures `paludarium-*` changent.
- Une nouvelle lumière ou une nouvelle couleur d'eau du paludarium demande de revérifier l'absence
  de taches vertes dans l'eau peu profonde.
