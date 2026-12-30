# 0204 — Diffuseur décoratif et nombre de coraux du récif

- Statut : acceptée ; point 1 remplacé par l'ADR 0231 (cycle 584)
- Date : 2026-12-02
- Auteur : Dev, cycle 356, issue #498 (décision de Planif dans la rétro #982)

## Contexte

Deux points restaient ouverts depuis #446 parce qu'ils pouvaient changer les trajectoires ou
les captures :

1. **Diffuseur d'air** (#62, point 2). Le diffuseur du bac tropical (2,4 × 1,2 cm, ADR 0017)
   n'est pas un obstacle de `decorObstacles` : un corydora peut le traverser. En faire un
   obstacle changerait les trajectoires du bac tropical, donc les captures, l'e2e de population
   et les empreintes de non-régression.
2. **Coraux du récif** (#159, point 1). `REEF.corals.count` visait 7 à 9 colonies, mais le
   fond occupé (décor, anémones, marges) en fait omettre après `CORAL_ATTEMPTS` essais : 4 à 6
   en général, 6 pour la graine 42 des captures. Le réglage annonçait donc un nombre jamais
   atteint. Garantir le minimum (repli à échelle réduite) changerait les captures du récif.

## Décision

1. **Le diffuseur reste décoratif.** Il est petit, posé au fond, et un poisson qui le frôle ou
   le traverse ne se remarque pas à l'échelle du pixel art. Il n'entre pas dans
   `decorObstacles` ; trajectoires et captures inchangées.
2. **`REEF.corals.count` est abaissé à `{ min: 6, max: 6 }`**, la valeur réellement obtenue
   pour la graine 42. `coralLayout` tire toujours le nombre visé avec un seul tirage, quelle
   que soit la plage, puis place les colonies dans le même ordre : pour la graine 42, la
   disposition est identique au bit près (vérifiée avant et après). Le nombre reste un nombre
   visé, borné par `count.max`.

## Options écartées

- **Diffuseur en obstacle** : change les trajectoires sans gain visible ; à reprendre seulement
  si le diffuseur grossit ou devient un élément de `World.decor`.
- **Garantir 7 coraux par repli à échelle réduite** : change les captures du récif et ajoute du
  code pour un gain visuel non demandé par la DA.

## Conséquences

- Captures et empreintes de non-régression inchangées.
- Le réglage du récif dit ce que le bac montre ; pour d'autres graines, le nombre obtenu ne
  dépasse plus 6 (il était déjà de 4 à 6 sur les graines testées).
- #498 est close.
