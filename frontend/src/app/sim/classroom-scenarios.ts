import { NITROGEN_CYCLE_SCENARIO, type ClassroomScenario } from './classroom-scenario';
import { WATER_TEMPERATURES } from './water';

/**
 * Scénarios guidés proposés à la classe (#1117, #1118, ADR 0214), en données : bac de départ,
 * consignes et texte de fin. Chaque affirmation cite sa source (`docs/ECOSYSTEME.md`,
 * `docs/SOINS.md`) ou porte la mention « approximation de jeu ». Aucune consigne ne porte sur
 * une grandeur que la simulation ne calcule pas : l'oxygène dissous n'est pas modélisé, « Trop de
 * poissons » s'en tient donc à l'ammoniaque.
 */

/** Effectifs de départ de « Trop de poissons » : 50 animaux, au-delà de la capacité du bac. */
export const OVERSTOCK_POPULATION = [
  { species: 'guppy', count: 20 },
  { species: 'neon', count: 20 },
  { species: 'corydora', count: 10 },
] as const;

/**
 * Effectif à ne pas dépasser après le retrait : celui du bac tropical par défaut, sous sa
 * capacité (`sim/tank-capacity.ts`).
 */
export const OVERSTOCK_MAX_ANIMALS = 24;

/**
 * Seuil d'observation de l'ammoniaque du bac surpeuplé, en mg/L. **Approximation de jeu** : filtre
 * mûr, nourri une fois par jour de jeu, le bac de 50 animaux le dépasse dès le deuxième jour
 * (0,5 mg/L environ), celui de 24 animaux plafonne vers 0,2 mg/L (testé).
 */
export const OVERSTOCK_AMMONIA = 0.4;

/** « Trop de poissons » (`docs/ECOSYSTEME.md` § 2 et scénario S7 ; `docs/SOINS.md` § 2). */
export const OVERSTOCK_SCENARIO: ClassroomScenario = {
  id: 'trop-de-poissons',
  title: 'Trop de poissons',
  start: { environment: 'tropical', newFilter: false, population: OVERSTOCK_POPULATION },
  steps: [
    {
      id: 'feed',
      title: 'Nourrir',
      action: 'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
      why: 'La pollution suit ce qu’on donne à manger : plus de poissons, plus de nourriture, donc plus d’ammoniaque (Global Seafood Alliance).',
      condition: { kind: 'fed' },
    },
    {
      id: 'ammonia',
      title: 'Observer la montée de l’ammoniaque',
      action:
        'Laissez tourner le bac (vitesse ×4), en nourrissant chaque jour ; suivez la courbe NH₃/NH₄⁺.',
      why: 'Cinquante animaux dépassent la capacité de ce bac : son filtre, pourtant mûr, n’élimine plus toute l’ammoniaque. Avec 24 animaux, elle reste sous ce seuil. Seuil d’observation : approximation de jeu.',
      condition: { kind: 'compound-at-least', compound: 'ammonia', mgPerLiter: OVERSTOCK_AMMONIA },
    },
    {
      id: 'test-water',
      title: 'Mesurer l’eau',
      action:
        'Notez les valeurs des jauges, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'Un test montre le problème avant que les poissons en souffrent.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'remove',
      title: 'Retirer des animaux',
      action: `Réglages, Population : ${OVERSTOCK_MAX_ANIMALS} animaux au plus, toutes espèces comprises.`,
      why: 'Il faut de 1,5 à 2 L d’eau par cm de poisson tropical adulte (RSPCA) ; la capacité affichée dans Réglages, Population le calcule pour chaque espèce.',
      condition: { kind: 'animals-at-most', count: OVERSTOCK_MAX_ANIMALS },
    },
    {
      id: 'change-water',
      title: 'Changer une partie de l’eau',
      action: 'Réglages, Eau et matériel : « Changer l’eau ».',
      why: 'Moins de poissons produisent moins de déchets ; changer une partie de l’eau retire tout de suite une partie de l’ammoniaque déjà là (UF/IFAS).',
      condition: { kind: 'maintenance-done', task: 'waterChange' },
    },
  ],
  conclusion:
    'Un bac surpeuplé se pollue plus vite que son filtre ne le nettoie. Des poissons moins nombreux, nourris raisonnablement, et des changements d’eau réguliers gardent l’eau saine.',
};

