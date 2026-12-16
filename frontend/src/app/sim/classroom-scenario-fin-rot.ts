import type { ClassroomScenario } from './classroom-scenario';
import { FIN_ROT_NITRITE } from './fin-rot';
import { frenchNumber } from './species-sheet';
import { WATER_CHANGE_SHARE } from './water';

/**
 * Scénario « La nageoire qui s'effiloche » (#1225, ADR 0214, épopée v1.56 « Classe : les maladies
 * et leurs erreurs ») : la pourriture des nageoires (`sim/fin-rot.ts`, #485, ADR 0114) naît d'une
 * eau chargée et guérit quand on corrige la cause, sans médicament. Le scénario apprend à traiter
 * la cause et non le symptôme : le médicament du jeu ne fait rien à l'eau, les nageoires restent
 * effilochées. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de taille des
 * fichiers ; la liste des scénarios l'y reprend.
 */

/** Poissons du bac de départ : huit néons, sous la capacité du bac tropical. */
export const FIN_ROT_POPULATION = [{ species: 'neon', count: 8 }] as const;

/** Néons aux nageoires effilochées au départ (`ScenarioStartTank.finRotVisible`). */
export const FIN_ROT_START_SICK = 3;

/**
 * Nitrites au départ, en mg/L : 1,6 fois le seuil « mauvaise » qui rend malade
 * (`FIN_ROT_NITRITE`, 0,625). Filtre neuf : ses bactéries ne les transforment presque pas
 * encore, ils restent au-dessus du seuil pendant toute la séance sans changement d'eau (testé à
 * gros pas). Un changement d'eau en retire 30 % : il en faut deux pour passer sous
 * `FIN_ROT_TARGET_NITRITE`. Approximation de jeu : le pic des nitrites d'un bac peuplé trop tôt
 * est posé au départ.
 */
export const FIN_ROT_START_NITRITE = 1;

/**
 * Nitrites à atteindre, en mg/L : sous le seuil « mauvaise » (0,625), avec une marge pour que la
 * maladie ne reprenne pas tout de suite.
 */
export const FIN_ROT_TARGET_NITRITE = 0.5;

/** Part de l'eau remplacée par un changement d'eau, en pour cent (affichée). */
export const FIN_ROT_CHANGE_PERCENT = Math.round(WATER_CHANGE_SHARE * 100);

/** Nitrites après un seul changement d'eau au départ, en mg/L (affichés) : encore trop. */
export const FIN_ROT_AFTER_ONE_CHANGE = FIN_ROT_START_NITRITE * (1 - WATER_CHANGE_SHARE);

/**
 * « La nageoire qui s'effiloche » (`docs/SOINS.md` § 5.7, pourriture des nageoires ; ADR 0114).
 * Bac tropical au filtre neuf, peuplé trop tôt : huit néons, dont trois aux nageoires
 * effilochées, et des nitrites au-dessus du seuil « mauvaise ». On observe et on teste l'eau, on
 * change une partie de l'eau, puis encore jusqu'à passer sous 0,5 mg/L, et on regarde les
 * nageoires repousser. Avec le médicament seul, l'eau ne change pas : les nitrites restent au-dessus
 * du seuil et les nageoires effilochées pendant toute la séance (testé à gros pas).
 */
export const FIN_ROT_SCENARIO: ClassroomScenario = {
  id: 'nageoires-effilochees',
  title: 'La nageoire qui s’effiloche',
  level: 'intermediaire',
  durationMinutes: 20,
  goal: 'Comprendre qu’une maladie peut venir de l’eau, et qu’on la soigne en corrigeant sa cause plutôt qu’avec un médicament.',
  start: {
    environment: 'tropical',
    newFilter: true,
    population: FIN_ROT_POPULATION,
    nitrite: FIN_ROT_START_NITRITE,
    finRotVisible: FIN_ROT_START_SICK,
  },
  steps: [
    {
      id: 'observe',
      title: 'Observer les nageoires et tester l’eau',
      action:
        'Approchez la caméra des néons : certains ont le bord des nageoires déchiré, effiloché. Lisez la jauge NO₂⁻, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `C’est la pourriture des nageoires, une infection bactérienne (Aeromonas, Merck) : le jeu considère ces bactéries présentes dans tout bac, c’est l’eau chargée qui rend malade (approximation de jeu). Ici, le filtre est neuf et les néons sont arrivés trop tôt : ses bactéries ne transforment pas encore les nitrites, à ${frenchNumber(FIN_ROT_START_NITRITE)} mg/L, au-dessus du seuil « mauvaise » (${frenchNumber(FIN_ROT_NITRITE)} mg/L).`,
      hint: 'Les nageoires abîmées se voient de près : zoomez sur les néons. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'change',
      title: 'Changer une partie de l’eau',
      action: 'Réglages, Eau et matériel : « Changer l’eau ».',
      why: `Le « Médicament » du jeu ne vise que les parasites et les champignons : ici, il est refusé, et aucun produit ne corrige la cause, l’eau. Un changement d’eau retire tout de suite ${FIN_ROT_CHANGE_PERCENT} % des nitrites. Dans la réalité, le choix d’un antibiotique demande un vétérinaire et un test de laboratoire (Merck).`,
      hint: 'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel. Le médicament ne soigne pas cette maladie.',
      condition: { kind: 'maintenance-done', task: 'waterChange' },
    },
    {
      id: 'nitrite',
      title: `Faire passer les nitrites sous ${frenchNumber(FIN_ROT_TARGET_NITRITE)} mg/L`,
      action: `Suivez la jauge NO₂⁻ et changez l’eau encore une fois si elle reste au-dessus de ${frenchNumber(FIN_ROT_TARGET_NITRITE)} mg/L.`,
      why: `Un seul changement ne suffit pas : ${frenchNumber(FIN_ROT_START_NITRITE)} mg/L moins ${FIN_ROT_CHANGE_PERCENT} %, il en reste ${frenchNumber(FIN_ROT_AFTER_ONE_CHANGE)} mg/L, encore au-dessus du seuil « mauvaise ». Dans un vrai bac, un filtre neuf met 6 à 8 semaines à s’en charger seul : en attendant, on change l’eau.`,
      hint: 'Un deuxième « Changer l’eau » fait passer les nitrites sous la valeur de la consigne ; suivez la jauge NO₂⁻.',
      condition: {
        kind: 'compound-at-most',
        compound: 'nitrite',
        mgPerLiter: FIN_ROT_TARGET_NITRITE,
      },
    },
    {
      id: 'heal',
      title: 'Voir les nageoires repousser',
      action:
        'Laissez tourner le bac (vitesse ×4) et regardez les néons de près, jusqu’à ce qu’aucun n’ait plus les nageoires effilochées.',
      why: 'L’eau corrigée, la maladie recule toute seule : les nageoires repoussent à peu près en autant de temps que la maladie a duré (approximation de jeu). Plus on corrige l’eau tôt, plus la guérison est rapide.',
      hint: 'Rien à régler : accélérez le temps et regardez les nageoires.',
      condition: { kind: 'fin-rot-visible-at-most', count: 0 },
    },
  ],
  conclusion:
    'La pourriture des nageoires vient de l’eau : on ne la soigne pas avec un médicament au hasard, on corrige sa cause. Un bac neuf se peuple petit à petit, on teste l’eau et on la change quand les nitrites montent ; les nageoires repoussent toutes seules.',
};
