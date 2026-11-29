# 0195 — Couleurs de la palette toujours, « Pixel art » pour les gros pixels

- Statut : acceptée
- Date : 2026-11-29
- Auteur : Mathis

## Contexte

Depuis l'ADR 0194, en qualité fine, la taille du pixel de scène part de 1. Sur un ordinateur
rapide, le bouton « Pixel art » (filtre `pixel`) ne grossissait donc plus les pixels : il
basculait seulement entre les couleurs de la palette et le rendu direct, plus pâle. Mathis a
vu un défaut (« le mode pixel ne marche plus ») et demande les couleurs de la palette tout le
temps : « ça rend le bac plus vivant ».

## Décision

En qualité fine (`RenderQuality.paletteAlways`) :

1. **Palette toujours** : plus de rendu direct, les deux réglages passent par la palette
   (`usesDirectRender`).
2. **« Pixel art » activé = gros pixels** : taille du pixel de scène 3, le rendu d'avant
   (`displayedPixelSize`). **Désactivé = rendu fin**, à la taille adaptative (1 → 3).
3. **Rendu fin par défaut** ; le choix est rangé sous une clé à part,
   `aqfish.gros-pixels` : l'ancien choix `aqfish.filtre` = `pixel` voulait dire « couleurs de
   la palette » et ne doit pas imposer les gros pixels.
4. Changer de réglage applique tout de suite la nouvelle taille des cibles (rapport d'aspect
   de la caméra à jour), sans attendre l'image suivante.

En rendu simple (mode faible capacité, captures, navigateurs pilotés, fond d'écran), rien ne
change : `pixel` = palette à la taille 3, `aucun` = rendu direct, clé `aqfish.filtre`.

## Conséquences

- Le libellé du bouton et de l'aide-mémoire reste « Pixel art » : il désigne désormais les
  gros pixels en qualité fine.
- Une personne qui avait choisi « Pixel art » avant cette version repart sur le rendu fin.
- Tests : `render-quality.spec.ts`, `render-quality-pref.spec.ts`, `aquarium-view.spec.ts`,
  `e2e/faible-capacite.spec.ts` ; `app.spec.ts` simule un navigateur piloté (rendu simple).
