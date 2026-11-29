# 0194 — Qualité du rendu : silhouettes fines, pixel adaptatif, mode faible capacité

- Statut : acceptée
- Date : 2026-11-29
- Auteur : Mathis

## Contexte

L'ADR 0193 a retenu la finesse ×3 pour les animaux, une taille de pixel de scène adaptative et
un bouton « mode faible capacité » (demande de Mathis), lot #926. Le générateur de silhouettes
(`render/fish-shape.ts`) et les formes du néon, du guppy mâle et de la koï existaient, sans
être branchés : le site montrait toujours les gabarits dessinés à la main.

Contraintes : `aquarium-host.ts`, `aquarium-view.ts` et `fish-model.ts` sont au plafond de leur
exception de taille ; les tests de bout en bout tournent en rendu logiciel, où un pixel de 1
est environ quatre fois plus lent (ADR 0193) ; les captures doivent rester reproductibles.

## Décision

1. **`render/render-quality.ts`** : état de module `{ fishDetail, pixelSize, adaptive }`.
   Valeur par défaut `SIMPLE_QUALITY` (gabarits à la main, pixel 3, aucune adaptation) : tout
   ce qui ne règle pas la qualité (tests, captures) garde le rendu d'avant.
2. **Démarrage** (`RenderQualityState.applyStartup`, appelé par le composant racine avant la
   création de la vue, `startupQuality`) : `qualite=fine|faible` prime ; sinon rendu simple en
   capture, dans un navigateur piloté (`navigator.webdriver`) et en fond d'écran ; sinon mode
   faible capacité mémorisé (`aqfish.faible-capacite`) ou qualité fine (`FINE_QUALITY` : pixel 1,
   adaptatif). Les réglages n'appellent jamais `applyStartup` : leurs tests ne touchent pas à
   l'état global.
3. **Géométries** (`render/fish-geometry.ts`, sorti de `fish-model.ts`) : en qualité fine, une
   espèce qui a une forme (`neon/fuseau`, `guppy/guppy-male`, `koi/koi`) est rastérisée à ×3
   (colonnes du gabarit à la main × 3), une fois par espèce et silhouette ; les nageoires du
   corps sont fusionnées sur une seule couche. Les autres espèces gardent leur gabarit.
4. **Taille du pixel** : `FramePipeline.resize`, appelé à chaque image, compare aussi la taille
   du pixel courante et recrée les cibles quand elle change (`PalettePass.setSize` prend la
   taille en paramètre). Aucune ligne de plus dans `aquarium-view.ts`.
5. **Adaptation** (`AdaptivePixel`, `observeFrame` à chaque image hors capture et hors fond
   d'écran) : sous 24 images/s pendant 3 s, le pixel grossit d'un cran (1 → 2 → 3) ; au pixel
   3, après 6 s sous le seuil, le mode faible capacité est proposé une fois (cartel
   `app-low-capacity-suggestion`, « Passer en faible capacité » ou « Plus tard »). Les
   intervalles de plus de 250 ms (onglet masqué, pause) ne comptent pas. Jamais de retour à un
   pixel plus fin pendant la session : pas d'oscillation.
6. **Mode faible capacité** : case dans Réglages › Affichage (retrouvée par « qualité »,
   « lent », « vieux pc »…). Le choix est mémorisé et la page se recharge pour l'appliquer ;
   la sauvegarde automatique est écrite au départ (`pagehide`), le bac est conservé.

## Conséquences

- Le site affiche le néon, le guppy mâle et la koï en ×3 ; les 26 autres espèces suivront
  (#928 à #933), sans autre changement que leurs formes.
- Pas de raccourci clavier pour ce mode : l'aide-mémoire doit tenir sans défilement à
  1280 × 720 (`e2e/cadrage-panneaux.spec.ts`), une ligne de plus le mettrait en péril.
- En pixel 1, une photo de l'album est à la résolution de l'écran : plus lourde, l'album
  remplit plus vite le stockage du navigateur (refus déjà signalé par l'album).
- Le contour fin du verre et les éléments d'un pixel de scène paraissent plus fins en pixel 1.
- Exception de taille de `render/fish-model.ts` retirée (633 lignes → sous la limite).
- Empreintes de non-régression inchangées : la simulation n'est pas touchée.
