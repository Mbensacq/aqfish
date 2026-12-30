import type { ClassroomScenario } from './classroom-scenario';
import { NIGHT_SLOWDOWN } from './day-rhythm';
import { FOOD_PER_DROP } from './food';
import { SICK_HEALTH } from './health-summary';

/**
 * Scénario « La nuit, le bac dort » (#1276, ADR 0214, épopée v1.59 « Classe : observer avant
 * d'agir ») : la nuit, les poissons diurnes ralentissent et se tiennent bas (`sim/day-rhythm.ts`,
 * ADR 0055) ; les corydoras, actifs la nuit, nagent comme le jour. Un débutant prend ce repos pour
 * une maladie : le scénario fait attendre la nuit de jeu, observer le repos, puis constater sur la
 * fiche d'un néon que sa santé n'a pas baissé. À part de `sim/classroom-scenarios.ts`, qui approche
 * de la limite de taille des fichiers ; la liste des scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1276) : un traitement donné à un bac sans malade est refusé par la
 * simulation (« aucun malade », `sim/treatment.ts`) ; le mauvais geste « traiter » ne change donc
 * rien et ne termine pas le scénario. L'ouverture de la fiche n'est pas un fait de la simulation :
 * la consigne la demande, et la condition lit la santé que la fiche affiche.
 */

/** Animaux de départ : un banc de néons (diurnes) et des corydoras (actifs la nuit). */
export const NIGHT_REST_POPULATION = [
  { species: 'neon', count: 8 },
  { species: 'corydora', count: 3 },
] as const;

/**
 * Heure de départ : fin d'après-midi. Le soir tombe une heure de jeu plus tard (50 s simulées), la
 * pleine nuit vers 20 h (`sim/daylight.ts`).
 */
export const NIGHT_REST_START_HOUR = 17;

/** Ration du repas du soir, en granulés : un seul clic sur « Nourrir », avant la nuit. */
export const NIGHT_REST_RATION = FOOD_PER_DROP;

/** Repos du soir : les néons ont déjà ralenti de moitié de `NIGHT_SLOWDOWN`. */
export const NIGHT_REST_DUSK = 0.5;

/** Repos de pleine nuit. */
export const NIGHT_REST_FULL = 1;

/** Santé à garder : sous ce seuil, le tableau de bord compte l'animal « malade ». */
export const NIGHT_REST_HEALTH = SICK_HEALTH;

/** Santé à garder, en pour cent (affichée). */
export const NIGHT_REST_HEALTH_PERCENT = Math.round(SICK_HEALTH * 100);

/** Vitesse des néons en pleine nuit, en pour cent de celle du jour (affichée). */
export const NIGHT_PACE_PERCENT = Math.round((1 - NIGHT_SLOWDOWN) * 100);

/**
 * « La nuit, le bac dort » (ADR 0055 : rythme du jour). Bac tropical mûr, huit néons et trois
 * corydoras, à 17 h. On mesure l'eau, on nourrit d'un seul clic avant la nuit, on attend le soir (les néons ralentissent), puis la pleine
 * nuit, où l'on ouvre la fiche d'un néon : sa santé n'a pas baissé, on ne traite pas. Rallumer en
 * plein jour laisse les consignes du soir fausses ; un traitement est refusé (aucun malade) : le
 * scénario ne se termine pas (testé).
 */
export const NIGHT_REST_SCENARIO: ClassroomScenario = {
  id: 'nuit-repos',
  title: 'La nuit, le bac dort',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Apprendre à reconnaître le repos nocturne des poissons (nage lente, près du fond) avant de croire à une maladie.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: NIGHT_REST_POPULATION,
    startHour: NIGHT_REST_START_HOUR,
  },
  steps: [
    {
      id: 'test',
      title: 'Constater que tout va bien',
      action:
        'Regardez nager les néons et la jauge de santé du tableau de bord, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'Avant la nuit, on note comment le bac va de jour : une eau dans la plage et des poissons en bonne santé. C’est le point de comparaison pour la suite.',
      hint: 'La jauge de santé est dans le tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'feed',
      title: 'Nourrir avant la nuit',
      action: 'Bouton « Nourrir » ou touche G, un seul clic, tant qu’il fait jour.',
      why: 'Les néons mangent de jour, quand ils voient leur nourriture. Ce qui tombe la nuit reste au fond et pourrit : on nourrit avant le soir, en petite quantité (approximation de jeu).',
      hint: 'Un seul clic sur « Nourrir » ; après une poignée, attendez le lendemain de jeu.',
      condition: { kind: 'ration-at-most', pellets: NIGHT_REST_RATION },
    },
    {
      id: 'dusk',
      title: 'Regarder le soir tomber',
      action:
        'Laissez la journée avancer jusqu’au soir et regardez les néons : ils nagent plus lentement et descendent.',
      why: `Les néons sont des poissons de jour : quand la lumière baisse, ils ralentissent et se rapprochent du fond. Les corydoras, eux, sont actifs au crépuscule et la nuit. En pleine nuit, un néon ne nage plus qu’à ${NIGHT_PACE_PERCENT} % de sa vitesse de jour (approximation de jeu).`,
      hint: 'Regardez l’indicateur du moment de la journée ; la simulation doit tourner, sans figer l’heure en plein jour.',
      condition: {
        kind: 'night-rest-observed',
        rest: NIGHT_REST_DUSK,
        health: NIGHT_REST_HEALTH,
      },
    },
    {
      id: 'night',
      title: 'Ouvrir la fiche d’un néon endormi',
      action:
        'En pleine nuit, survolez un néon posé près du fond (ou touchez-le) : son cartel ouvre sa fiche, qui montre sa santé. Ne traitez pas le bac.',
      why: `Un poisson qui dort n’est pas malade : sa santé reste au-dessus de ${NIGHT_REST_HEALTH_PERCENT} %, sans point blanc ni nageoire abîmée. Un traitement sans malade est inutile ; dans ce jeu, il est d’ailleurs refusé (approximation de jeu).`,
      hint: 'Attendez que la lune remplace le soleil dans l’indicateur, puis survolez un néon. Les corydoras qui nagent encore sont normaux.',
      condition: {
        kind: 'night-rest-observed',
        rest: NIGHT_REST_FULL,
        health: NIGHT_REST_HEALTH,
      },
    },
  ],
  conclusion:
    'La nuit, les poissons de jour se reposent : ils nagent lentement, près du fond, et repartent au matin. Avant de soigner, on compare avec le jour et on regarde la fiche : une santé stable et aucun signe de maladie, c’est du sommeil, pas une maladie.',
};
