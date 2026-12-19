import type { ClassroomScenario } from './classroom-scenario';
import { FOOD_GROUND_SECONDS, FOOD_PER_DROP } from './food';

/**
 * Scénario « Les nettoyeurs du fond » (#1274, ADR 0214, épopée v1.59 « Classe : observer avant
 * d'agir ») : les charognards (`sim/scavenging.ts`, `SCAVENGERS` : crevette cerise et néritine)
 * mangent les granulés tombés au fond avant qu'ils pourrissent. Ils aident sans remplacer le
 * siphon ni la bonne ration : chacun mange **un** granulé quand il a faim, puis plus rien tant
 * qu'il est rassasié ; le reste pourrit en `FOOD_GROUND_SECONDS` (testé). « Trop à manger »
 * (#1178) porte sur la ration et le siphon : ici, le geste est l'ajout d'un animal. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1274) : un granulé posé disparaît de lui-même en pourrissant ; la
 * vérification du fond propre (`sludge-at-most`) ne distingue donc pas un granulé mangé d'un
 * granulé pourri. L'ordre des consignes porte la leçon : le fond n'est vérifié qu'après l'ajout
 * d'un nettoyeur et un nouveau repas, et sans nettoyeur le scénario ne se termine pas.
 */

/** Animaux de départ : huit néons, aucun nettoyeur du fond. */
export const SCAVENGERS_POPULATION = [{ species: 'neon', count: 8 }] as const;

/** Restes posés au fond au départ, en granulés (quatre dépôts de `FOOD_PER_DROP`). */
export const SCAVENGERS_START_LEFTOVERS = 4 * FOOD_PER_DROP;

/** Nettoyeurs à ajouter : un seul suffit à voir le geste. */
export const SCAVENGERS_WANTED = 1;

/** Durée de vie d'un granulé posé au fond avant de pourrir, en secondes de jeu (affichée). */
export const SCAVENGERS_ROT_SECONDS = FOOD_GROUND_SECONDS;

/**
 * « Les nettoyeurs du fond » (`docs/ECOSYSTEME.md` § 3.3, charognards ; ADR 0180). Bac tropical
 * mûr, huit néons, des restes posés au fond, aucun nettoyeur. On regarde les restes et on mesure
 * l'eau, on ajoute une crevette cerise ou une néritine, on redonne une petite ration, puis on
 * vérifie qu'il ne reste plus rien au fond. Siphonner à la place (le geste de « Trop à manger »)
 * ou ajouter un poisson qui n'est pas un charognard laisse la consigne d'ajout fausse : le
 * scénario ne se termine pas (testé).
 */
export const SCAVENGERS_SCENARIO: ClassroomScenario = {
  id: 'nettoyeurs-fond',
  title: 'Les nettoyeurs du fond',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Voir ce que font les nettoyeurs du fond, crevettes cerises et néritines : ils mangent les restes tombés, sans remplacer le siphon ni la bonne ration.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: SCAVENGERS_POPULATION,
    leftoverFood: SCAVENGERS_START_LEFTOVERS,
  },
  steps: [
    {
      id: 'look',
      title: 'Constater les restes',
      action:
        'Tournez la vue pour regarder le fond : des granulés y sont posés. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Trop de nourriture a été donnée : les néons ne cherchent que les granulés qui flottent ou qui coulent, et ceux tombés au fond restent là. Un granulé posé pourrit en ${SCAVENGERS_ROT_SECONDS} secondes de jeu et son azote passe dans l’eau en ammoniaque (approximation de jeu). On observe avant d’agir.`,
      hint: 'Faites tourner la vue vers le sol du bac, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'add',
      title: 'Ajouter un nettoyeur du fond',
      action:
        'Réglages, Population : ajoutez une crevette cerise ou une néritine, deux espèces de ce bac.',
      why: 'La crevette cerise et la néritine marchent sur le sol et mangent les granulés tombés, où qu’ils soient, sans les chercher en nageant : ce sont des charognards. Ce qu’elles mangent ne pourrit pas et rend deux fois moins d’ammoniaque (approximation de jeu).',
      hint: 'Dans Population, augmentez « Crevette cerise » ou « Néritine zèbre » d’un cran. Un néon ou un guppy de plus ne nettoie pas le fond.',
      condition: { kind: 'scavengers-at-least', count: SCAVENGERS_WANTED },
    },
    {
      id: 'feed',
      title: 'Redonner une petite ration',
      action: 'Bouton « Nourrir » ou touche G, un seul clic.',
      why: 'Une petite ration : les néons mangent ce qui flotte, le nettoyeur ce qui tombe. Rassasié, un nettoyeur ne mange plus avant d’avoir de nouveau faim : il ne vide pas le fond d’une grosse ration (approximation de jeu).',
      hint: 'Un seul clic sur « Nourrir » : pas plus.',
      condition: { kind: 'fed' },
    },
    {
      id: 'check',
      title: 'Vérifier : le fond est propre',
      action:
        'Regardez le nettoyeur picorer au fond ; la consigne se coche quand il n’y reste plus aucun granulé.',
      why: `Le nettoyeur mange un granulé tombé quand il a faim ; ceux qu’il laisse pourrissent en ${SCAVENGERS_ROT_SECONDS} secondes de jeu. Il aide, mais même une colonie ne remplace ni la petite ration ni le siphon : un nettoyeur mange un seul granulé par repas (approximation de jeu).`,
      hint: 'Laissez tourner le bac quelques instants et regardez le sol.',
      condition: { kind: 'sludge-at-most', count: 0 },
    },
  ],
  conclusion:
    'Les crevettes cerises et les néritines mangent les restes tombés au fond avant qu’ils pourrissent, un granulé par repas. Elles aident à garder le fond propre, mais la bonne ration reste le premier geste, et le siphon le second.',
};
