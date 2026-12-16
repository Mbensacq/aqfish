import type { ClassroomScenario } from './classroom-scenario';
import { FOOD_PER_DROP } from './food';
import { MAX_POND_TEMPERATURE, WARMEST_DAY_OF_YEAR } from './pond-season';
import { speciesSheet } from './species-sheet';

/**
 * Scénario « La canicule au bassin » (#1211, ADR 0214, épopée v1.55) : pendant de « L'hiver au
 * bassin » (#1191) pour l'été. Le bassin à koïs suit les saisons (`sim/pond-season.ts`, #858,
 * ADR 0186) ; une canicule qui finit laisse l'eau plus chaude que l'air, puis l'eau rejoint la
 * température de saison. Le jeu ne simule ni l'oxygène dissous, ni l'ombre, ni l'aération :
 * le geste de l'élève est la ration. À part de `sim/classroom-scenarios.ts`, qui approche de la
 * limite de taille des fichiers ; la liste des scénarios l'y reprend.
 */

/** Koïs du bassin de départ : l'effectif du bassin par défaut, sous sa capacité. */
export const HEATWAVE_POPULATION = [{ species: 'koi', count: 3 }] as const;

/**
 * Jour de l'année au départ : le 25 juillet (0 = 1er janvier), le plus chaud de la courbe du
 * bassin (`WARMEST_DAY_OF_YEAR`). L'air du bassin y est à `MAX_POND_TEMPERATURE` (24 °C,
 * approximation de jeu).
 */
export const HEATWAVE_START_DAY = WARMEST_DAY_OF_YEAR;

/** Plage de température préférée des koïs (fiche de l'espèce, approximation de jeu). */
export const KOI_PREFERRED = speciesSheet('koi').temperaturePreferred.value;

/**
 * Température de l'eau au départ, en °C : celle d'une canicule qui vient de finir, au-dessus de
 * la plage préférée des koïs (18 à 25 °C) et de plus de 3 °C au-dessus de l'air de saison
 * (`TEMPERATURE_THRESHOLDS`) : la jauge est « à surveiller » et l'alerte « Eau trop chaude »
 * s'affiche au départ. Approximation de jeu : la courbe du bassin ne monte pas au-delà de
 * `MAX_POND_TEMPERATURE`, la canicule est résumée dans l'eau de départ.
 */
export const HEATWAVE_START_WATER = 28;

/** Température à atteindre, en °C : le haut de la plage préférée des koïs. */
export const HEATWAVE_COOL = KOI_PREFERRED.max;

/**
 * Ration de canicule, en granulés par jour de jeu, en moyenne : un clic sur « Nourrir » par jour
 * au plus. **Approximation de jeu** : trois koïs en mangent l'essentiel, le peu qui reste pourrit
 * sans faire monter l'ammoniaque près du seuil « à surveiller » ; une poignée la fait monter
 * trois fois plus haut (testé à gros pas).
 */
export const HEATWAVE_RATION = FOOD_PER_DROP;

/** Jours de jeu à passer depuis le début : la fin de la canicule, poissons en bonne santé. */
export const HEATWAVE_DAYS = 3;

/**
 * « La canicule au bassin » (`docs/ECOSYSTEME.md`, saisons du bassin ; `sim/pond-season.ts`).
 * Bassin à koïs fin juillet, filtre mûr, l'eau encore chaude d'une canicule. On mesure l'eau,
 * on réduit la ration à un clic par jour au plus, on regarde l'eau redescendre sous 25 °C, puis
 * on passe la fin de la canicule, la ration toujours contrôlée (`ration-kept-days`, #1200). Avec
 * la ration réduite, l'ammoniaque reste basse et les koïs en bonne santé ; avec une poignée par
 * jour, la nourriture non mangée pourrit et l'ammoniaque monte (testé à gros pas).
 */
