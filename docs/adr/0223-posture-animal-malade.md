# 0223 — Un animal malade penche et pique du nez

- Statut : acceptée
- Date : 2026-12-27
- Auteur : Dev, cycle 555, issue #218

## Contexte

Depuis l'ADR 0054, un animal en mauvaise santé ternit et nage moins vite. Le ternissement ne se lit
qu'en comparant deux images, et l'augmenter ramène néons et guppys à la couleur du sable après la
passe palette. L'issue #218 demande un signe autre que la couleur, sans rien changer à santé 1.

## Décision

1. **Une posture** (`render/sick-pose.ts`) : au plancher de santé, l'animal roule de 0,6 rad sur un
   flanc (l'un ou l'autre selon son identifiant) et, s'il nage, tend vers 0,5 rad nez vers le bas.
2. **Le seuil du tableau de bord**, `SICK_HEALTH` (0,8) : à ce seuil, 60 % de la posture, puis de
   plus en plus jusqu'au plancher. Elle s'installe entre 0,82 et 0,8 pour ne pas basculer l'animal
   d'une image à l'autre.
3. **Rendu seul**, dans `FishOrientation` : la bouche, la gorge et le contour de suivi suivent le
   corps. Ni l'état, ni les sauvegardes, ni les empreintes de non-régression ne changent.
4. **Marcheurs du fond et amphibiens** : roulis seul, ils sont posés. Un nageur de fond peut piquer
   du nez sans traverser le sable, `wallMargin` valant au moins une demi-longueur de corps. Un
   poisson déjà plus piqué (fouille, picorage) garde son inclinaison.
5. **Morts inchangés** : ventre en l'air ou couchés sur le flanc (90 degrés ou plus), et grisés.

## Options écartées

- **Nageoires repliées** : un pixel ou deux sur un néon, invisible à la taille par défaut.
- **Nage plus basse dans la simulation** : déplace les trajectoires et leurs empreintes, et ne se
  lit pas chez les espèces de fond.
- **0,65 rad nez vers le bas** : essayé sur capture, le poisson semblait plonger.

## Conséquences

- Une maladie visible à santé encore haute garde ses propres signes, sans la posture.
- Une pièce posée sur un animal doit reprendre son roulis (`docs/PIEGES.md`).