/**
 * Consigne du chauffage qui figure la panne, en °C : la plus basse permise, comme une pièce
 * froide. **Approximation de jeu** : le jeu n'a pas de température de pièce pour le bac tropical.
 */
export const HEATER_FAILURE = 16;

/** Animaux de départ de « La panne de chauffage » : des poissons qui attrapent les points blancs. */
export const HEATER_FAILURE_POPULATION = [
  { species: 'neon', count: 8 },
  { species: 'guppy', count: 4 },
] as const;

/** Température de l'eau au départ, en °C : la panne date de la nuit (approximation de jeu). */
export const NIGHT_TEMPERATURE = 20;

/** Température à atteindre pendant la panne, en °C (approximation de jeu). */
export const COLD_WATER = 18;

/** Consigne à rétablir : la température du bac tropical (`WATER_TEMPERATURES`). */
export const HEATER_REPAIRED = WATER_TEMPERATURES.tropical;

/** Température de l'eau revenue, en °C : à 1 °C de la consigne (approximation de jeu). */
export const WARM_AGAIN = HEATER_REPAIRED - 1;

/** « La panne de chauffage » (`sim/disease.ts` ; `docs/SOINS.md` § 5.1). */
export const HEATER_FAILURE_SCENARIO: ClassroomScenario = {
  id: 'panne-chauffage',
  title: 'La panne de chauffage',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: HEATER_FAILURE_POPULATION,
    heater: HEATER_FAILURE,
    temperature: NIGHT_TEMPERATURE,
  },
  steps: [
    {
      id: 'cooling',
      title: 'Observer la baisse de température',
      action: `Laissez tourner le bac (vitesse ×4) ; suivez la température de l’eau jusqu’à ${COLD_WATER} °C.`,
      why: `Le chauffage est tombé en panne cette nuit : l’eau, déjà à ${NIGHT_TEMPERATURE} °C, descend vers la température de la pièce (${HEATER_FAILURE} °C, approximation de jeu), loin des ${HEATER_REPAIRED} °C où vivent les néons et les guppys.`,
      condition: { kind: 'temperature-at-most', celsius: COLD_WATER },
    },
    {
      id: 'test-water',
      title: 'Mesurer l’eau',
      action: 'Notez la température, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'Le test confirme ce que montre le thermomètre : l’eau est trop froide pour ces poissons.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'spots',
      title: 'Repérer les points blancs',
      action:
        'Regardez les poissons de près : des points blancs apparaissent sur la peau et les nageoires.',
      why: 'Un brusque changement de température stresse les poissons, et le parasite des points blancs en profite (approximation de jeu). Sans traitement, il peut tuer beaucoup de poissons d’un coup (Merck).',
      condition: { kind: 'ich-visible-at-least', count: 1 },
    },
    {
      id: 'heater',
      title: 'Réparer le chauffage',
      action: `Réglages, Eau et matériel : remettez le chauffage à ${HEATER_REPAIRED} °C.`,
      why: 'Un chauffage à thermostat garde l’eau à la température de l’espèce, quelle que soit celle de la pièce.',
      condition: { kind: 'heater-at-least', celsius: HEATER_REPAIRED },
    },
    {
      id: 'warm',
      title: 'Laisser l’eau se réchauffer',
      action: `Suivez la température : l’eau remonte doucement jusqu’à ${WARM_AGAIN} °C au moins.`,
      why: 'Au chaud, le parasite boucle son cycle plus vite : un traitement répété en vient à bout plus tôt (aquariumscience.org, source secondaire). La chaleur seule ne guérit pas.',
      condition: { kind: 'temperature-at-least', celsius: WARM_AGAIN },
    },
  ],
  conclusion:
    'Une panne de chauffage refroidit l’eau en quelques heures et affaiblit les poissons tropicaux. Contre les points blancs : remonter la température, puis traiter plusieurs jours de suite (Réglages, Soins et produits).',
};

/** Scénarios proposés, dans l'ordre d'affichage. */
export const CLASSROOM_SCENARIOS: readonly ClassroomScenario[] = [
  NITROGEN_CYCLE_SCENARIO,
  OVERSTOCK_SCENARIO,
  HEATER_FAILURE_SCENARIO,
];

/** Scénario d'identifiant `id`, `undefined` s'il n'existe pas. */
export function classroomScenarioById(id: string): ClassroomScenario | undefined {
  return CLASSROOM_SCENARIOS.find((scenario) => scenario.id === id);
}