export const HEATWAVE_SCENARIO: ClassroomScenario = {
  id: 'canicule-bassin',
  title: 'La canicule au bassin',
  level: 'intermediaire',
  durationMinutes: 20,
  goal: 'Comprendre qu’un bassin sans chauffage ni climatisation subit la chaleur de l’été, et qu’on y nourrit les koïs avec mesure.',
  start: {
    environment: 'bassin',
    newFilter: false,
    population: HEATWAVE_POPULATION,
    dayOfYear: HEATWAVE_START_DAY,
    temperature: HEATWAVE_START_WATER,
  },
  steps: [
    {
      id: 'test',
      title: 'Mesurer l’eau',
      action:
        'Notez la saison, la température de l’eau et l’alerte « Eau trop chaude », puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Une canicule vient de finir : l’eau du bassin est à ${HEATWAVE_START_WATER} °C, au-dessus de la plage où les koïs sont le mieux (${KOI_PREFERRED.min} à ${KOI_PREFERRED.max} °C, approximation de jeu). L’air de saison, lui, est vers ${MAX_POND_TEMPERATURE} °C. Un bassin n’a ni chauffage ni climatisation.`,
      hint: 'La saison et la température sont en haut du tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'ration',
      title: 'Réduire la ration',
      action:
        'Bouton « Nourrir » ou touche G, un seul clic par jour de jeu au plus : une petite ration, pas une poignée.',
      why: 'Une eau chaude retient moins d’oxygène, et un poisson qui digère en consomme davantage : pendant les fortes chaleurs, les éleveurs nourrissent les koïs moins et plus souvent (consigne courante, approximation de jeu). Le jeu ne calcule pas l’oxygène ; il montre l’autre risque : ce qui n’est pas mangé pourrit au fond et devient de l’ammoniaque.',
      hint: 'Un seul clic sur « Nourrir », puis attendez le lendemain de jeu avant de recommencer.',
      condition: { kind: 'ration-at-most', pellets: HEATWAVE_RATION },
    },
    {
      id: 'cool',
      title: 'Voir l’eau redescendre',
      action: `Laissez tourner le bac (vitesse ×4) ; suivez la température de l’eau jusqu’à ${HEATWAVE_COOL} °C.`,
      why: `La canicule finie, l’eau rejoint lentement l’air de saison (approximation de jeu). L’alerte « Eau trop chaude » disparaît quand l’eau n’a plus 3 °C d’avance sur l’air ; sous ${HEATWAVE_COOL} °C, l’eau revient dans la plage préférée des koïs.`,
      hint: 'Rien à régler : accélérez le temps et regardez le thermomètre.',
      condition: { kind: 'temperature-at-most', celsius: HEATWAVE_COOL },
    },
    {
      id: 'heatwave',
      title: 'Passer la fin de la canicule',
      action: `Laissez tourner le bac (vitesse ×4), un clic sur « Nourrir » par jour au plus, jusqu’au ${HEATWAVE_DAYS}e jour de jeu ; suivez la courbe NH₃/NH₄⁺. La consigne ne se coche que si la ration reste tenue, en moyenne, depuis le début.`,
      why: 'Avec une petite ration, presque toute mangée, l’eau reste saine et les koïs en bonne santé. Avec une poignée par jour, la nourriture non mangée ferait monter l’ammoniaque (approximation de jeu).',
      hint: 'Accélérez le temps et ne donnez qu’un clic de nourriture par jour ; après un excès, attendez que la moyenne redescende.',
      condition: { kind: 'ration-kept-days', pellets: HEATWAVE_RATION, days: HEATWAVE_DAYS },
    },
  ],
  conclusion:
    'En été, un bassin prend la chaleur de l’air : sans chauffage ni climatisation, on surveille la température et on nourrit avec mesure. Ce jeu ne simule pas l’oxygène dissous : dans un vrai bassin, l’ombre (plantes flottantes, voile) et l’aération (pompe, cascade) aident aussi les koïs à passer une canicule.',
};
