import type { ClassroomScenario } from './classroom-scenario';
import { EGG_HATCH_TIME, NEWT_SPAWN_TEMPERATURE } from './eggs';

/**
 * Scénario « Les œufs du triton » (#1210, ADR 0214, épopée v1.55) : la ponte du triton au
 * paludarium (`sim/eggs.ts`, `sim/eggs-leaf.ts`, #676, ADR 0182) demande une eau de
 * `NEWT_SPAWN_TEMPERATURE`, un couple en forme et nourri, et des plantes enracinées où la femelle
 * replie une feuille sur chaque œuf. Le décor du paludarium n'est pas éditable : ses plantes sont
 * là au départ, le geste de l'élève est de nourrir le couple. À part de `sim/classroom-scenarios.ts`,
 * qui approche de la limite de taille des fichiers ; la liste des scénarios l'y reprend.
 */

/** Animaux du bac de départ : un couple de tritons, l'effectif par défaut du paludarium. */
export const NEWT_EGGS_POPULATION = [{ species: 'triton', count: 2 }] as const;

/** Température basse de la ponte du triton, en °C (affichée dans les consignes). */
export const NEWT_SPAWN_LOW = NEWT_SPAWN_TEMPERATURE[0];

/** Température haute de la ponte du triton, en °C (affichée dans les consignes). */
export const NEWT_SPAWN_HIGH = NEWT_SPAWN_TEMPERATURE[1];

/** Durée d'incubation d'un œuf dans le jeu, en minutes de temps simulé (affichée). */
export const NEWT_HATCH_MINUTES = EGG_HATCH_TIME / 60;

/** Jours de jeu à suivre la ponte depuis le début : l'éclosion du premier œuf y tient. */
export const NEWT_EGGS_DAYS = 1;

/**
 * « Les œufs du triton » (`docs/ESPECES.md`, triton à ventre de feu ; ADR 0182). Paludarium à
 * filtre mûr, eau à 20 °C, plantes côté eau, un couple de tritons. On mesure l'eau, on nourrit
 * chaque triton en cliquant sur l'eau près de lui, on trouve l'œuf posé dans une feuille, puis on
 * suit la ponte jusqu'à la fin du premier jour de jeu, le temps de voir l'œuf éclore. Sans repas,
 * le couple ne pond jamais et la consigne de l'œuf ne se coche pas (testé à gros pas).
 */
export const NEWT_EGGS_SCENARIO: ClassroomScenario = {
  id: 'oeufs-triton',
  title: 'Les œufs du triton',
  level: 'decouverte',
  durationMinutes: 20,
  goal: 'Comprendre ce qu’il faut à un amphibien pour pondre : une eau à la bonne température, un couple nourri et des plantes où cacher ses œufs.',
  start: {
    environment: 'paludarium',
    newFilter: false,
    population: NEWT_EGGS_POPULATION,
  },
  steps: [
    {
      id: 'test',
      title: 'Mesurer l’eau',
      action:
        'Notez la température de l’eau au tableau de bord, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Le triton à ventre de feu se reproduit au printemps, quand l’eau est entre ${NEWT_SPAWN_LOW} et ${NEWT_SPAWN_HIGH} °C (Caudata Culture, fiche de Cynops orientalis). L’eau du paludarium est déjà dans cette plage.`,
      hint: 'La température est en haut du tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'feed',
      title: 'Nourrir le couple',
      action:
        'Cliquez sur l’eau juste à côté de chaque triton qui nage : un clic par triton. Le bouton « Nourrir » dépose la nourriture au milieu du bac, souvent trop loin d’eux.',
      why: 'Une femelle ne pond que si le couple est en forme : en bonne santé et nourri. Le triton nage lentement et passe une partie de son temps sur la berge : la nourriture doit tomber près de lui avant de pourrir au fond (approximation de jeu).',
      hint: 'Attendez qu’un triton soit dans l’eau, puis cliquez sur l’eau tout près de lui ; recommencez pour l’autre.',
      condition: { kind: 'fed' },
    },
    {
      id: 'egg',
      title: 'Trouver un œuf dans une feuille',
      action:
        'Laissez tourner le bac (vitesse ×4) et regardez les feuilles des plantes sous l’eau : un petit œuf clair y apparaît. Redonnez un clic près de chaque triton une fois par jour de jeu.',
      why: 'La femelle pond ses œufs un à un sur les plantes et replie une feuille sur chacun (Caudata Culture) : caché, l’œuf échappe aux adultes. Dans le jeu, un œuf replié dans une feuille n’est jamais mangé, et le couple pond au plus un œuf par demi-jour de jeu (approximation de jeu).',
      hint: 'Accélérez le temps et regardez de près les plantes à tige, côté eau ; si rien ne vient, nourrissez de nouveau chaque triton.',
      condition: { kind: 'eggs-at-least', count: 1 },
    },
    {
      id: 'hatch',
      title: 'Voir l’œuf éclore',
      action: `Laissez tourner le bac jusqu’à la fin du ${NEWT_EGGS_DAYS}er jour de jeu et suivez l’œuf : à l’éclosion, il disparaît de sa feuille. Nourri, le couple pond de nouveau.`,
      why: `Dans le jeu, l’œuf éclôt ${NEWT_HATCH_MINUTES} minutes de temps simulé après la ponte ; dans la nature, il faut plusieurs jours. La larve qui en sort n’est pas simulée (approximation de jeu).`,
      hint: 'Accélérez le temps et gardez l’œuf en vue : il disparaît quand il éclôt.',
      condition: { kind: 'days-elapsed-at-least', days: NEWT_EGGS_DAYS },
    },
  ],
  conclusion:
    'Le triton ne pond que dans une eau à la bonne température, quand le couple est en forme et nourri, et s’il trouve des plantes : la femelle cache chaque œuf dans une feuille, à l’abri des adultes. Sans plantes sous l’eau, pas de ponte.',
};
