# 0208 — Repérer les animaux : cartel au survol, légende, contour de l'animal suivi

- Statut : acceptée
- Date : 2026-12-02
- Auteur : Dev, cycle 360, issue #919 (`docs/EDITION-GRAND-PUBLIC.md` § 4)

## Contexte

Mathis craint qu'on ne sache pas quel poisson est lequel. L'issue #919 demande un petit cartel
(nom courant, nom scientifique, lien vers la fiche) au survol ou au toucher d'un animal, une
légende des espèces présentes dont un clic montre les individus, et le contour de l'animal suivi
par la caméra (#893). Trois contraintes : rien ne doit coûter à chaque image hors survol, la
simulation reste intacte (aucune empreinte ne change), et `render/aquarium-view.ts` comme
`ui/aquarium-host/aquarium-host.ts` sont à leur limite de taille (`qualite-exceptions.json`).

## Décision

1. **Désigner l'animal sous le pointeur par la géométrie du monde**, pas par le rendu :
   `sim/animal-spot.ts` (`animalUnderRay`) cherche, le long du rayon de la caméra
   (`AquariumView.pickRay`), l'animal dont le centre est le plus près du rayon rapporté à son
   rayon de repérage (`max(2 cm, 0,6 × longueur du corps)`, approximation de jeu) ; à égalité,
   le plus proche de la caméra. Pas de lancer de rayon Three.js sur les maillages instanciés :
   les poissons ne font que quelques pixels, une zone un peu plus large qu'eux se vise mieux,
   et la fonction pure se teste sans WebGL.
2. **Écoute du pointeur hors de la boucle d'images** (`ui/animal-spot/animal-spot-pointer.ts`,
   branchée par `ViewBuilder` en vue manipulable seulement) : survol à la souris, au plus une
   recherche toutes les 50 ms ; toucher bref (moins de 10 px de déplacement) au doigt ; rien
   bouton enfoncé ni pendant l'édition du décor. L'animal montré vit dans un état de vue
   `AnimalSpotStore` (`providedIn: 'root'`, jamais sauvegardé) ; le cartel reste 1,5 s après
   que le pointeur a quitté l'animal, et tant que le pointeur est dessus, pour qu'on puisse
   cliquer « Fiche ».
3. **La légende réutilise la mise en évidence des alertes** (#483, ADR 0115) :
   `AlertHighlightController.highlightSpecies` met en évidence tous les individus de l'espèce
   avec le même repère fixe et la même durée (6 s). Les effectifs viennent du signal
   `population` de l'hôte, déjà tenu à jour à chaque ajout et retrait.
4. **Contour par coque inversée dans la couche de poissons** (`render/fish-outline.ts`) : les
   faces arrière du corps et de la queue de l'animal suivi, agrandies de 1,45, en aplat jaune
   (`poissonJaune`, la couleur de désignation des repères d'alerte), au même rang de rendu que
   les poissons ; le test de profondeur n'en laisse voir que le bord. `FollowDriver` le pose à
   chaque image du suivi (`AquariumView.setFollowOutline`) et le retire à l'arrêt.

Aucun de ces éléments ne bouge de lui-même : « Réduire les mouvements » n'a rien à retirer. Rien
n'apparaît en capture ni en fond d'écran (vue non interactive, aucun suivi) : les captures par
défaut ne changent pas.

## Options écartées

- **Lancer de rayon Three.js sur les `InstancedMesh`** : précis au pixel, donc trop strict pour
  un néon de 3 pixels, et lié au rendu (tests avec WebGL simulé).
- **Recherche à chaque image** (dans `FramePainter`) : coût permanent même sans survol.
- **Contour en post-traitement** (détection de bords sur un tampon d'identifiants) : une passe
  et une cible de rendu de plus pour un seul animal.
- **Cartel qui suit le pointeur** : on ne pourrait jamais atteindre « Fiche ».

## Conséquences

- `AquariumView` gagne `setFollowOutline` ; deux enveloppes privées de l'hôte (`createView`,
  `scheduleFrame`) sont remplacées par leur appel direct pour rester sous sa limite de taille.
- Un animal qui nage pendant le survol garde son cartel à l'endroit où il est apparu.
- Le contour suit la coque du modèle (corps et queue) ; les gestes et la mort retirent le suivi,
  donc le contour, comme avant (#893).
