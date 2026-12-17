import type { ClassroomScenario } from './classroom-scenario';
import { DROPSY_ADVANCED_AT, DROPSY_HEAL_SPEED, DROPSY_VISIBLE_AT } from './dropsy';
import { FIN_ROT_NITRITE } from './fin-rot';
import { DROPSY_START_PROGRESS } from './scenario-dropsy';
import { frenchNumber } from './species-sheet';
import { WATER_CHANGE_SHARE } from './water';

/**
 * Scénario « Le ventre gonflé » (#1243, ADR 0214, épopée v1.57 « Classe : l'eau et les soins,
 * suite ») : l'hydropisie (`sim/dropsy.ts`, #565, ADR 0132) gonfle le ventre d'un poisson affaibli
 * par une eau mauvaise longtemps ; aucun produit du jeu ne la soigne, une eau propre la fait
 * reculer tant qu'elle n'a pas atteint le stade avancé. Le scénario apprend à la reconnaître sans
 * la confondre avec une femelle prête à mettre bas, à isoler le malade et à corriger l'eau. À part
 * de `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/** Espèce du malade, seule de son espèce dans le bac : l'épuisette la trouve sans erreur. */
export const DROPSY_SPECIES = 'guppy';

/**
 * Animaux de départ : le guppy malade d'abord (les malades de départ sont les premiers poissons
 * qui peuvent l'attraper, `swellAtStartInPlace`), puis le banc de néons.
 */
export const DROPSY_POPULATION = [
  { species: DROPSY_SPECIES, count: 1 },
  { species: 'neon', count: 8 },
] as const;

/** Guppys au ventre gonflé au départ (`ScenarioStartTank.dropsyVisible`). */
export const DROPSY_START_SICK = 1;

/**
 * Nitrites au départ, en mg/L : au-dessus du seuil « mauvaise » qui rend malade
 * (`FIN_ROT_NITRITE`, 0,625), la cause de l'hydropisie. Filtre neuf : ses bactéries ne les
 * transforment presque pas encore, ils restent au-dessus du seuil sans changement d'eau.
 * Approximation de jeu, comme « La nageoire qui s'effiloche » : le pic des nitrites d'un bac
 * peuplé trop tôt est posé au départ.
 */
export const DROPSY_START_NITRITE = 1;

/** Nitrites à atteindre, en mg/L : sous le seuil « mauvaise », avec une marge. */
export const DROPSY_TARGET_NITRITE = 0.5;

/** Part de l'eau remplacée par un changement d'eau, en pour cent (affichée). */
export const DROPSY_CHANGE_PERCENT = Math.round(WATER_CHANGE_SHARE * 100);

/**
 * Minutes de jeu avant le stade avancé (écailles hérissées) si le guppy reste dans l'eau
 * mauvaise : la maladie progresse d'une seconde par seconde simulée (affichées).
 */
export const DROPSY_MARGIN_MINUTES = (DROPSY_ADVANCED_AT - DROPSY_START_PROGRESS) / 60;

/**
 * Minutes de jeu pour que le ventre dégonfle en eau propre, depuis le départ
 * (`DROPSY_HEAL_SPEED`, affichées).
 */
export const DROPSY_DEFLATE_MINUTES =
  (DROPSY_START_PROGRESS - DROPSY_VISIBLE_AT) / DROPSY_HEAL_SPEED / 60;

/**
 * « Le ventre gonflé » (`docs/SOINS.md` § 5.7, Aeromonas et hydropisie ; ADR 0132). Bac tropical
 * au filtre neuf, peuplé trop tôt : huit néons et un guppy au ventre gonflé, des nitrites
 * au-dessus du seuil « mauvaise ». On observe et on teste l'eau, on isole le guppy dans un bac
 * de quarantaine à l'eau propre, on corrige l'eau du bac principal, puis on attend que plus aucun
 * ventre ne soit gonflé, quarantaine comprise. Sel, chaleur et médicament n'y font rien ; laissé
 * dans l'eau mauvaise, le guppy ne guérit pas (testé à gros pas).
 */
