import { BACTERIA_STARTER_SECONDS, STARTER_FILTER_GAIN } from './bacteria-starter';
import type { ClassroomScenario } from './classroom-scenario';
import { DEFAULT_DAY_LENGTH_SECONDS } from './daylight';
import { FILTER_MATURATION_DAYS, NEW_TANK_FILTER } from './filter-maturation';
import { frenchNumber } from './species-sheet';

/**
 * Scénario « Un coup de pouce aux bactéries » (#1172, ADR 0214, lot 17) : l'amorce de bactéries
 * nitrifiantes (`sim/bacteria-starter.ts`, #529) versée dans un bac neuf. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend. Le bac de départ accepte la dose (`doseBacteriaStarterInPlace` : filtre
 * pas encore mûr, aucune réserve au-dessus de `BACTERIA_STARTER_REDOSE_AT`), vérifié par les tests.
 */

/** Animaux de départ : un petit banc de néons, nourri chaque jour de jeu. */
export const STARTER_POPULATION = [{ species: 'neon', count: 6 }] as const;

/**
 * Maturité du filtre à atteindre, dans ]0, 1[ : 30 %. **Approximation de jeu** : amorce versée
 * dans la première journée, le filtre y arrive avant la fin de la séance (moins de quatre jours
 * de jeu) ; sans amorce, il n'atteint qu'environ 8 % (testé).
 */
export const STARTER_TARGET_MATURITY = 0.3;

/**
 * Seuil d'observation de l'ammoniaque, en mg/L, sous le seuil « à surveiller » de la jauge (1 mg/L,
 * `COMPOUND_THRESHOLDS`). **Approximation de jeu** : le dernier jour de la séance (quatrième jour
 * de jeu), après le repas, l'ammoniaque d'un bac sans amorce le dépasse (0,22 mg/L environ) ;
 * amorce versée dans la première journée, elle reste en dessous (0,17 à 0,19 mg/L, testé).
 */
export const STARTER_AMMONIA_OBSERVATION = 0.2;

/** Points de maturité gagnés par jour de jeu grâce à une dose, arrondis (7 environ). */
export const STARTER_POINTS_PER_DAY = Math.round(
  (STARTER_FILTER_GAIN * 100 * DEFAULT_DAY_LENGTH_SECONDS) / BACTERIA_STARTER_SECONDS,
);

/** Durée de consommation d'une dose, en jours de jeu (7). */
export const STARTER_DAYS = BACTERIA_STARTER_SECONDS / DEFAULT_DAY_LENGTH_SECONDS;

/**
 * « Un coup de pouce aux bactéries » (`docs/SOINS.md` § 1.1 et § 2, « Cyclage » ;
 * `docs/ECOSYSTEME.md` § 4). Bac tropical neuf, filtre neuf, six néons. On teste l'eau, on verse
 * l'amorce (la consigne se valide sur la réserve d'amorce présente dans l'eau, pas sur le temps),
 * on nourrit, puis le filtre mûrit jusqu'à 30 %. Sans amorce, la maturité cible n'est pas atteinte
 * dans la séance et l'ammoniaque dépasse le seuil d'observation (testé à gros pas).
 */
export const BACTERIA_STARTER_SCENARIO: ClassroomScenario = {
  id: 'amorce-bacteries',
  title: 'Un coup de pouce aux bactéries',
  level: 'decouverte',
  durationMinutes: 20,
  goal: 'Comprendre à quoi sert une amorce de bactéries dans un bac neuf : elle fait mûrir le filtre plus vite, sans nettoyer l’eau tout de suite.',
  start: { environment: 'tropical', newFilter: true, population: STARTER_POPULATION },
  steps: [
    {
      id: 'test',
      title: 'Tester l’eau du bac neuf',
      action:
        'Lisez la jauge NH₃/NH₄⁺, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Le bac et son filtre sont neufs : le filtre n’a que ${Math.round(NEW_TANK_FILTER * 100)} % des bactéries d’un filtre mûr (approximation de jeu). Seul, il lui faut 6 à 8 semaines pour éliminer l’ammoniaque des poissons (UF/IFAS) ; dans le jeu, ${FILTER_MATURATION_DAYS / 7} semaines de jeu.`,
      hint: 'Lisez la jauge d’ammoniaque, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'dose',
      title: 'Verser l’amorce',
      action: 'Réglages, Soins et produits : « Bactéries », une dose.',
      why: `Une amorce apporte des bactéries nitrifiantes vivantes. Elle n’a aucun effet immédiat sur l’eau : elle fait mûrir le filtre pendant ${STARTER_DAYS} jours de jeu (étiquette Stability, source secondaire). Une deuxième dose est refusée tant que la première agit : en verser plus n’accélère rien (approximation de jeu).`,
      hint: 'Le produit « Bactéries » est dans Réglages, partie Soins et produits : une seule dose suffit.',
      condition: { kind: 'bacteria-starter-active' },
    },
    {
      id: 'feed',
      title: 'Nourrir',
      action: 'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
      why: 'Les poissons nourris produisent l’ammoniaque que les bactéries du filtre transforment. Dans un vrai bac, elles en ont besoin pour se multiplier ; le jeu ne le simule pas (approximation de jeu).',
      hint: 'Un clic sur « Nourrir » ou la touche G : il faut au moins un poisson dans le bac.',
      condition: { kind: 'fed' },
    },
    {
      id: 'maturity',
      title: 'Suivre les bactéries du filtre',
      action: `Laissez tourner le bac (vitesse ×4), en nourrissant chaque jour : la consigne se coche quand le filtre a ${Math.round(STARTER_TARGET_MATURITY * 100)} % de ses bactéries.`,
      why: `Avec l’amorce, le filtre gagne environ ${STARTER_POINTS_PER_DAY} points par jour de jeu. Sans elle, il n’atteindrait qu’environ 8 % à la fin de la séance, et le dernier jour l’ammoniaque dépasserait ${frenchNumber(STARTER_AMMONIA_OBSERVATION)} mg/L (approximation de jeu).`,
      hint: 'Le filtre mûrit sur plusieurs jours de jeu : accélérez le temps et nourrissez chaque jour.',
      condition: { kind: 'filter-maturity-at-least', maturity: STARTER_TARGET_MATURITY },
    },
  ],
  conclusion:
    'Une amorce de bactéries ne nettoie pas l’eau : elle aide le filtre à mûrir plus vite. Son efficacité réelle varie selon les produits (non vérifiée de façon indépendante) : on continue à tester l’eau et on ajoute les poissons peu à peu.',
};
