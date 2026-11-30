# 0198 — Curiosité pour un décor nouvellement posé

- Statut : acceptée
- Date : 2026-11-30
- Auteur : Dev

## Contexte

Issue #908 (épopée v1.37 « Le bac qui se comporte ») : quand le joueur pose un élément dans
l'éditeur du décor, les animaux l'évitent sans le remarquer. Les curieux (gouramis, koïs)
doivent venir l'inspecter puis reprendre leurs habitudes ; les craintifs, s'en tenir écartés
un peu plus longtemps. Contraintes : simulation pure et déterministe, empreintes de
non-régression inchangées sans pose, état non sauvegardé, `sim/world.ts` et `aquarium-host`
à leur limite de taille, évitement des obstacles jamais contourné.

## Décision

1. **Module pur `sim/novelty.ts`** : `noveltyInterest(espèce, âge)` (1 → 0 en 60 s pour les
   curieux : gourami, gourami miel, koï, poisson rouge), `noveltyWariness` (1 → 0 en 90 s pour
   les craintifs : néon, rasbora), et `steerNoveltyInPlace`, qui ne pilote que le **cap** du
   nageur, d'au plus 1,2 rad/s × intensité (sous la vitesse de virage de l'évitement).
2. **Arrêt à la distance d'évitement** : à moins de 0,8 m de la surface de l'élément, un
   curieux vise l'élément tant qu'il est au-delà de `wallMargin + AVOID_ZONE` (distance où
   l'évitement des obstacles commence), puis suit la tangente de cet anneau, du côté de son cap :
   il en fait le tour. Un craintif à moins de cet anneau plus 0,12 m vire à l'opposé.
3. **État éphémère `World.novelty`** (sphères de l'élément, temps de pose) : posé par l'éditeur
   (`noticeDecorInPlace`, `sim/world-novelty.ts`) après un ajout ou un glisser-lâcher
   accepté ; effacé par `setDecorInPlace` (tout autre décor, chargement compris) et par le pas
   de santé quand il n'agit plus (90 s). `savedWorld` ne le connaît pas : jamais sauvegardé.
4. **Ordre dans `afterSwimInPlace`** : fuite d'un tapotement, sinon curiosité, puis courant.
   L'évitement du pas suivant garde la priorité ; le filet de sécurité de `stepFish` empêche
   toute traversée.
5. **Capture** : `nouveaute=1` pose le dernier élément du décor 5 s avant le temps de capture
   (séries `three-quarter-nouveaute`, `bassin-three-quarter-nouveaute`).

## Options écartées

- **Point visé de `swimmerTarget`** (comme la nourriture) : aurait profité de l'inclinaison et
  de la priorité de l'évitement, mais impose de modifier `sim/world.ts`, à sa limite.
- **Mémoire par individu** (déjà vu / pas vu) : hors périmètre de l'issue.

## Conséquences

- Sans pose, simulation identique au bit près ; les empreintes ne changent pas.
- Le pilotage est horizontal : un curieux au-dessus d'un rocher posé tourne au-dessus de lui
  sans descendre. Un suivi en hauteur demanderait le point visé (option écartée).
- L'état garde les sphères de l'élément : déplacé ou supprimé ensuite, le décor est remplacé
  et la curiosité effacée.
