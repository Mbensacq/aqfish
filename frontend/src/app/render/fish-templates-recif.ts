import type { FishTemplate } from './fish-model';

/**
 * Gabarits voxel des petits animaux du récif (format de `render/fish-model.ts`) : gobie et gramma
 * (#403), crevette nettoyeuse et blennie (#422), redessinés pour se lire sans zoom (#424).
 * `SILHOUETTES` les référence.
 *
 * En vue de face, un voxel de ces animaux couvre à peu près un pixel de scène : un motif d'une
 * seule colonne ou d'une seule rangée peut disparaître. Bandes et taches en font donc deux, et
 * chaque espèce a sa silhouette : gobie bas à voile dorsale, gramma ovale, blennie basse à grosse
 * tête, crevette arquée.
 */

/**
 * Gobie à crevette jaune : corps long et bas, cylindrique, jaune (`s`), première dorsale en voile
 * derrière la tête, deux larges bandes noires (`f`) du flanc à la base des dorsales
 * (« cinctus » : ceinturé), points bleus (`a`), ventre clair (`b`), caudale jaune arrondie. Haut
 * de la voile jaune : toute noire, elle faisait une pierre sur le sable au guet (#1380).
 */
export const GOBIE_FISH: FishTemplate = {
  body: [
    // queue → tête
    '.......sss...',
    '..ff...ffs...',
    '.sffsssffsss.',
    'ssffsssffsses',
    'ssffsasffsass',
    '.bbbbbbbbbbb.',
  ],
  tail: ['ss', 'ss', 'ss', 's.'],
  bodyDepth: 3,
  tailDepth: 1,
};

/**
 * Gramma royal : ovale haut, avant violet (`s`, bordé de `k`), arrière jaune d'or (`a`, `f`) avec
 * un passage en biais, tache noire (`e`) à l'avant de la dorsale, pédoncule fin et caudale
 * fourchue.
 */
export const GRAMMA_FISH: FishTemplate = {
  body: [
    // queue → tête
    '...aakke..',
    '..aaassss.',
    '.aaaasssss',
    'aaaassssse',
    '.aaasssss.',
    '..aakkkk..',
    '..aaa.....',
  ],
  tail: ['ff.', 'fff', '.ff', 'fff', 'ff.'],
  bodyDepth: 2,
  tailDepth: 1,
};

/**
 * Crevette nettoyeuse : corps arqué, bosse au milieu du dos, abdomen qui redescend jusqu'à
 * l'éventail de queue posé au sol, pattes et base des antennes rouges (`f`, `s`) pour trancher
 * sur le sable blanc, bout des antennes blanc (`a`). Le dos porte la bande blanche (`k`) entre
 * deux bandes rouges : le corps est blanc au sommet, les flancs (`paired`) rouges, avec un filet
 * blanc lisible de profil et le bas jaune (`b`).
 *
 * Les quatre rangées vides du bas relèvent le modèle : la marche pose son **centre** à
 * `walker.clearance` du sol (docs/PIEGES.md), trop bas pour un corps aussi haut.
 */
export const CREVETTE_FISH: FishTemplate = {
  body: [
    // queue → tête (antennes comprises)
    '....kkkk...a',
    '..kksssskks.',
    '.kssssssssk.',
    '.ssssssssesa',
    '.sss.bbbbssa',
    'sss..bbbbb..',
    'ss..f.f.f.f.',
    'ss..f.f.f.f.',
    '............',
    '............',
    '............',
    '............',
  ],
  paired: [
    [
      '....ssss....',
      '..sssssss...',
      '.sskkkkkks..',
      '.sssssssse..',
      '..ss.bbbb...',
      '.....bbbb...',
      '............',
      '............',
      '............',
      '............',
      '............',
      '............',
    ],
  ],
  tail: ['..', '..', '..', '..', '..', 'ff', 'ff', 'f.', '..', '..', '..', '..'],
  bodyDepth: 2,
  tailDepth: 1,
};

/**
 * Blennie bicolore : corps long et bas sans creux entre la dorsale et le dos, grosse tête au
 * front vertical, avant brun-noir (`k`) où l'œil clair (`e`) ressort, arrière orange (`a`, `f`),
 * gorge grise (`b`), caudale arrondie.
 */
export const BLENNIE_FISH: FishTemplate = {
  body: [
    // queue → tête
    '..aaakkkkk.',
    'aaaakkkkkkk',
    'aaaakkkkkek',
    '.aaakkkkkkk',
    '......bbbb.',
  ],
  tail: ['ff', 'ff', 'ff', 'ff'],
  bodyDepth: 2,
  tailDepth: 1,
};
