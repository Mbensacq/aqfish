import type { ClassroomScenario } from './classroom-scenario';
import { FIN_ROT_NITRITE } from './fin-rot';
import { FUNGUS_CURE_DAYS } from './fungus';
import { frenchNumber } from './species-sheet';
import { WATER_CHANGE_SHARE } from './water';

/**
 * Scénario « Le coton blanc » (#1227, ADR 0214, épopée v1.56 « Classe : les maladies et leurs
 * erreurs ») : les champignons (`sim/fungus.ts`, #548, ADR 0128) ne s'installent que sur un
 * animal blessé ou affaibli, et ne reculent que sous médicament **dans une eau propre**. Le
 * scénario apprend que le médicament seul ne suffit pas : dans une eau chargée, il arrête le coton
 * sans le faire reculer ; l'eau corrigée sans médicament ne le soigne pas non plus. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/** Poissons du bac de départ : huit néons, sous la capacité du bac tropical. */
export const FUNGUS_POPULATION = [{ species: 'neon', count: 8 }] as const;

/** Néons au coton blanc au départ (`ScenarioStartTank.fungusVisible`). */
export const FUNGUS_START_SICK = 3;

/**
 * Nitrites au départ, en mg/L : 1,6 fois le seuil « mauvaise » (`FIN_ROT_NITRITE`, 0,625) au-delà
 * duquel l'eau est chargée et le coton ne recule pas sous médicament. Filtre neuf : ils restent
 * au-dessus du seuil pendant toute la séance sans changement d'eau (testé à gros pas). Un
 * changement d'eau en retire 30 % : il en faut deux pour passer sous `FUNGUS_TARGET_NITRITE`.
 * Approximation de jeu : le pic des nitrites d'un bac peuplé trop tôt est posé au départ.
 */
export const FUNGUS_START_NITRITE = 1;

/**
 * Nitrites à atteindre, en mg/L : sous le seuil « mauvaise » (0,625), avec une marge pour que
 * l'eau ne redevienne pas chargée tout de suite.
 */
export const FUNGUS_TARGET_NITRITE = 0.5;

/** Part de l'eau remplacée par un changement d'eau, en pour cent (affichée). */
export const FUNGUS_CHANGE_PERCENT = Math.round(WATER_CHANGE_SHARE * 100);

/**
 * « Le coton blanc » (`docs/SOINS.md` §§ 5.6 et 5.12, champignons ; ADR 0128). Bac tropical au
 * filtre neuf, peuplé trop tôt : huit néons, dont trois couverts d'un coton blanc, et des nitrites
 * au-dessus du seuil « mauvaise ». On observe et on teste l'eau, on change une partie de l'eau,
 * puis encore jusqu'à passer sous 0,5 mg/L, et on traite au médicament jusqu'à ce que le coton
 * parte. Avec le médicament seul, l'eau reste chargée : le coton ne recule pas de toute la séance ;
 * avec l'eau corrigée sans médicament, il continue de progresser (testé à gros pas).
 */
export const FUNGUS_SCENARIO: ClassroomScenario = {
  id: 'coton-blanc',
  title: 'Le coton blanc',
  level: 'intermediaire',
  durationMinutes: 20,
  goal: 'Comprendre qu’un médicament ne suffit pas toujours : certaines maladies ne guérissent que si l’on corrige aussi l’eau.',
  start: {
    environment: 'tropical',
    newFilter: true,
    population: FUNGUS_POPULATION,
    nitrite: FUNGUS_START_NITRITE,
    fungusVisible: FUNGUS_START_SICK,
  },
  steps: [
    {
      id: 'observe',
      title: 'Observer le coton et tester l’eau',
      action:
        'Approchez la caméra des néons : certains portent des touffes blanches, comme du coton. Lisez la jauge NO₂⁻, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Ce sont des champignons (Saprolegnia) : ils ne s’installent que sur un poisson blessé ou affaibli (approximation de jeu). Ici, le filtre est neuf et les néons sont arrivés trop tôt : les nitrites, à ${frenchNumber(FUNGUS_START_NITRITE)} mg/L, dépassent le seuil « mauvaise » (${frenchNumber(FIN_ROT_NITRITE)} mg/L) et affaiblissent les poissons.`,
      hint: 'Le coton se voit de près : zoomez sur les néons. Puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'change',
      title: 'Changer une partie de l’eau',
      action: 'Réglages, Eau et matériel : « Changer l’eau ».',
      why: `Le « Médicament » du jeu agit sur les champignons, mais dans une eau chargée il les arrête sans les faire reculer : le coton reste (approximation de jeu). On corrige donc d’abord l’eau : un changement retire tout de suite ${FUNGUS_CHANGE_PERCENT} % des nitrites.`,
      hint: 'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel. Le médicament seul ne fera pas partir le coton.',
      condition: { kind: 'maintenance-done', task: 'waterChange' },
    },
    {
      id: 'nitrite',
      title: `Faire passer les nitrites sous ${frenchNumber(FUNGUS_TARGET_NITRITE)} mg/L`,
      action: `Suivez la jauge NO₂⁻ et changez l’eau encore une fois si elle reste au-dessus de ${frenchNumber(FUNGUS_TARGET_NITRITE)} mg/L.`,
      why: 'Un seul changement ne suffit pas : il reste encore trop de nitrites, au-dessus du seuil « mauvaise ». Dans un vrai bac, un filtre neuf met 6 à 8 semaines à s’en charger seul : en attendant, on change l’eau.',
      hint: 'Un deuxième « Changer l’eau » fait passer les nitrites sous la valeur de la consigne ; suivez la jauge NO₂⁻.',
      condition: {
        kind: 'compound-at-most',
        compound: 'nitrite',
        mgPerLiter: FUNGUS_TARGET_NITRITE,
      },
    },
    {
      id: 'treat',
      title: 'Traiter au médicament et voir le coton partir',
      action:
        'Réglages, Soins et produits : « Médicament », une dose. Laissez tourner le bac (vitesse ×4) jusqu’à ce qu’aucun néon ne porte plus de coton.',
      why: `L’eau propre ne suffit pas non plus : sans médicament, le coton continue de gagner du terrain. Médicament et eau propre ensemble, il recule en ${FUNGUS_CURE_DAYS} jours de jeu au plus (approximation de jeu). Dans un vrai bac, on suit la notice du produit.`,
      hint: 'Le « Médicament » est dans Réglages, partie Soins et produits. S’il s’épuise avant la fin, redonnez une dose.',
      condition: { kind: 'fungus-visible-at-most', count: 0 },
    },
  ],
  conclusion:
    'Le coton blanc des champignons vient d’un poisson affaibli : le médicament seul ne le fait pas partir tant que l’eau reste chargée. On corrige la cause, l’eau, et on traite : les deux ensemble.',
};
