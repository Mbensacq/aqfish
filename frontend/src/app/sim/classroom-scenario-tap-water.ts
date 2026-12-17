import type { ClassroomScenario } from './classroom-scenario';
import { frenchNumber } from './species-sheet';
import { WATER_CHANGE_SHARE } from './water';
import { CHLORINE_HARMFUL, TAP_CHLORINE } from './water-conditioner';

/**
 * Scénario « L'eau du robinet » (#1242, ADR 0214, épopée v1.57 « Classe : l'eau et les soins,
 * suite ») : le chlore de l'eau neuve du robinet gêne les animaux tant que le conditionneur n'est
 * pas versé (`sim/water-conditioner.ts`, #530, ADR 0121). Le scénario apprend à traiter l'eau
 * avant de changer l'eau. À part de `sim/classroom-scenarios.ts`, qui approche de la limite de
 * taille des fichiers ; la liste des scénarios l'y reprend.
 */

/** Animaux du bac de départ : un banc de néons, comme les autres bacs tropicaux de la classe. */
export const TAP_WATER_POPULATION = [{ species: 'neon', count: 8 }] as const;

/**
 * Chlore du bac de départ, en mg/L : celui que laisse un changement d'eau de `WATER_CHANGE_SHARE`
 * à l'eau du robinet non traitée (`TAP_CHLORINE`) dans une eau sans chlore, soit 0,15 mg/L,
 * plusieurs fois le seuil de nocivité `CHLORINE_HARMFUL` (approximation de jeu).
 */
export const TAP_WATER_START_CHLORINE = WATER_CHANGE_SHARE * TAP_CHLORINE;

/** Seuil de nocivité du chlore, en mg/L (affiché ; Merck). */
export const TAP_WATER_HARMFUL = CHLORINE_HARMFUL;

/**
 * « L'eau du robinet » (#1242). Bac tropical mûr, huit néons, juste après un changement d'eau à
 * l'eau du robinet non traitée : du chlore dans l'eau, le réglage « Eau du robinet non traitée »
 * resté actif. On regarde le tableau de bord et on teste l'eau (le test ne mesure pas le chlore),
 * on verse le conditionneur, puis on change l'eau de nouveau, traitée cette fois. Changer l'eau
 * au lieu de verser le conditionneur, ou changer l'eau sans la traiter, laisse le chlore (testé).
 */
export const TAP_WATER_SCENARIO: ClassroomScenario = {
  id: 'eau-du-robinet',
  title: 'L’eau du robinet',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Comprendre que l’eau du robinet n’est pas prête pour les poissons : son chlore se neutralise au conditionneur, à chaque changement d’eau.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: TAP_WATER_POPULATION,
    chlorine: TAP_WATER_START_CHLORINE,
    untreatedTap: true,
  },
  steps: [
    {
      id: 'test',
      title: 'Lire le tableau de bord et tester l’eau',
      action:
        'Regardez le tableau de bord : une alerte « Chlore dans l’eau ». Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `On vient de changer l’eau avec l’eau du robinet, sans la traiter. Le chlore qui la rend potable gêne les poissons dès ${frenchNumber(TAP_WATER_HARMFUL)} mg/L (Merck). Le test de l’eau ne le mesure pas : ammoniaque et nitrites peuvent sembler bons (approximation de jeu).`,
      hint: 'L’alerte rouge est en bas, sous la santé des poissons ; le test se coche dans le panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'dose',
      title: 'Verser le conditionneur',
      action:
        'Réglages, Soins et produits : « Déchlorer » (ou « Liant »). Le chlore disparaît tout de suite.',
      why: 'Le conditionneur au thiosulfate neutralise le chlore aussitôt (Merck). Changer l’eau ne suffit pas : l’eau neuve, elle aussi, sort du robinet avec son chlore.',
      hint: 'Le conditionneur est dans Réglages, partie Soins et produits, à la ligne de l’eau du robinet.',
      condition: { kind: 'chlorine-at-most', mgPerLiter: 0 },
    },
    {
      id: 'change',
      title: 'Changer l’eau, traitée cette fois',
      action:
        'Désactivez « Robinet » (eau non traitée) dans Réglages, Soins et produits, puis Réglages, Eau et matériel : « Changer l’eau ».',
      why: 'Dans un vrai bac, on verse le conditionneur dans le seau d’eau neuve avant de la mettre dans l’aquarium : les poissons ne rencontrent jamais le chlore.',
      hint: 'Le bouton « Robinet » enfoncé signifie une eau non traitée : relâchez-le avant de changer l’eau.',
      condition: { kind: 'maintenance-done', task: 'waterChange' },
    },
    {
      id: 'check',
      title: 'Vérifier qu’il n’y a plus de chlore',
      action:
        'Regardez le tableau de bord : plus d’alerte « Chlore dans l’eau ». S’il en reste, versez de nouveau le conditionneur.',
      why: 'Chaque changement d’eau à l’eau non traitée ramène du chlore : il faut traiter l’eau à chaque fois, pas une seule fois pour toutes.',
      hint: 'Si l’alerte du chlore est revenue, l’eau versée n’était pas traitée.',
      condition: { kind: 'chlorine-at-most', mgPerLiter: 0 },
    },
  ],
  conclusion:
    'L’eau du robinet est faite pour nous, pas pour les poissons : son chlore les gêne. Un conditionneur la rend sûre, et il se verse à chaque changement d’eau, avant que l’eau neuve n’entre dans le bac.',
};