export const DROPSY_SCENARIO: ClassroomScenario = {
  id: 'hydropisie',
  title: 'Le ventre gonflé',
  level: 'intermediaire',
  durationMinutes: 25,
  goal: 'Reconnaître l’hydropisie sans la confondre avec une femelle prête à mettre bas, isoler le malade et corriger l’eau, sa cause.',
  start: {
    environment: 'tropical',
    newFilter: true,
    population: DROPSY_POPULATION,
    nitrite: DROPSY_START_NITRITE,
    dropsyVisible: DROPSY_START_SICK,
  },
  steps: [
    {
      id: 'observe',
      title: 'Observer le ventre et tester l’eau',
      action:
        'Regardez le guppy de côté puis de dessus : son ventre est gonflé. Lisez le tableau de bord (alerte « Hydropisie ») et la jauge NO₂⁻, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Une femelle de guppy prête à mettre bas a aussi le ventre rond, mais ses écailles restent lisses et elle mange et nage normalement (repère d’aquariophile ; le jeu ne simule pas la gestation). L’hydropisie, signe d’une infection interne (Aeromonas, Merck), touche mâles et femelles affaiblis par une eau mauvaise longtemps : ici, les nitrites sont à ${frenchNumber(DROPSY_START_NITRITE)} mg/L, au-dessus du seuil « mauvaise » (${frenchNumber(FIN_ROT_NITRITE)} mg/L).`,
      hint: 'L’alerte est en bas du tableau de bord, sous la santé des poissons. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'isolate',
      title: 'Isoler le guppy',
      action: `Sans tarder : Réglages, Bac et milieu, « Isoler en quarantaine », puis « Transférer à l’épuisette » le guppy vers « Quarantaine ». Dans l’eau mauvaise, ses écailles se hérissent après ${DROPSY_MARGIN_MINUTES} minutes de jeu.`,
      why: 'L’eau neuve de la quarantaine est propre : elle seule fait reculer la maladie, tant que les écailles ne sont pas hérissées « en pomme de pin ». Au stade avancé, le pronostic est réservé : plus de recul (Merck, approximation de jeu pour les délais).',
      hint: 'Créez d’abord le bac de quarantaine dans Réglages, Bac et milieu, puis transférez le guppy à l’épuisette. Le sel, la chaleur et le médicament ne le soignent pas.',
      condition: { kind: 'animal-in-quarantine', species: DROPSY_SPECIES },
    },
    {
      id: 'water',
      title: `Faire passer les nitrites sous ${frenchNumber(DROPSY_TARGET_NITRITE)} mg/L`,
      action: `Dans le bac principal : Réglages, Eau et matériel, « Changer l’eau », deux fois, en suivant la jauge NO₂⁻.`,
      why: `Les néons restent dans l’eau qui a rendu le guppy malade : affaiblis, ils pourraient l’attraper à leur tour. Un changement d’eau retire ${DROPSY_CHANGE_PERCENT} % des nitrites ; dans la réalité, le traitement du malade passe par un vétérinaire (antibiotique sur ordonnance, Merck).`,
      hint: 'Un changement d’eau ne suffit pas : faites-en un deuxième et suivez la jauge NO₂⁻.',
      condition: {
        kind: 'compound-at-most',
        compound: 'nitrite',
        mgPerLiter: DROPSY_TARGET_NITRITE,
      },
    },
    {
      id: 'check',
      title: 'Voir le ventre dégonfler',
      action: `Laissez tourner (vitesse ×4) et regardez le guppy dans la quarantaine : son ventre dégonfle en ${frenchNumber(DROPSY_DEFLATE_MINUTES)} minutes de jeu environ. Aucun ventre gonflé ne doit rester, ni dans le bac ni en quarantaine.`,
      why: 'En eau propre, la maladie prise tôt recule lentement, sans médicament (approximation de jeu). Le guppy pourra revenir dans le bac principal une fois guéri, après une acclimatation.',
      hint: 'Rien à régler : accélérez le temps et regardez le guppy de près dans la quarantaine.',
      condition: { kind: 'dropsy-visible-at-most', count: 0 },
    },
  ],
  conclusion:
    'Un ventre gonflé n’est pas toujours une femelle prête à mettre bas : avec des écailles qui se soulèvent, c’est l’hydropisie, une maladie qui vient d’une eau mauvaise longtemps. On isole le malade dans une eau propre, on corrige l’eau du bac, et on agit tôt : au stade des écailles hérissées, il ne guérit plus.',
};
