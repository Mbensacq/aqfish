import { CATAPPA_DECAY_SECONDS, CATAPPA_PH_FLOOR } from './catappa';
import type { ClassroomScenario } from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { frenchNumber } from './species-sheet';
import { SPECIES_PH } from './water-ph';

/**
 * Scénario « La feuille de catappa » (#1246, ADR 0214, épopée v1.57 « Classe : l'eau et les soins,
 * suite ») : les feuilles de catappa (`sim/catappa.ts`, #239, ADR 0071) libèrent des tanins qui
 * baissent doucement le pH, jamais sous un plancher, et s'épuisent en se décomposant. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/** Animaux de départ : un banc de néons, qui préfèrent une eau douce et acide. */
export const CATAPPA_POPULATION = [{ species: 'neon', count: 8 }] as const;

/**
 * pH du bac de départ : une eau calcaire du robinet. **Approximation de jeu** : au-dessus de
 * l'idéal du néon (`SPECIES_PH`, jusqu'à 7,2) et encore dans sa plage tolérée (jusqu'à 7,8), pour
 * que le banc ne souffre pas pendant la séance.
 */
export const CATAPPA_START_PH = 7.6;

/** pH à atteindre : le haut de la plage idéale du néon (7,2). */
export const CATAPPA_TARGET_PH = SPECIES_PH.neon.ideal.max;

/**
 * pH de la dernière consigne : les feuilles continuent d'agir après 7,2. **Approximation de jeu** :
 * la moitié du chemin entre le départ et le plancher (`CATAPPA_PH_FLOOR`), que deux feuilles
 * atteignent en moins de trois jours de jeu (testé à gros pas).
 */
export const CATAPPA_LOW_PH = 6.8;

/** Feuilles à poser : deux, pour un bac de 288 L. */
export const CATAPPA_LEAVES = 2;

/**
 * Réserve de tanins à atteindre (`tannins-at-least`) : plus d'une feuille neuve. Une feuille
 * seule (réserve 1) ne la remplit pas ; deux feuilles neuves la remplissent tant que leur réserve
 * n'a pas baissé d'un quart : 1 800 s de simulation après la pose, soit un jour et demi de jeu
 * (`CATAPPA_DECAY_SECONDS` sur `DEFAULT_DAY_LENGTH_SECONDS`). Les consignes se cochent dans
 * l'ordre : deux feuilles posées avant le test de l'eau peuvent s'épuiser avant d'être comptées,
 * l'indice de la consigne dit alors d'en poser une troisième (#1256, ADR 0214).
 */
export const CATAPPA_TANNINS = 1.5;

/** Jours de jeu de la décomposition d'une feuille (`CATAPPA_DECAY_SECONDS`, affichés). */
export const CATAPPA_DECAY_DAYS = CATAPPA_DECAY_SECONDS / DEFAULT_DAY_LENGTH_SECONDS;

/**
 * « La feuille de catappa » (`docs/SOINS.md`, ligne « Feuilles de catappa » ; ADR 0071). Bac
 * tropical mûr, huit néons, eau du robinet calcaire à pH 7,6. On mesure l'eau, on pose deux
 * feuilles, puis on regarde le pH descendre jusqu'à 7,2, puis continuer, de plus en plus lentement, jusqu'à 6,8. Sans feuille, le pH ne baisse presque pas
 * pendant la séance ; une seule feuille, ou un changement d'eau à la place, ne coche pas la
 * consigne des feuilles : le scénario ne se termine pas (testé).
 */
export const CATAPPA_SCENARIO: ClassroomScenario = {
  id: 'catappa',
  title: 'La feuille de catappa',
  level: 'decouverte',
  durationMinutes: 20,
  goal: 'Voir comment des feuilles de catappa baissent doucement le pH d’une eau trop calcaire pour les néons, et jusqu’où elles agissent.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: CATAPPA_POPULATION,
    ph: CATAPPA_START_PH,
  },
  steps: [
    {
      id: 'test',
      title: 'Mesurer le pH de départ',
      action:
        '« Pharmacie », Tests de l’eau : kit « pH » ; puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `L’eau du robinet de ce bac est calcaire : pH ${frenchNumber(CATAPPA_START_PH)}. Les néons la supportent, mais ils préfèrent une eau plus acide, jusqu’à ${frenchNumber(CATAPPA_TARGET_PH)} (approximation de jeu).`,
      hint: 'La pharmacie s’ouvre par son bouton à l’écran ; une fois le kit lu, cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'leaves',
      title: 'Poser des feuilles de catappa',
      action: `Réglages, Soins et produits : « Ajouter une feuille de catappa », ${CATAPPA_LEAVES} fois.`,
      why: 'La feuille de catappa (amandier tropical) libère des tanins qui teintent l’eau de brun et l’acidifient un peu (Seachem). Une seule feuille agit trop lentement dans ce grand bac de 288 litres.',
      hint: 'Le bouton est dans Réglages, partie Soins et produits ; chaque clic pose une feuille neuve au fond. Deux feuilles posées avant le test de l’eau s’épuisent en un jour et demi de jeu : posez-en alors une troisième.',
      condition: { kind: 'tannins-at-least', strength: CATAPPA_TANNINS },
    },
    {
      id: 'ph',
      title: 'Voir le pH baisser',
      action: `Laissez tourner le bac (vitesse ×4) et suivez la jauge pH jusqu’à ${frenchNumber(CATAPPA_TARGET_PH)}.`,
      why: 'Les tanins acidifient l’eau peu à peu, sans à-coup : le banc s’y habitue (approximation de jeu). L’eau brunit, ce sont les tanins.',
      hint: 'Rien à régler : accélérez le temps et suivez la jauge pH.',
      condition: { kind: 'ph-at-most', ph: CATAPPA_TARGET_PH },
    },
    {
      id: 'low',
      title: 'Voir jusqu’où elles agissent',
      action: `Laissez encore tourner le bac : le pH continue de baisser, de moins en moins vite, jusqu’à ${frenchNumber(CATAPPA_LOW_PH)}.`,
      why: `Les tanins tirent le pH vers ${frenchNumber(CATAPPA_PH_FLOOR)}, jamais plus bas, de moins en moins vite : la feuille s’épuise en se décomposant, en ${CATAPPA_DECAY_DAYS} jours de jeu (approximation de jeu).`,
      hint: 'Rien à régler : accélérez le temps et regardez la jauge pH ralentir.',
      condition: { kind: 'ph-at-most', ph: CATAPPA_LOW_PH },
    },
  ],
  conclusion:
    'Les feuilles de catappa baissent le pH doucement, sans à-coup, mais leur effet s’arrête quand elles sont décomposées : il faut les remplacer. Elles ne remplacent pas un test de l’eau, et un changement d’eau ramène le pH de l’eau du robinet. Dans un vrai bac très calcaire, les carbonates (KH) amortissent leur effet (Seachem ; approximation de jeu : ici, la dureté ne change pas).',
};
