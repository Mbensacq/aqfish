import type { ClassroomScenario } from './classroom-scenario';
import { EXUVIA_LIFETIME_SECONDS } from './shrimp-molt';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';

/**
 * Scénario « La mue des crevettes » (#1228, ADR 0214, épopée v1.56 « Classe : les maladies et
 * leurs erreurs ») : les crevettes naines muent et laissent au sable une carapace vide, l'exuvie,
 * que le bac recycle en quelques jours (`sim/shrimp-molt.ts`, #859, ADR 0188). Le scénario apprend
 * à distinguer une mue d'une mort et à ne pas réagir par réflexe : on compte les crevettes, on
 * teste l'eau au lieu de la changer, et on laisse l'exuvie au sol. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/** Animaux du bac de départ : six crevettes cerises adultes, seules, dans un bac mûr. */
export const MOLT_POPULATION = [{ species: 'cerise', count: 6 }] as const;

/**
 * Exuvies à voir au sol ensemble pour finir : la moitié des crevettes. Un adulte mue tous les
 * trois jours de jeu et son exuvie reste trois jours (`EXUVIA_LIFETIME_SECONDS`) : une crevette
 * adulte n'en a qu'une au sol à la fois, et trois exuvies sont trois mues de trois crevettes, alors
 * qu'aucune ne manque. Atteint en un peu plus d'un jour de jeu (testé à gros pas, nourri
 * ou non).
 */
export const MOLT_TARGET_EXUVIAE = 3;

/**
 * Jours de jeu après le début au bout desquels on recompte les crevettes : après les trois
 * exuvies (un peu plus d'un jour), avant la fin de la séance (trois jours à la vitesse ×4).
 */
export const MOLT_CHECK_DAYS = 2;

/** Durée de vie d'une exuvie au sol, en jours de jeu (affichée). */
export const MOLT_EXUVIA_DAYS = EXUVIA_LIFETIME_SECONDS / DEFAULT_DAY_LENGTH_SECONDS;

/**
 * « La mue des crevettes » (`docs/ECOSYSTEME.md` § 3.3, crevettes naines ; ADR 0188). Bac
 * tropical mûr, six crevettes cerises. Une carapace claire apparaît au sable : on compte les
 * crevettes (toutes vivantes), on teste l'eau (elle est bonne) plutôt que de la changer, puis on
 * laisse les exuvies au sol jusqu'à en voir trois, et on recompte deux jours plus tard. Changer l'eau par réflexe ne coche pas la
 * deuxième consigne et ne retire pas les exuvies (testé à gros pas).
 */
export const MOLT_SCENARIO: ClassroomScenario = {
  id: 'mue-des-crevettes',
  title: 'La mue des crevettes',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Distinguer une mue d’une mort : une carapace vide au sol n’est pas une crevette morte, et on la laisse dans le bac.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: MOLT_POPULATION,
  },
  steps: [
    {
      id: 'spot',
      title: 'Repérer une carapace vide au sol',
      action:
        'Laissez tourner le bac (vitesse ×4) et regardez le sable : une forme claire de crevette finit par y apparaître.',
      why: 'Une crevette grandit en changeant de carapace : elle mue, et laisse au sol son exuvie, une carapace vide et claire. Juste après, elle se cache le temps que sa nouvelle carapace durcisse (approximation de jeu).',
      hint: 'Accélérez le temps et approchez la caméra du sable : l’exuvie est pâle et transparente, sans couleur rouge.',
      condition: { kind: 'exuviae-at-least', count: 1 },
    },
    {
      id: 'test',
      title: 'Compter les crevettes et tester l’eau',
      action:
        'Comptez les crevettes cerises : aucune ne manque, elles sont au moins six. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'Une crevette morte garde son corps, rouge puis blanchâtre ; une exuvie est vide et transparente. Avant d’agir, on vérifie : si toutes les crevettes sont là et que l’eau est bonne, il n’y a rien à corriger. Changer l’eau par réflexe ne sert à rien ici.',
      hint: 'Dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ». « Changer l’eau » ne coche pas cette consigne.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'leave',
      title: `Laisser les exuvies au sol jusqu’à en voir ${MOLT_TARGET_EXUVIAE}`,
      action: `Ne retirez rien et laissez tourner le bac : d’autres crevettes muent à leur tour, jusqu’à ${MOLT_TARGET_EXUVIAE} carapaces vides au sable en même temps.`,
      why: `La crevette mange souvent son exuvie, et le bac la recycle : chacune disparaît seule en ${MOLT_EXUVIA_DAYS} jours de jeu. Il n’y a pas à la retirer. Plusieurs carapaces au sol et pourtant aucune crevette en moins : ce sont bien des mues (approximation de jeu).`,
      hint: 'Accélérez le temps et comptez les carapaces claires au sable, jusqu’au nombre de la consigne. N’en retirez aucune.',
      condition: { kind: 'exuviae-at-least', count: MOLT_TARGET_EXUVIAE },
    },
    {
      id: 'check',
      title: `Recompter les crevettes ${MOLT_CHECK_DAYS} jours plus tard`,
      action:
        'Laissez tourner le bac sans rien retirer, puis comptez de nouveau les crevettes cerises : aucune ne manque.',
      why: 'Une exuvie au sol n’enlève aucune crevette : le compte le prouve. Une crevette qui mue grandit, et les exuvies apparaissent puis disparaissent d’elles-mêmes, sans geste de notre part (approximation de jeu).',
      hint: 'Accélérez le temps : la consigne se coche seule au bout du délai. Recomptez les crevettes pendant ce temps.',
      condition: { kind: 'days-elapsed-at-least', days: MOLT_CHECK_DAYS },
    },
  ],
  conclusion:
    'Une carapace vide au sol est une mue, pas une mort : on compte les crevettes, on teste l’eau, et on laisse l’exuvie, que les crevettes et le bac recyclent seuls.',
};
