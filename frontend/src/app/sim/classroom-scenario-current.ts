import type { ClassroomScenario } from './classroom-scenario';
import { CURRENT_SPEEDS } from './water-current';

/**
 * Scénario « Le courant de la rivière » (#1192, ADR 0214, épopée v1.54) : le courant du bac
 * (`sim/water-current.ts`, #460, ADR 0108) fait remonter le banc de poissons de rivière vers
 * l'amont et emporte les granulés vers l'aval. Les textes promettent ce qui se voit, la remontée
 * du banc, pas une tête tournée vers l'amont (`docs/PIEGES.md`, #1202). À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 */

/**
 * Poissons du bac de départ : un banc de danios zébrés et un ancistrus, deux espèces de rivière
 * (`RIVER_SPECIES`), sous la capacité du bac tropical.
 */
export const CURRENT_POPULATION = [
  { species: 'danio', count: 6 },
  { species: 'ancistrus', count: 1 },
] as const;

/** Vitesse de l'eau au courant doux, en cm/s (affichée dans les consignes). */
export const GENTLE_CURRENT_CM = Math.round(CURRENT_SPEEDS.doux * 100);

/** Vitesse de l'eau au courant fort, en cm/s (affichée dans les consignes). */
export const STRONG_CURRENT_CM = Math.round(CURRENT_SPEEDS.fort * 100);

/**
 * « Le courant de la rivière » (`docs/ECOSYSTEME.md`, biotope de rivière ; ADR 0108). Bac
 * tropical à filtre mûr, eau calme, des danios et un ancistrus. On mesure l'eau, on met le
 * courant doux puis fort et on regarde les poissons de rivière remonter vers l'amont, puis on
 * nourrit et on voit les granulés partir vers l'aval. Courant coupé, aucune consigne de courant
 * ne se coche, quel que soit le temps passé (testé à gros pas).
 */
export const CURRENT_SCENARIO: ClassroomScenario = {
  id: 'courant-riviere',
  title: 'Le courant de la rivière',
  level: 'decouverte',
  durationMinutes: 20,
  goal: 'Voir qu’un poisson de rivière vit dans le courant : le banc remonte vers l’amont et s’y tient pour garder sa place, et le courant emporte ce qui flotte vers l’aval.',
  start: { environment: 'tropical', newFilter: false, population: CURRENT_POPULATION },
  steps: [
    {
      id: 'calm',
      title: 'Regarder l’eau calme',
      action:
        'Regardez nager les danios et l’ancistrus, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'Sans courant, les danios nagent dans tous les sens et l’ancistrus se tient où il veut. Dans la nature, le danio zébré vit dans des ruisseaux et des canaux, l’ancistrus dans des rivières : des eaux qui coulent (FishBase, Seriously Fish).',
      hint: 'Prenez le temps de regarder, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'gentle',
      title: 'Mettre le courant',
      action:
        'Réglages, Eau et matériel : bouton « Courant : coupé », une fois : le courant passe à doux. Des chevrons sur le sable montrent le sens de l’eau.',
      why: `Au courant doux, l’eau avance de ${GENTLE_CURRENT_CM} cm par seconde (approximation de jeu) : c’est la pompe du bac qui la fait tourner, comme le courant d’une rivière.`,
      hint: 'Le bouton du courant est dans Réglages, sur la ligne du titre de la partie Eau.',
      condition: { kind: 'current-at-least', level: 'doux' },
    },
    {
      id: 'strong',
      title: 'Voir le banc remonter le courant',
      action:
        'Appuyez de nouveau sur le bouton : le courant passe à fort. Regardez les danios remonter vers l’amont, à l’opposé des chevrons, et s’y tenir.',
      why: `Un poisson de rivière nage face au courant pour garder sa place sans être emporté : c’est la rhéotaxie. Au courant fort (${STRONG_CURRENT_CM} cm par seconde), les danios gagnent un peu vers l’amont et se massent de ce côté du bac (approximation de jeu).`,
      hint: 'Le même bouton change la force du courant à chaque clic ; regardez de quel côté du bac se tiennent les poissons.',
      condition: { kind: 'current-at-least', level: 'fort' },
    },
    {
      id: 'food',
      title: 'Nourrir dans le courant',
      action:
        'Le courant réglé à fort, bouton « Nourrir » ou touche G, en amont du bac : regardez les granulés dériver vers l’aval en coulant. Un repas donné plus tôt dans la séance coche déjà la consigne.',
      why: 'Le courant emporte ce qui flotte ou coule : les granulés finissent leur chute plus loin, vers l’aval, où ils se posent. En rivière, les poissons attendent face au courant ce qu’il leur apporte (approximation de jeu pour la dérive).',
      hint: 'Un seul clic sur « Nourrir » suffit ; suivez des yeux les granulés.',
      condition: { kind: 'fed' },
    },
  ],
  conclusion:
    'Dans une rivière, l’eau ne s’arrête jamais : les poissons qui y vivent remontent le courant et se tiennent en amont pour garder leur place, et le courant leur apporte leur nourriture. Un poisson d’eau calme, lui, se laisserait emporter.',
};
