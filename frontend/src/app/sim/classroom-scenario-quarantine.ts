import type { ClassroomScenario } from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';

/**
 * Scénario « La quarantaine du nouveau » (#1245, ADR 0214, épopée v1.57 « Classe : l'eau et les
 * soins, suite ») : un platy qui vient d'être acheté, en bonne santé apparente, passe toute sa
 * quarantaine à part (`sim/quarantine.ts`, #547) avant d'être mêlé au banc du bac principal. À la
 * différence de « Un nouvel arrivant » (malade, soigné à part), il ne montre rien : le scénario
 * apprend que la quarantaine se compte en jours, sans interruption, même pour un animal sain.
 * À part de `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la
 * liste des scénarios l'y reprend.
 */

/** Espèce du nouveau, seule de son espèce dans le bac : l'épuisette la trouve sans erreur. */
export const QUARANTINE_NEWCOMER_SPECIES = 'platy';

/** Animaux de départ : le nouveau d'abord, puis le banc de néons du bac principal. */
export const QUARANTINE_POPULATION = [
  { species: QUARANTINE_NEWCOMER_SPECIES, count: 1 },
  { species: 'neon', count: 8 },
] as const;

/** Jours de jeu de la première observation en quarantaine. */
export const QUARANTINE_FIRST_LOOK_DAYS = 1;

/**
 * Jours de jeu de la quarantaine complète, sans interruption. **Approximation de jeu** : le temps
 * est compressé ; dans la réalité, une quarantaine dure 30 jours (`QUARANTINE_DURATION_TEXT`,
 * `docs/SOINS.md` § 1).
 */
export const QUARANTINE_SCENARIO_DAYS = 3;

/** Minutes de jeu d'un jour de jeu (`DEFAULT_DAY_LENGTH_SECONDS`, affichées). */
export const QUARANTINE_DAY_MINUTES = DEFAULT_DAY_LENGTH_SECONDS / 60;

/**
 * « La quarantaine du nouveau » (`docs/SOINS.md` § 1, ligne « Bac de quarantaine / hôpital »).
 * Bac tropical mûr, huit néons et un platy tout juste acheté, sans signe de maladie. On l'isole
 * dans un bac de quarantaine, on l'y observe un premier jour, on l'y garde jusqu'au bout de la
 * quarantaine, puis on teste l'eau du bac principal avant son retour. Le ramener plus tôt remet le
 * compte à zéro : la consigne de durée ne se coche pas, le scénario ne se termine pas (testé).
 */
export const QUARANTINE_SCENARIO: ClassroomScenario = {
  id: 'quarantaine',
  title: 'La quarantaine du nouveau',
  level: 'intermediaire',
  durationMinutes: 20,
  goal: 'Apprendre à garder un poisson qui vient d’être acheté à l’écart, assez longtemps et sans interruption, même s’il a l’air sain, avant de le mêler au bac.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: QUARANTINE_POPULATION,
  },
  steps: [
    {
      id: 'isolate',
      title: 'Mettre le nouveau à l’écart',
      action:
        'Réglages, Bac et milieu : « Isoler en quarantaine », puis « Transférer à l’épuisette » le platy vers « Quarantaine ».',
      why: 'Un poisson acheté peut porter une maladie sans aucun signe : on le garde à part avant de le mêler au bac (UC Davis, Merck). Le platy a l’air sain, c’est justement le piège.',
      hint: 'Créez d’abord le bac de quarantaine dans Réglages, Bac et milieu, puis transférez le platy à l’épuisette.',
      condition: { kind: 'animal-in-quarantine', species: QUARANTINE_NEWCOMER_SPECIES },
    },
    {
      id: 'observe',
      title: 'L’observer un premier jour',
      action: `Laissez tourner (vitesse ×4) et regardez le platy dans la quarantaine : nage, appétit, nageoires. La consigne se coche après ${QUARANTINE_FIRST_LOOK_DAYS} jour de jeu (${QUARANTINE_DAY_MINUTES} minutes de jeu) à l’écart.`,
      why: 'On cherche chaque jour les signes d’une maladie : points blancs, nageoires serrées ou effilochées, respiration rapide, refus de manger (UC Davis).',
      hint: 'Cochez « Afficher la pièce » puis reculez la caméra pour voir la quarantaine à côté du bac.',
      condition: {
        kind: 'quarantine-days-at-least',
        species: QUARANTINE_NEWCOMER_SPECIES,
        days: QUARANTINE_FIRST_LOOK_DAYS,
      },
    },
    {
      id: 'wait',
      title: 'Tenir toute la quarantaine',
      action: `Gardez le platy à l’écart sans le ramener : la consigne se coche après ${QUARANTINE_SCENARIO_DAYS} jours de jeu d’affilée en quarantaine. Le ramener avant remet le compte à zéro.`,
      why: `Une maladie peut couver plusieurs jours avant de se voir : une quarantaine écourtée ne prouve rien. Dans la réalité, elle dure 30 jours (UC Davis) ; ici, le temps est compressé (${QUARANTINE_SCENARIO_DAYS} jours de jeu, approximation de jeu).`,
      hint: 'Rien à régler : accélérez le temps et laissez le platy dans la quarantaine jusqu’au bout.',
      condition: {
        kind: 'quarantine-days-at-least',
        species: QUARANTINE_NEWCOMER_SPECIES,
        days: QUARANTINE_SCENARIO_DAYS,
      },
    },
    {
      id: 'test',
      title: 'Tester l’eau du bac principal',
      action: '« Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'Le platy reviendra dans cette eau : elle doit être bonne, et proche de celle de la quarantaine, pour une acclimatation douce.',
      hint: 'Dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
  ],
  conclusion:
    'Le platy a passé toute sa quarantaine sans signe de maladie : il peut rejoindre les néons. Ramenez-le depuis le groupe « Quarantaine », après l’avoir acclimaté, car l’eau des deux bacs diffère.',
};
