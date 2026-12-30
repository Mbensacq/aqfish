import type { ClassroomScenario } from './classroom-scenario';
import { PH_REGULATOR_STEP } from './ph-regulator';
import { frenchNumber } from './species-sheet';
import { WATER_TEMPERATURES } from './water';
import { FRESH_PH } from './water-ph';

/**
 * Scénario « Un bac de transfert pour l'achat » (#1277, ADR 0214, épopée v1.59 « Classe : observer
 * avant d'agir ») : un platy acheté quitte le bac du magasin pour un bac de transfert dont l'eau
 * diffère (température et pH). On compare les deux eaux, on rapproche celle du départ de celle
 * d'arrivée, puis seulement on transfère, et on surveille le platy dans son nouveau bac. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1277) : le choc d'un transfert n'est pas modélisé (`transferFish`
 * ne refuse qu'une eau hors de la plage tolérée de l'espèce), et les bacs posés de la pièce sont
 * figés (ADR 0061) : l'eau du bac de transfert ne bouge pas. Le bac affiché joue donc le bac du
 * magasin, dont on règle l'eau (chauffage, « pH − ») vers celle du bac de transfert, comme on mêle
 * peu à peu l'eau d'arrivée à celle du sachet. Le mauvais geste, transférer tout de suite, sort le
 * platy du bac de départ : la consigne d'acclimatation (`transfer-acclimated`) reste fausse tant
 * qu'il n'y est pas ramené, et le scénario ne se termine pas (testé).
 */

/** Espèce achetée, seule de son espèce dans le bac : l'épuisette la trouve sans erreur. */
export const TRANSFER_SPECIES = 'platy';

/** Animaux de départ : le platy acheté d'abord, puis le banc de néons du bac du magasin. */
export const TRANSFER_POPULATION = [
  { species: TRANSFER_SPECIES, count: 1 },
  { species: 'neon', count: 8 },
] as const;

/**
 * Eau du bac de transfert : l'eau neuve d'un bac tropical posé (`addTank` : 24 °C, pH 7), qui ne
 * bouge plus, le bac posé étant figé.
 */
export const TRANSFER_ARRIVAL_TEMPERATURE = WATER_TEMPERATURES.tropical;
export const TRANSFER_ARRIVAL_PH = FRESH_PH.tropical;

/**
 * Température du bac du magasin au départ, chauffage réglé dessus, en °C. **Approximation de
 * jeu** : 2,5 °C sous l'eau d'arrivée, dans la plage tolérée du platy et du néon (20 à 26 °C) et à
 * moins de 3 °C de la référence du bac (`TEMPERATURE_THRESHOLDS`) : aucune alerte au départ.
 */
export const TRANSFER_START_TEMPERATURE = 21.5;

/**
 * pH du bac du magasin au départ : 0,4 au-dessus de l'eau d'arrivée, dans la plage tolérée du
 * néon (jusqu'à 7,8) et idéale du platy (7 à 8).
 */
export const TRANSFER_START_PH = 7.4;

/**
 * Écart de température accepté avant le transfert, en °C. **Approximation de jeu** : la consigne
 * courante est d'amener les deux eaux à la même température, à un degré près.
 */
export const TRANSFER_TEMPERATURE_GAP = 1;

/** Écart de pH accepté avant le transfert (approximation de jeu). */
export const TRANSFER_PH_GAP = 0.2;

/** Doses de « pH − » pour ramener l'écart de pH dans `TRANSFER_PH_GAP` (affichées). */
export const TRANSFER_PH_DOSES = Math.round(
  (TRANSFER_START_PH - TRANSFER_ARRIVAL_PH - TRANSFER_PH_GAP) / PH_REGULATOR_STEP,
);

/** Jours de jeu de surveillance du platy dans son nouveau bac. */
export const TRANSFER_WATCH_DAYS = 1;

/** Eau du bac de transfert, en français (consignes et catalogue). */
export const TRANSFER_ARRIVAL_TEXT = `${frenchNumber(TRANSFER_ARRIVAL_TEMPERATURE)} °C et pH ${frenchNumber(TRANSFER_ARRIVAL_PH)}`;

/** Eau du bac du magasin au départ, en français (consignes et catalogue). */
export const TRANSFER_START_TEXT = `${frenchNumber(TRANSFER_START_TEMPERATURE)} °C et pH ${frenchNumber(TRANSFER_START_PH)}`;

