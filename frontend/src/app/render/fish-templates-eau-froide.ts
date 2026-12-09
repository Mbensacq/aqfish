import type { FishTemplate } from './fish-model';

/**
 * Gabarits voxel des poissons d'eau froide (format de `render/fish-model.ts`) : poisson rouge
 * (#654) et white cloud (#1084). Séparés de `render/fish-model.ts` pour tenir sa limite de
 * taille (`docs/CONVENTIONS.md`) ; `SILHOUETTES` les référence.
 */

/**
 * Poisson rouge (#654) : corps plus court et plus haut que la koï (4 voxels d'épaisseur, effilé
 * au pédoncule et au museau vu de dessus), haute dorsale (`f`), flanc (`s`) entre le dos (`k`)
 * et le ventre (`b`), caudale fourchue en deux lobes. Les couleurs des rôles dépendent de la
 * robe (`sim/species.ts`, `ROUGE`).
 */
export const ROUGE_FISH: FishTemplate = {
  body: [
    // queue → tête
    '....fff....',
    '..kkkkkkk..',
    '.kkkkkkkkkk',
    'sssssssssse',
    '.bbbbbbbbbb',
    '...bbbbbb..',
  ],
  tail: ['ff.', '.ff', '..f', '..f', '.ff', 'ff.'],
  bodyDepth: 4,
  tailDepth: 1,
  bodyColumnDepths: [2, 2, 4, 4, 4, 4, 4, 4, 4, 2, 2],
};

/**
 * White cloud (#1084) : corps fin, dos brun olive (`k`), ligne dorée (`s`) du museau au
 * pédoncule soulignée d'une bande sombre (`a`) vers l'arrière, ventre clair ; dorsale, anale et
 * caudale rouges (`f`), cœur sombre de la caudale (`a`).
 */
export const NUAGE_FISH: FishTemplate = {
  body: [
    // queue → tête
    '....ff.....',
    '..kkkkkkk..',
    'sssssssssse',
    'aaaaaabbbb.',
    '..bbbbbb...',
    '...ff......',
  ],
  tail: ['f.', 'ff', 'af', 'ff', 'f.'],
  bodyDepth: 2,
  tailDepth: 1,
};
