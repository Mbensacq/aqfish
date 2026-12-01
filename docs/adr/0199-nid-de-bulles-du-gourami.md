# 0199 — Nid de bulles du gourami : modèle d'état à hystérésis

- Statut : acceptée
- Date : 2026-12-01
- Auteur : Dev, cycle 345, issue #907

## Contexte

Épopée v1.37 « Le bac qui se comporte » : le gourami nain (Trichogaster lalius) n'avait pas son
comportement le plus reconnaissable. Le mâle, bien nourri, dans une eau chaude et calme, souffle
à la surface un radeau de bulles, le garde, puis le laisse se défaire quand les conditions se
dégradent. Contraintes : simulation pure et déterministe, bacs sans gourami identiques au bit
près (empreintes et captures), état sauvegardé, `sim/world.ts`, `sim/journal.ts` et
`sim/save.ts` proches de leur limite de taille.

## Décision

1. **Quatre états** (`sim/bubble-nest.ts`) : absent (`World.bubbleNest` absent), en
   construction, achevé, abandonné. Le nid garde son bâtisseur, sa position à la surface (sous
   le mâle au début, à `NEST_RADIUS` des parois), sa durée de construction, le temps déjà passé
   à construire et le temps d'entrée dans l'état.
2. **Conditions à deux seuils** (`nestConditions(animal, eau, courant)`) : `favorable` (faim
   ≤ 0,6, santé ≥ 0,8, eau ≥ 25 °C) pour commencer et avancer ; `tenable` (faim < 0,9, santé ≥
   0,5, eau ≥ 24 °C) pour attendre sans avancer ni abandonner ; `defavorable` sinon, et
   toujours sans mâle adulte ou avec un courant fort. L'hystérésis évite qu'un nid bascule à
   chaque repas ou au moindre écart de température. Le bac tropical par défaut (24 °C) ne
   commence jamais de nid : il faut relever le chauffage.
3. **Transitions pures** (`nextBubbleNest`) : absent → en construction (premier mâle
   favorable, ordre des entités) ; en construction → achevé quand le temps de construction
   atteint la durée, tirée du hachage (graine, bâtisseur) dans [60, 180[ s ; en construction
   ou achevé → abandonné aux conditions défavorables (bâtisseur disparu compris) ; abandonné →
   absent après `NEST_DISSOLVE_SECONDS` (60 s). Le temps passé à construire est borné par la
   durée : un gros pas (`sim/ecosystem-step.ts`, qui passe aussi par `stepHealthStageInPlace`)
   achève le nid sans dépasser.
4. **Mâle** : le gourami nain n'a pas de femelle rendue ; les identifiants pairs sont les
   mâles (miroir de `isFemale`, où les impairs sont les femelles des vivipares sans
   dimorphisme). Seul le gourami nain construit (gourami miel : hors périmètre).
5. **Garde** (`guardNestInPlace`, `sim/swim-aftermath.ts`) : le bâtisseur d'un nid en
   construction ou achevé qui s'en éloigne de plus de 10 cm vire vers lui, d'au plus
   0,8 rad/s, après la fuite d'un tapotement et la curiosité d'une pose ; l'évitement garde la
   priorité.
6. **Sauvegarde** : `bubbleNest` écrit seulement s'il y a un nid, relu par
   `sim/save-bubble-nest.ts` (lecteur d'état de `STATE_READERS`). **Journal** : sorte `nid`
   (famille « Reproduction »), « Nid de bulles construit : Gourami nain », une fois par nid
   achevé (`sim/journal-nest.ts`).
7. **Rendu** (`render/bubble-nest-layer.ts`) : douze voxels crème aplatis en spirale (angle
   d'or) posés sur la surface, apparus un à un pendant la construction et retirés pendant que le
   nid se défait (`nestBubbleCount`), liseré `eauClaire`, `eauTresClaire` une fois abandonné.
   Couche créée et ajoutée en dernier, masquée sans nid : captures existantes identiques à
   l'octet. Captures `top-nid` et `side-nid` (paramètre `nid=1` : eau à 26 °C et animaux
   rassasiés à t = 0, nid achevé à 120 s, sans raccourci de simulation).

## Options écartées

- **Une fonction d'état sans mémoire** (`bubbleNestState(animal, eau, courant)` qui
  déduirait l'état des seules conditions) : un nid achevé ne se distingue pas d'un nid en
  construction sans mémoire du temps passé. La signature de l'issue devient `nestConditions`
  (conditions pures) et `nextBubbleNest` (transitions) ; `bubbleNestState(nid)` donne l'état.
- **Un champ « sexe » sur les animaux** : schéma de sauvegarde des animaux élargi pour une seule
  espèce ; l'alternance des identifiants suffit et ne coûte aucun tirage.
- **Un tirage au début de la construction** : déplacerait les générateurs des poissons ; le
  hachage (graine, bâtisseur) donne la même durée après rechargement.

## Conséquences

- Les bacs sans gourami mâle adulte ne calculent rien de plus (une boucle sur les entités) ;
  les empreintes de non-régression sont inchangées.
- Un nid se relance après s'être défait si les conditions redeviennent favorables : nourrir et
  chauffer le bac suffit à revoir un nid.
- Ponte dans le nid et soin des œufs par le mâle : à bâtir sur cet état (hors périmètre).
