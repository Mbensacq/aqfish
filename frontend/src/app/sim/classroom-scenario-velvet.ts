import type { ClassroomScenario } from './classroom-scenario';
import { MAX_SALT } from './water';

/**
 * Scénario « Le velours n'est pas des points blancs » (#1226, ADR 0214, épopée v1.56 « Classe :
 * les maladies et leurs erreurs ») : le velours (`sim/velvet.ts`, #532, ADR 0124) se soigne au
 * médicament, alors que le sel et la chaleur, remèdes des points blancs dans le jeu, n'y font
 * rien. Le scénario apprend à ne pas confondre les deux maladies. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/** Poissons du bac de départ : huit néons, sous la capacité du bac tropical. */
export const VELVET_POPULATION = [{ species: 'neon', count: 8 }] as const;

/** Néons au voile doré au départ (`ScenarioStartTank.velvetVisible`). */
export const VELVET_START_SICK = 3;

/**
 * Jours de jeu à attendre depuis le début avant de dire la cure finie : le voile parti, on garde
 * le médicament assez longtemps pour les poissons encore en incubation (approximation de jeu).
 */
export const VELVET_WATCH_DAYS = 3;

/** Sel maximal du jeu, en g/L (affiché) : la dose des points blancs, sans effet sur le velours. */
export const VELVET_SALT_DOSE = MAX_SALT;

/**
 * « Le velours n'est pas des points blancs » (`docs/SOINS.md` § 5.2, velours ; ADR 0124). Bac
 * tropical mûr, eau saine : huit néons, dont trois couverts d'un voile doré. On observe le voile
 * de près et on teste l'eau, on traite au médicament, on regarde le voile partir, on garde le
 * traitement trois jours de jeu depuis le début, puis on vérifie que le voile n'est pas revenu. Avec le sel et la chaleur seuls, le voile reste et gagne
 * d'autres néons pendant toute la séance (testé à gros pas).
 */
export const VELVET_SCENARIO: ClassroomScenario = {
  id: 'velours-dore',
  title: 'Le velours n’est pas des points blancs',
  level: 'intermediaire',
  durationMinutes: 20,
  goal: 'Distinguer deux maladies qui se ressemblent, et comprendre qu’un traitement qui soigne l’une peut ne rien faire à l’autre.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: VELVET_POPULATION,
    velvetVisible: VELVET_START_SICK,
  },
  steps: [
    {
      id: 'observe',
      title: 'Observer le voile et tester l’eau',
      action:
        'Approchez la caméra des néons : certains sont couverts d’une fine poudre dorée, pas de gros points blancs bien séparés. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'C’est le velours, un parasite (Oodinium) qui couvre la peau d’un voile doré, fin comme une poussière. Les points blancs (Ichthyophthirius) forment, eux, des grains blancs bien séparés. L’eau est bonne : ici, ce n’est pas elle qu’il faut corriger.',
      hint: 'Le voile se voit de près, sous la lumière : zoomez sur les néons. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'treat',
      title: 'Traiter au médicament',
      action:
        'Réglages, Soins et produits : « Médicament », une dose. Laissez tourner le bac (vitesse ×4) jusqu’à ce que plus aucun néon ne porte le voile.',
      why: `Le sel (${VELVET_SALT_DOSE} g/L) et la chaleur soignent les points blancs dans le jeu, pas le velours : le voile reste (approximation de jeu, pour distinguer les deux maladies). Le médicament, lui, le fait reculer. En eau douce, aucun traitement propre au velours n’est vérifié : dans un vrai bac, on suit la notice du produit.`,
      hint: 'Le « Médicament » est dans Réglages, partie Soins et produits. Le sel et la chaleur ne soignent pas le velours.',
      condition: { kind: 'velvet-visible-at-most', count: 0 },
    },
    {
      id: 'watch',
      title: `Garder le traitement ${VELVET_WATCH_DAYS} jours de jeu`,
      action: `Laissez tourner le bac (vitesse ×4) jusqu’à ${VELVET_WATCH_DAYS} jours de jeu depuis le début, sans arrêter le traitement.`,
      why: 'Le voile parti, des néons contaminés peuvent encore couver la maladie sans signe : on garde le traitement quelques jours, sinon elle reprend (approximation de jeu).',
      hint: 'Accélérez le temps ; si le médicament s’épuise avant la fin, redonnez une dose.',
      condition: { kind: 'days-elapsed-at-least', days: VELVET_WATCH_DAYS },
    },
    {
      id: 'check',
      title: 'Vérifier que le voile n’est pas revenu',
      action:
        'Regardez les néons de près une dernière fois : plus aucun ne doit porter le voile doré.',
      why: 'Un traitement arrêté trop tôt laisse la maladie reprendre là où elle en était : on ne le dit fini qu’après avoir vérifié (approximation de jeu).',
      hint: 'Si le voile est revenu, redonnez une dose de « Médicament » et attendez qu’il reparte.',
      condition: { kind: 'velvet-visible-at-most', count: 0 },
    },
  ],
  conclusion:
    'Deux maladies qui se ressemblent ne se soignent pas forcément pareil : le velours est un voile doré, les points blancs des grains bien séparés. Avant de traiter, on regarde de près ; le sel et la chaleur des points blancs ne font rien au velours, le médicament si.',
};
