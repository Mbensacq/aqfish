import { NEST_ABANDON_CELSIUS, NEST_WARM_CELSIUS } from './bubble-nest';
import type { ClassroomScenario } from './classroom-scenario';
import { NEST_SAMPLE_CELSIUS } from './world-bubble-nest';

/**
 * Scénario « Le nid de bulles » (#1229, ADR 0214, épopée v1.56 « Classe : les maladies et leurs
 * erreurs ») : le mâle adulte du gourami nain souffle un nid de bulles à la surface quand l'eau
 * est chaude et calme, qu'il est bien nourri et en bonne santé (`sim/bubble-nest.ts`, #907,
 * ADR 0199). Le scénario apprend à réunir ces conditions : chauffer, nourrir, laisser l'eau
 * calme. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de taille des
 * fichiers ; la liste des scénarios l'y reprend.
 */

/**
 * Animaux du bac de départ : un couple de gouramis nains, seuls (Seriously Fish : un couple
 * plutôt qu'un groupe). Le premier, d'identifiant pair, est le mâle bâtisseur (`isNestBuilder`).
 */
export const BUBBLE_NEST_POPULATION = [{ species: 'gourami', count: 2 }] as const;

/**
 * Consigne du chauffage à régler, en °C : l'eau chaude du gourami (`NEST_SAMPLE_CELSIUS`), au-dessus
 * du seuil du nid (`NEST_WARM_CELSIUS`). L'eau du bac de départ, à 24 °C sans chauffage réglé, est
 * juste assez chaude pour qu'il garde un nid, pas pour qu'il en commence un.
 */
export const BUBBLE_NEST_HEATER = NEST_SAMPLE_CELSIUS;

/** Température minimale de l'eau pour bâtir, en °C (affichée). */
export const BUBBLE_NEST_WARM = NEST_WARM_CELSIUS;

/** Température sous laquelle le mâle abandonne son nid, en °C (affichée). */
export const BUBBLE_NEST_COLD = NEST_ABANDON_CELSIUS;

/**
 * « Le nid de bulles » (gourami nain, ADR 0199). Bac tropical mûr à
 * 24 °C, sans chauffage réglé, un couple de gouramis nains. On teste l'eau (elle est un peu
 * fraîche), on règle le chauffage, on nourrit, puis on attend que le mâle achève son nid, le
 * courant coupé ou doux. Chauffer sans nourrir, nourrir sans chauffer ou mettre le courant fort
 * ne donnent aucun nid (testé à gros pas).
 */
export const BUBBLE_NEST_SCENARIO: ClassroomScenario = {
  id: 'nid-de-bulles',
  title: 'Le nid de bulles',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Réunir les conditions d’un comportement naturel : le gourami mâle ne bâtit son nid de bulles que dans une eau chaude et calme, bien nourri et en bonne santé.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: BUBBLE_NEST_POPULATION,
  },
  steps: [
    {
      id: 'test',
      title: 'Regarder la surface et tester l’eau',
      action:
        'Regardez la surface : aucun nid. Puis « Entretien » en bas : « Fait » sur « Test de l’eau », et lisez la température.',
      why: `Le gourami mâle souffle à la surface un radeau de bulles collées par sa salive, où la femelle pondra. Il ne le commence que dans une eau d’au moins ${BUBBLE_NEST_WARM} °C ; ici, l’eau est plus fraîche (approximation de jeu ; Seriously Fish : 26 à 28 °C).`,
      hint: 'Dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'heat',
      title: `Régler le chauffage à ${BUBBLE_NEST_HEATER} °C`,
      action: `Réglages, Eau et matériel : réglez le chauffage à ${BUBBLE_NEST_HEATER} °C. L’eau se réchauffe peu à peu.`,
      why: `Le gourami nain vient d’eaux chaudes, calmes et envahies de plantes d’Asie du Sud (Seriously Fish). Sous ${BUBBLE_NEST_COLD} °C, le mâle abandonne même un nid commencé (approximation de jeu).`,
      hint: 'Le chauffage se règle dans Réglages, partie Eau et matériel.',
      condition: { kind: 'heater-at-least', celsius: BUBBLE_NEST_HEATER },
    },
    {
      id: 'feed',
      title: 'Nourrir le couple',
      action:
        'Bouton « Nourrir » ou touche G : les gouramis mangent près de la surface. Un repas donné plus tôt dans la séance coche déjà la consigne.',
      why: 'Un mâle affamé ne bâtit pas : il faut qu’il soit bien nourri et en bonne santé. Chauffer sans nourrir ne donne aucun nid, nourrir sans chauffer non plus (approximation de jeu).',
      hint: 'Un seul clic sur « Nourrir » suffit ; regardez les gouramis monter manger.',
      condition: { kind: 'fed' },
    },
    {
      id: 'nest',
      title: 'Voir le nid de bulles achevé',
      action:
        'Laissez tourner le bac (vitesse ×4), le courant coupé ou doux : le mâle souffle ses bulles à la surface, puis garde son nid.',
      why: 'Dans la nature, le nid flotte dans une eau sans courant, souvent entre des plantes. Un courant fort le disperse : le mâle n’en bâtit pas. Il le garde et le défait quand les conditions se dégradent (approximation de jeu).',
      hint: 'Accélérez le temps et regardez la surface au-dessus du mâle. Ne mettez pas le courant fort.',
      condition: { kind: 'bubble-nest-at-least', phase: 'acheve' },
    },
  ],
  conclusion:
    'Un comportement naturel demande ses conditions : de l’eau chaude, une eau calme et un animal bien nourri. Il suffit qu’une seule manque pour que le gourami ne bâtisse pas son nid.',
};
