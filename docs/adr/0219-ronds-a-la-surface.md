# 0219 — Des ronds à la surface quand un animal la touche

- Statut : acceptée
- Date : 2026-12-23
- Auteur : Dev

## Contexte

Issue #1326 : quand un poisson monte respirer l'air (ADR 0216, 0218) ou gobe un granulé qui
flotte encore, rien ne le montre vu de dessus. La pluie (ADR 0032) et le tapotement sur la
vitre (ADR 0194) ont déjà leurs ronds. Le rond doit apparaître au point et à l'instant du
contact, au temps simulé (contrat de capture), sans allocation par image.

## Décision

- **Contacts notés par la simulation** (`sim/surface-ripples.ts`) dans `World.surfaceRipples`
  (point x, z et instant), état **transitoire** comme `World.glassTap` : absent sans rond actif,
  retiré après la nage quand le dernier s'est effacé (`forgetSurfaceRipplesInPlace`, aussi en mode décor), jamais
  sauvegardé. Au plus `SURFACE_RIPPLE_CAPACITY` (8) ronds ; au-delà, le plus ancien sort. Il
  n'agit sur rien d'autre : nage, faim et eau restent identiques au bit près.
- **Montée pour respirer** : contact au pas du demi-tour à la surface, lu après la nage
  (`afterSwimInPlace`) : `fish.ascent` vaut exactement la moitié de `ascentDuration` (posé par
  `nextGulpAscent` à ce seul pas) et le poisson est à moins de `GULP_TOUCH_MARGIN` de sa limite
  haute. Un demi-tour sous la surface (nourriture tombée) ne compte pas. Aucun champ ajouté au
  poisson.
- **Granulé gobé à flot** : `eatMassInPlace` reçoit le monde en paramètre facultatif et note un
  contact quand le granulé mangé est encore à son altitude de flottaison (`pelletAtSurface`).
- **Rendu** (`render/surface-ripple-layer.ts`) : un anneau plat par rond possible, géométrie
  partagée et matériaux créés une fois, couleur `RIPPLE_COLOR` (`eauTresClaire`, celle de
  l'onde du tapotement). L'anneau s'élargit de 1,2 à 7 cm en 0,9 s, opaque 60 % du temps puis
  effacé : à demi transparent, la passe palette le fondait dans les reflets de la surface en
  vue trois-quarts. Coupé par « Réduire les mouvements » (`ViewLayers.setStill`). Géométrie
  sans index, positions seules, envoyée dès la première image par une amorce invisible : le
  premier rond ne crée aucun tampon WebGL (endurance du fond d'écran).

## Options écartées

- **Rond déduit du rendu à chaque image** (comparer l'état d'une image à la précédente) : non
  déterministe (dépend de la cadence), et une capture, qui ne rend qu'une image, ne verrait
  jamais le contact.
- **Rond déduit de `fish.ascent` seul**, sans état : la position du contact est perdue (le
  poisson repart) et un demi-tour causé par la nourriture ne se distingue plus après coup.

## Conséquences

- Empreinte de non-régression « tropical » à 5 min changée : un corydora vient de toucher la
  surface (seul ajout à l'état, l'empreinte sans `surfaceRipples` est l'ancienne).
- Les captures du contrat (30 s) sont inchangées : aucun contact dans les 0,9 s qui précèdent.
  Nouvelles captures `top-rond-surface` et `three-quarter-rond-surface` (51,4 s).
