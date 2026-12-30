import type { ClassroomScenario } from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { frenchNumber } from './species-sheet';
import { WATER_TEMPERATURES } from './water';
import { CARBON_MEDICATION_HALF_LIFE } from './water-carbon';

/**
 * Scénario « Le charbon qui avale le médicament » (#1259, ADR 0214, épopée v1.58 « Classe :
 * produits et gestes ») : le charbon actif du filtre (`sim/water-carbon.ts`, #531, ADR 0122)
 * adsorbe le médicament, dont la demi-vie tombe d'un jour de jeu à `CARBON_MEDICATION_HALF_LIFE`
 * secondes. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de taille des
 * fichiers ; la liste des scénarios l'y reprend.
 */

/** Animaux de départ : guppys et néons, qui attrapent les points blancs. */
export const CARBON_POPULATION = [
  { species: 'guppy', count: 6 },
  { species: 'neon', count: 6 },
] as const;

/** Poissons porteurs des points blancs au départ, encore sans signe (incubation). */
export const CARBON_CARRIERS = 1;

/** Heures de jeu par jour de jeu (horloge du bac). */
const HOURS_PER_DAY = 24;

/**
 * Demi-vie du médicament avec du charbon, en heures de jeu (`CARBON_MEDICATION_HALF_LIFE`,
 * approximation de jeu), affichée : 2,4 h, au lieu d'un jour sans charbon.
 */
export const CARBON_HALF_LIFE_HOURS =
  (CARBON_MEDICATION_HALF_LIFE * HOURS_PER_DAY) / DEFAULT_DAY_LENGTH_SECONDS;

/**
 * « Le charbon qui avale le médicament » (`docs/SOINS.md`, ligne « Charbon actif » et § 6 :
 * à retirer pendant tout traitement ; PubMed 18817004). Bac tropical mûr, guppys et néons, un
 * porteur des points blancs sans signe, du charbon actif dans le filtre. On repère les points,
 * on essaie une dose et l'on voit l'alerte « Charbon actif pendant un traitement » : la dose fond
 * en quelques heures de jeu. On retire le charbon, on traite pour de bon, jusqu'à la guérison.
 * Traiter sans retirer le charbon, même en redosant chaque jour, ne coche pas la consigne du
 * charbon : le scénario ne se termine pas (testé).
 */
export const CARBON_SCENARIO: ClassroomScenario = {
  id: 'charbon-medicament',
  title: 'Le charbon qui avale le médicament',
  level: 'intermediaire',
  durationMinutes: 30,
  goal: 'Comprendre pourquoi un traitement n’agit pas avec du charbon actif dans le filtre, et le retirer avant de soigner.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: CARBON_POPULATION,
    ichInfected: CARBON_CARRIERS,
    carbon: true,
  },
  steps: [
    {
      id: 'spots',
      title: 'Repérer le malade',
      action:
        'Laissez tourner le bac (vitesse ×4) et regardez les poissons de près : des points blancs apparaissent.',
      why: 'Ce sont des parasites (Ichthyophthirius), contagieux : il faut traiter tôt (Merck).',
      hint: 'Les points blancs mettent quelques minutes de jeu à se voir : accélérez le temps et approchez la caméra des poissons.',
      condition: { kind: 'ich-visible-at-least', count: 1 },
    },
    {
      id: 'dose',
      title: 'Essayer le médicament',
      action:
        'Réglages, Soins et produits : « Médicament », une dose ; puis lisez l’alerte du tableau de bord.',
      why: `Le filtre contient du charbon actif : il retire le médicament de l’eau. Avec lui, la dose perd la moitié de sa force toutes les ${frenchNumber(CARBON_HALF_LIFE_HOURS)} heures de jeu, au lieu d’un jour : la cure s’arrête avant d’avoir agi (approximation de jeu).`,
      hint: 'Le « Médicament » est dans Réglages, partie Soins et produits ; l’alerte « Charbon actif pendant un traitement » s’affiche aussitôt.',
      condition: { kind: 'ich-treatment-active' },
    },
    {
      id: 'carbon',
      title: 'Retirer le charbon',
      action:
        'Réglages, Soins et produits : cliquez sur « Charbon » pour le retirer du filtre (le bouton n’est plus enfoncé).',
      why: 'Le charbon actif est à retirer pendant tout traitement (docs/SOINS.md ; chez des axolotls, un médicament a été retiré de l’eau en 30 minutes par des filtres à charbon, PubMed 18817004).',
      hint: 'Le bouton « Charbon » est dans Réglages, partie Soins et produits, à côté des boutons du pH.',
      condition: { kind: 'carbon-absent' },
    },
    {
      id: 'treat',
      title: 'Traiter pour de bon',
      action:
        'Réglages, Soins et produits : « Médicament », une dose ; puis une autre tous les deux jours de jeu.',
      why: 'Sans charbon, la dose agit plus de deux jours de jeu. Notice du produit : une dose les jours 1 et 3 (Sera).',
      hint: 'Si la consigne ne se coche pas, la dose d’essai est déjà épuisée : donnez-en une nouvelle.',
      condition: { kind: 'ich-treatment-active' },
    },
    {
      id: 'cured',
      title: 'Constater la guérison',
      action:
        'Laissez tourner le bac (vitesse ×4), en redosant le médicament : les points reculent, puis disparaissent.',
      why: `À ${WATER_TEMPERATURES.tropical} °C, il faut traiter au moins cinq cycles du parasite, un par jour (aquariumscience.org, source secondaire ; Texas A&M). Arrêter trop tôt, et la maladie reprend.`,
      hint: 'La cure dure plusieurs jours de jeu : accélérez le temps et redonnez une dose quand la précédente s’épuise.',
      condition: { kind: 'ich-infected-at-most', count: 0 },
    },
  ],
  conclusion:
    'Le charbon actif retire le médicament de l’eau : un traitement donné avec lui ne sert à rien. On le retire pendant tout le traitement, puis on traite jusqu’au bout. Après la guérison, on peut le remettre pour retirer les restes du médicament (PubMed 18817004).',
};
