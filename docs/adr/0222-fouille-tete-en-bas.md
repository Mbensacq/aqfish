# 0222 — Le koï et le poisson rouge fouillent le fond tête en bas

- Statut : acceptée
- Date : 2026-12-26
- Auteur : Dev, cycle 550, issue #1396

## Contexte

L'issue #1396 demande que le koï et le poisson rouge fouillent le fond, basculés d'au moins 25
degrés, dans un léger nuage de substrat. La fouille du corydora existe (ADR 0106), mais son geste
est un angle fixe ajouté par le rendu pendant tout l'épisode. Le corydora vit au fond ; le koï et le
poisson rouge nagent en pleine eau, et l'évitement du fond les gardait à 3 ou 4 cm de leur plancher
de nage. Le même geste les aurait montrés tête en bas en pleine eau, et redressés d'un coup de 43
degrés à la disparition du dernier granulé.

## Décision

1. **Un comportement `bascule`**, avec les conditions de la fouille (granulé posé, un épisode par
   fenêtre) et des épisodes de 14 à 20 s, le temps de descendre. La nourriture en vue reste
   prioritaire. Les alevins en sont exclus : ils restent dans leurs plantes.
2. **La posture est l'inclinaison simulée** (`Fish.pitch`). Pendant la fouille seulement, le fond ne
   repousse plus le poisson ; il descend à 23 degrés, puis bascule jusqu'à 43 degrés au plancher de
   nage. Il revient à plat à la vitesse d'inclinaison ordinaire.
3. **Le rendu lit la posture** (`digShare`) : hochement et nuage viennent et partent avec elle.
4. **La vase du bassin se soulève** comme le sable. Un fond de roche ne donne aucun nuage.
5. La borne d'inclinaison des sauvegardes suit (`steepestDive`) pour ces deux espèces.

## Options écartées

- **Angle ajouté par le rendu**, comme pour le corydora : saut visible au début et à la fin, et
  poissons basculés loin du fond.
- **Augmenter `maxPitch`** : toute la nage des deux espèces aurait changé.

## Conséquences

- Trois empreintes changent, toutes avec des koïs ou des poissons rouges nourris : `bassin+nourri`,
  `hiver-bassin`, `poissons-rouges-etroit`. Sans granulé posé, la nage est identique au bit près.
- Une sauvegarde prise en pleine fouille est refusée par une version antérieure à celle-ci.
- Dans le bac d'eau froide, plus profond, la fouille est plus rare que dans le bassin.
- Un fond couvert de roches n'empêche pas la bascule : à la graine 7, un koï et un poisson rouge
  nourris y dépassent 25 degrés (`sim/floor-dig.spec.ts`, #1407).
