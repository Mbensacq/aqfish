import type { ClassroomScenario } from './classroom-scenario';
import { CLUTCH_PERIOD_SECONDS, MAX_CLUTCH, MIN_CLUTCH } from './shrimp-colony';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';

/**
 * Scénario « La colonie de crevettes cerises » (#1262, ADR 0214, épopée v1.58 « Classe : produits
 * et gestes ») : les crevettes cerises se reproduisent dans le bac par couvées
 * (`sim/shrimp-colony.ts`, #836, ADR 0180). À la fin de chaque couvée de `CLUTCH_PERIOD_SECONDS`,
 * chaque femelle adulte, en pleine santé, **nourrie** et dans une eau bonne fait éclore de
 * `MIN_CLUTCH` à `MAX_CLUTCH` jeunes. Le scénario apprend ce qu'il faut pour que la colonie
 * s'installe : des plantes, de la nourriture, et de la patience. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/**
 * Animaux de départ : six crevettes cerises adultes. Les femelles ont un identifiant impair
 * (`isShrimpFemale`) : la graine des scénarios en donne trois (testé).
 */
export const SHRIMP_COLONY_POPULATION = [{ species: 'cerise', count: 6 }] as const;

/** Crevettes au départ. */
export const SHRIMP_COLONY_START = SHRIMP_COLONY_POPULATION[0].count;

/** Femelles au départ (identifiants impairs, testé). */
export const SHRIMP_COLONY_FEMALES = 3;

/** Plantes à poser : des cachettes pour les jeunes, du feuillage où brouter. */
export const SHRIMP_COLONY_PLANTS = 3;

/** Jeunes nés d'une couvée au moins : chaque femelle en fait éclore `MIN_CLUTCH` au moins. */
export const SHRIMP_COLONY_MIN_BROOD = SHRIMP_COLONY_FEMALES * MIN_CLUTCH;

/**
 * Effectif à atteindre : le départ et deux couvées au moins des femelles du départ. Atteint au bout
 * de deux jours de jeu si l'on nourrit chaque jour (testé) ; une seule couvée n'y suffit pas.
 */
export const SHRIMP_COLONY_TARGET = SHRIMP_COLONY_START + 2 * SHRIMP_COLONY_MIN_BROOD;

/** Durée d'une couvée, en jours de jeu (affichée). */
export const SHRIMP_CLUTCH_DAYS = CLUTCH_PERIOD_SECONDS / DEFAULT_DAY_LENGTH_SECONDS;

/**
 * « La colonie de crevettes cerises » (`docs/ECOSYSTEME.md` § 3.3, crevettes naines ; ADR 0180).
 * Bac tropical mûr à l'eau bonne, sans plantes, six crevettes cerises adultes. On pose des plantes,
 * on nourrit, on attend la première couvée, puis on nourrit chaque jour jusqu'à voir l'effectif
 * atteindre `SHRIMP_COLONY_TARGET`. Laisser les crevettes sans nourriture (le mauvais geste) : aucune
 * femelle ne pond, l'effectif reste celui du départ et le scénario ne se termine pas (testé).
 */
export const SHRIMP_COLONY_SCENARIO: ClassroomScenario = {
  id: 'colonie-crevettes',
  title: 'La colonie de crevettes cerises',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Comprendre ce qu’il faut à une colonie de crevettes cerises pour s’installer : des plantes, de la nourriture, et de la patience.',
  start: {
    environment: 'tropical',
    newFilter: false,
    withoutPlants: true,
    population: SHRIMP_COLONY_POPULATION,
  },
  steps: [
    {
      id: 'shelter',
      title: 'Planter des abris',
      action: `Réglages, Décor : « Éditer le décor », puis posez au moins ${SHRIMP_COLONY_PLANTS} plantes.`,
      why: 'Les crevettes broutent le fin dépôt qui couvre les feuilles, et les jeunes, minuscules, se cachent dans le feuillage : dans un bac avec des poissons, c’est ce qui les sauve (refuge des jeunes, approximation de jeu).',
      hint: 'Dans l’éditeur de décor, choisissez une plante, puis cliquez dans le bac pour la poser ; recommencez jusqu’au compte demandé.',
      condition: { kind: 'plants-at-least', count: SHRIMP_COLONY_PLANTS },
    },
    {
      id: 'feed',
      title: 'Nourrir les crevettes',
      action:
        'Bouton « Nourrir » ou touche G : les crevettes viennent picorer les granulés au fond.',
      why: 'Une femelle affamée ne pond pas : il lui faut avoir mangé peu avant la fin de la couvée (approximation de jeu).',
      hint: 'Un clic sur « Nourrir », comme d’habitude.',
      condition: { kind: 'fed' },
    },
    {
      id: 'hatch',
      title: 'Attendre la première couvée',
      action: `Laissez tourner le bac (vitesse ×4) : à la fin du jour de jeu, comptez les crevettes, il y en a plus de ${SHRIMP_COLONY_START}.`,
      why: `Toutes les couvées, soit ${SHRIMP_CLUTCH_DAYS} jour de jeu, chaque femelle adulte, nourrie, en bonne santé et dans une eau bonne fait éclore de ${MIN_CLUTCH} à ${MAX_CLUTCH} jeunes, de petites crevettes pâles posées au fond. En vrai, une femelle porte ses œufs environ un mois, et une couvée compte 20 à 30 jeunes (approximation de jeu).`,
      hint: 'Accélérez le temps et regardez le fond, près des femelles : les jeunes sont minuscules et pâles.',
      condition: { kind: 'shrimp-count-at-least', count: SHRIMP_COLONY_START + 1 },
    },
    {
      id: 'count',
      title: `Voir la colonie atteindre ${SHRIMP_COLONY_TARGET} crevettes`,
      action: `Nourrissez une fois par jour de jeu et laissez tourner : la colonie grandit couvée après couvée, jusqu’à ${SHRIMP_COLONY_TARGET} crevettes au moins.`,
      why: 'Sans nourriture, aucune femelle ne pond et la colonie stagne ; nourries chaque jour, elles pondent à chaque couvée. La place du bac finit par limiter la colonie : elle se règle d’elle-même (approximation de jeu).',
      hint: 'Un repas par jour de jeu suffit : nourrir plus ne fait pas pondre plus. N’ajoutez pas de crevettes : ce sont les naissances qu’on veut voir.',
      condition: { kind: 'shrimp-count-at-least', count: SHRIMP_COLONY_TARGET },
    },
  ],
  conclusion:
    'Une colonie de crevettes cerises s’installe seule si on lui donne des plantes, un repas par jour et une eau bonne : les femelles pondent couvée après couvée, et la place du bac fixe la limite.',
};
