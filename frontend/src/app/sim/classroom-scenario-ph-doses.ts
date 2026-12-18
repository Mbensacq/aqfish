import type { ClassroomScenario } from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import {
  PH_REGULATOR_DOSES_PER_DAY,
  PH_REGULATOR_MAX_PER_DAY,
  PH_REGULATOR_STEP,
  PH_REGULATOR_WAIT_SECONDS,
} from './ph-regulator';
import { frenchNumber } from './species-sheet';
import { SPECIES_PH } from './water-ph';

/**
 * Scénario « Le pH, une dose à la fois » (#1260, ADR 0214, épopée v1.58 « Classe : produits et
 * gestes ») : le régulateur de pH (`sim/ph-regulator.ts`, #531, ADR 0122) ne déplace le pH que de
 * `PH_REGULATOR_STEP` par dose, puis refuse toute dose pendant `PH_REGULATOR_WAIT_SECONDS`. À part
 * de `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/** Animaux de départ : un banc de néons, qui préfèrent une eau douce et acide. */
export const PH_DOSES_POPULATION = [{ species: 'neon', count: 8 }] as const;

/** pH à atteindre : le haut de la plage idéale du néon (7,2, `SPECIES_PH`). */
export const PH_DOSES_TARGET = SPECIES_PH.neon.ideal.max;

/** Doses de « pH − » pour passer du départ à la cible. */
export const PH_DOSES_NEEDED = 2;

/**
 * pH du bac de départ : deux doses au-dessus de la cible. **Approximation de jeu** : hors de
 * l'idéal du néon et encore dans sa plage tolérée (jusqu'à 7,8), pour que le banc ne souffre pas.
 * L'eau d'un bac peuplé s'acidifie doucement (`sim/water-ph.ts`) : la cible est atteinte un peu
 * avant la seconde dose pleine, jamais sans elle pendant la séance (testé à gros pas).
 */
export const PH_DOSES_START =
  Math.round((PH_DOSES_TARGET + PH_DOSES_NEEDED * PH_REGULATOR_STEP) * 10) / 10;

/**
 * Variation maximale du pH par jour de jeu (`PH_REGULATOR_MAX_PER_DAY`), arrondie au dixième pour
 * l'affichage (3 × 0,1 donne 0,30000000000000004 en virgule flottante).
 */
export const PH_DOSES_MAX_PER_DAY = Math.round(PH_REGULATOR_MAX_PER_DAY * 10) / 10;

/** Heures de jeu par jour de jeu (horloge du bac). */
const HOURS_PER_DAY = 24;

/** Attente entre deux doses, en heures de jeu (8 h, affichée dans les consignes). */
export const PH_DOSES_WAIT_HOURS =
  (PH_REGULATOR_WAIT_SECONDS * HOURS_PER_DAY) / DEFAULT_DAY_LENGTH_SECONDS;

/**
 * « Le pH, une dose à la fois » (`docs/SOINS.md` §§ 1.2 et 3 : un pH se corrige lentement, les
 * changements brusques font du tort aux poissons). Bac tropical mûr, huit néons, eau à pH 7,4.
 * On mesure, on verse une seule dose de « pH − » (7,3), on attend que le régulateur l'accepte de
 * nouveau, on verse la seconde (7,2), puis on vérifie que deux doses ont suffi. Une dose trop tôt
 * est refusée : le pH ne bouge pas, le scénario reste sur la seconde dose ; une dose dans le
 * mauvais sens (« pH + ») oblige à en verser d'autres, et la vérification ne se coche plus
 * (testé).
 */
export const PH_DOSES_SCENARIO: ClassroomScenario = {
  id: 'ph-une-dose',
  title: 'Le pH, une dose à la fois',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Corriger un pH trop haut sans brusquer les poissons : une dose de régulateur, puis attendre avant la suivante.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: PH_DOSES_POPULATION,
    ph: PH_DOSES_START,
  },
  steps: [
    {
      id: 'test',
      title: 'Mesurer le pH',
      action: 'Notez le pH (jauge pH), puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Le pH est à ${frenchNumber(PH_DOSES_START)}, au-dessus de l’idéal des néons (${frenchNumber(SPECIES_PH.neon.ideal.min)} à ${frenchNumber(PH_DOSES_TARGET)}, approximation de jeu) : on mesure toujours avant de corriger.`,
      hint: 'Lisez la jauge pH, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'first',
      title: 'Verser une seule dose',
      action: 'Réglages, Soins et produits : « pH − », une seule fois.',
      why: `Une dose baisse le pH de ${frenchNumber(PH_REGULATOR_STEP)}, pas plus : un pH qui change brusquement fait du tort aux poissons (approximation de jeu).`,
      hint: 'Le bouton « pH − » est dans Réglages, partie Soins et produits : un seul clic.',
      condition: { kind: 'ph-regulator-doses-at-most', doses: 1 },
    },
    {
      id: 'second',
      title: 'Attendre, puis la seconde dose',
      action: `Laissez tourner le bac (vitesse ×4) ${frenchNumber(PH_DOSES_WAIT_HOURS)} heures de jeu, puis « pH − » de nouveau, jusqu’à ${frenchNumber(PH_DOSES_TARGET)}.`,
      why: `Le régulateur refuse une nouvelle dose avant ${frenchNumber(PH_DOSES_WAIT_HOURS)} heures de jeu : au plus ${PH_REGULATOR_DOSES_PER_DAY} doses par jour, soit ${frenchNumber(PH_DOSES_MAX_PER_DAY)} de pH (approximation de jeu).`,
      hint: 'Si la dose est refusée (« attendre avant de corriger encore le pH »), le pH ne bouge pas : accélérez le temps et réessayez plus tard.',
      condition: { kind: 'ph-at-most', ph: PH_DOSES_TARGET },
    },
    {
      id: 'check',
      title: 'Vérifier : deux doses ont suffi',
      action: `Lisez la jauge pH : à ${frenchNumber(PH_DOSES_TARGET)}, elle est au vert, sans dose de plus.`,
      why: 'Deux petites doses, espacées, ont corrigé le pH sans à-coup. Une dose dans le mauvais sens (« pH + ») en aurait demandé d’autres.',
      hint: 'La consigne se coche si deux doses au plus ont été versées depuis le début ; sinon, recommencez le scénario.',
      condition: { kind: 'ph-regulator-doses-at-most', doses: PH_DOSES_NEEDED },
    },
  ],
  conclusion:
    'Un pH se corrige pas à pas : une dose, une attente, une mesure, puis la dose suivante. Le régulateur ne remplace pas les changements d’eau réguliers, qui gardent le pH stable.',
};