/**
 * « Un bac de transfert pour l'achat » (page « L'acclimatation » de l'aide, `sim/beginner-help.ts`).
 * Bac tropical mûr à 21,5 °C et pH 7,4, huit néons et le platy acheté. On installe le bac de
 * transfert et on teste l'eau du magasin, on règle le chauffage à 24 °C et on verse deux doses de
 * « pH − », le platy encore au départ, on le transfère, puis on le surveille un jour de jeu.
 */
export const TRANSFER_SCENARIO: ClassroomScenario = {
  id: 'bac-transfert',
  title: 'Un bac de transfert pour l’achat',
  level: 'intermediaire',
  durationMinutes: 20,
  goal: 'Apprendre à déplacer un animal d’une eau à une autre sans choc : comparer les deux eaux et les rapprocher avant le transfert, pas après.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: TRANSFER_POPULATION,
    temperature: TRANSFER_START_TEMPERATURE,
    heater: TRANSFER_START_TEMPERATURE,
    ph: TRANSFER_START_PH,
  },
  steps: [
    {
      id: 'compare',
      title: 'Comparer les deux eaux',
      action:
        'Réglages, Bac et milieu : « Isoler en quarantaine » pour installer le bac de transfert. Puis « Entretien » en bas : « Fait » sur « Test de l’eau » du bac du magasin.',
      why: `Le bac du magasin est à ${TRANSFER_START_TEXT} ; le bac de transfert, rempli d’eau neuve, est à ${TRANSFER_ARRIVAL_TEXT}. Un poisson versé d’un coup d’une eau à l’autre subit un choc : il faut d’abord connaître l’écart.`,
      hint: 'Le bouton « Isoler en quarantaine » est dans Réglages, partie Bac et milieu ; la température et le pH du bac affiché sont dans le tableau de bord.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'match',
      title: 'Rapprocher l’eau du départ',
      action: `Le platy encore dans le bac du magasin : réglez le chauffage à ${frenchNumber(TRANSFER_ARRIVAL_TEMPERATURE)} °C (Réglages, Eau et matériel), puis versez ${TRANSFER_PH_DOSES} doses de « pH − » espacées (Réglages, Soins et produits). La consigne se coche à moins de ${frenchNumber(TRANSFER_TEMPERATURE_GAP)} °C et ${frenchNumber(TRANSFER_PH_GAP)} de pH d’écart.`,
      why: 'Dans la réalité, on mêle peu à peu l’eau d’arrivée à celle du sachet pour que le poisson s’habitue. Ici, le bac de transfert ne bouge pas : on amène doucement l’eau du départ vers la sienne (approximation de jeu).',
      hint: 'Ne transférez pas encore : si le platy est déjà parti, ramenez-le au bac du magasin. Accélérez le temps, l’eau se réchauffe peu à peu ; la seconde dose de « pH − » n’est acceptée qu’après une attente.',
      condition: {
        kind: 'transfer-acclimated',
        species: TRANSFER_SPECIES,
        temperature: TRANSFER_TEMPERATURE_GAP,
        ph: TRANSFER_PH_GAP,
      },
    },
    {
      id: 'transfer',
      title: 'Transférer le platy',
      action:
        'Réglages, Bac et milieu : « Transférer à l’épuisette » le platy vers « Quarantaine », le bac de transfert.',
      why: 'Les deux eaux sont maintenant proches : le platy change de bac sans choc de température ni de pH.',
      hint: 'Choisissez le platy, puis le bac « Quarantaine » comme destination.',
      condition: { kind: 'animal-in-quarantine', species: TRANSFER_SPECIES },
    },
    {
      id: 'watch',
      title: 'Surveiller le platy',
      action: `Laissez tourner (vitesse ×4) et regardez le platy dans son nouveau bac : nage, appétit, nageoires. Nourrissez d’un clic les néons restés au magasin. La consigne se coche après ${TRANSFER_WATCH_DAYS} jour de jeu dans le bac de transfert.`,
      why: 'Un poisson stressé par un transfert se cache, respire vite, serre ses nageoires ou refuse de manger. Rien de tout cela ici : l’acclimatation a été faite avant le transfert.',
      hint: 'Cochez « Afficher la pièce » puis reculez la caméra pour voir le bac de transfert à côté du bac du magasin.',
      condition: {
        kind: 'quarantine-days-at-least',
        species: TRANSFER_SPECIES,
        days: TRANSFER_WATCH_DAYS,
      },
    },
  ],
  conclusion:
    'Le platy a changé d’eau sans choc : on a comparé les deux eaux, rapproché celle du départ de celle d’arrivée, puis seulement transféré. Un animal versé d’un coup dans une eau différente est stressé, et un poisson stressé tombe plus facilement malade.',
};
