import type { ClassroomScenario } from './classroom-scenario';
import { FOOD_PER_DROP } from './food';
import { COLD_ACTIVE_TEMPERATURE, COLD_DORMANT_TEMPERATURE } from './pond-season';

/**
 * Scénario « L'hiver au bassin » (#1191, ADR 0214, épopée v1.54) : le bassin à koïs suit les
 * saisons (`sim/pond-season.ts`, #858, ADR 0186) ; sous `COLD_ACTIVE_TEMPERATURE`, les koïs
 * ralentissent, se tiennent au fond et mangent moins. À part de `sim/classroom-scenarios.ts`, qui
 * approche de la limite de taille des fichiers ; la liste des scénarios l'y reprend.
 */

/** Koïs du bassin de départ : l'effectif du bassin par défaut, sous sa capacité. */
export const WINTER_POPULATION = [{ species: 'koi', count: 3 }] as const;

/**
 * Jour de l'année au départ : le 27 novembre (0 = 1er janvier), fin de l'automne. L'air du
 * bassin y est vers 8,5 °C et continue de baisser (`pondTemperatureOnDay`, approximation de jeu).
 */
export const WINTER_START_DAY = 330;

/**
 * Température de l'eau au départ, en °C : celle d'un redoux qui vient de finir, au-dessus du
 * seuil d'activité des koïs ; l'eau rejoint ensuite l'air en un jour de jeu environ
 * (approximation de jeu). À moins de 3 °C de l'air (`TEMPERATURE_THRESHOLDS`) : la jauge reste
 * « bonne », sans alerte « Eau trop chaude » au départ.
 */
export const WINTER_START_WATER = 11;

/** Température à atteindre, en °C : le seuil sous lequel les koïs ralentissent. */
export const WINTER_COLD = COLD_ACTIVE_TEMPERATURE;

/**
 * Ration d'hiver, en granulés par jour de jeu, en moyenne : un clic sur « Nourrir » par jour au
 * plus. **Approximation de jeu** : trois koïs transies n'en mangent guère plus ; le reste
 * pourrirait au fond (testé à gros pas).
 */
export const WINTER_RATION = FOOD_PER_DROP;

/** Jours de jeu à passer depuis le début : les premiers froids, poissons en bonne santé. */
export const WINTER_DAYS = 4;

/**
 * « L'hiver au bassin » (`docs/ECOSYSTEME.md`, saisons du bassin ; `sim/pond-season.ts`).
 * Bassin à koïs à la fin de l'automne, filtre mûr, l'eau encore douce d'un redoux. On mesure
 * l'eau, on la regarde se refroidir sous 10 °C, on voit les koïs ralentir près du fond, on réduit
 * la ration à un clic par jour au plus, puis on passe les premiers froids, la ration toujours
 * contrôlée (`ration-kept-days`, #1200 : trop nourrir après la consigne de ration retient la
 * dernière consigne tant que la moyenne dépasse la ration). Avec la ration réduite,
 * l'ammoniaque reste basse et les koïs en bonne santé ; avec la ration d'été, la nourriture non
 * mangée pourrit et l'ammoniaque monte (testé à gros pas).
 */
export const WINTER_SCENARIO: ClassroomScenario = {
  id: 'hiver-bassin',
  title: 'L’hiver au bassin',
  level: 'intermediaire',
  durationMinutes: 25,
  goal: 'Comprendre qu’un poisson d’eau froide vit au rythme de la température : en hiver, la koï ralentit et mange peu, et on la nourrit moins.',
  start: {
    environment: 'bassin',
    newFilter: false,
    population: WINTER_POPULATION,
    dayOfYear: WINTER_START_DAY,
    temperature: WINTER_START_WATER,
  },
  steps: [
    {
      id: 'test',
      title: 'Mesurer l’eau',
      action:
        'Notez la saison et la température de l’eau au tableau de bord, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `C’est la fin de l’automne : l’air du bassin se refroidit de jour en jour. L’eau, à ${WINTER_START_WATER} °C après un redoux, va suivre l’air (approximation de jeu). Un bassin n’a pas de chauffage.`,
      hint: 'La saison et la température sont en haut du tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'cold',
      title: 'Voir l’eau se refroidir',
      action: `Laissez tourner le bac (vitesse ×4) ; suivez la température de l’eau jusqu’à ${WINTER_COLD} °C, et regardez les koïs nager plus lentement, près du fond.`,
      why: `La koï ne règle pas sa température : elle prend celle de l’eau. Sous ${WINTER_COLD} °C, elle ralentit et se tient au fond, où l’eau reste la plus douce ; vers ${COLD_DORMANT_TEMPERATURE} °C, elle se repose presque complètement (consigne courante des éleveurs, approximation de jeu).`,
      hint: 'Rien à régler : accélérez le temps et regardez le thermomètre, puis les koïs.',
      condition: { kind: 'temperature-at-most', celsius: WINTER_COLD },
    },
    {
      id: 'ration',
      title: 'Réduire la ration',
      action:
        'Bouton « Nourrir » ou touche G, un seul clic par jour de jeu au plus : une petite ration, pas la poignée de l’été.',
      why: `Dans l’eau froide, la koï digère lentement et a peu faim : sous ${WINTER_COLD} °C, on la nourrit peu, avec une nourriture facile à digérer, et plus du tout quand l’eau approche de ${COLD_DORMANT_TEMPERATURE} °C (consigne courante des éleveurs, approximation de jeu). Ce qu’elle ne mange pas pourrit au fond et devient de l’ammoniaque.`,
      hint: 'Un seul clic sur « Nourrir », puis attendez le lendemain de jeu avant de recommencer.',
      condition: { kind: 'ration-at-most', pellets: WINTER_RATION },
    },
    {
      id: 'winter',
      title: 'Passer les premiers froids',
      action: `Laissez tourner le bac (vitesse ×4), un clic sur « Nourrir » par jour au plus, jusqu’au ${WINTER_DAYS}e jour de jeu ; suivez la courbe NH₃/NH₄⁺. La consigne ne se coche que si la ration reste tenue, en moyenne, depuis le début.`,
      why: 'Avec une petite ration, mangée en entier, l’eau reste saine et les koïs passent l’hiver au ralenti, en bonne santé. Avec la ration de l’été, la nourriture non mangée ferait monter l’ammoniaque (approximation de jeu).',
      hint: 'Accélérez le temps et ne donnez qu’un clic de nourriture par jour, ou rien du tout ; après un excès, attendez que la moyenne redescende.',
      condition: { kind: 'ration-kept-days', pellets: WINTER_RATION, days: WINTER_DAYS },
    },
  ],
  conclusion:
    'La koï vit au rythme de l’eau : quand elle se refroidit, elle ralentit, se tient au fond et mange peu. En hiver, on la nourrit moins, et plus du tout dans l’eau très froide : la nourriture qu’elle ne mange pas pourrirait et salirait l’eau.',
};
