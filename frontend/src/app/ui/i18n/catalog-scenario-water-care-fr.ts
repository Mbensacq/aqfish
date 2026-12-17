import { TAP_WATER_HARMFUL } from '../../sim/classroom-scenario-tap-water';
import { frenchNumber } from '../../sim/species-sheet';

/**
 * Textes des scénarios de l'épopée « Classe : l'eau et les soins, suite » (v1.57, #1242,
 * ADR 0214), en français : ceux de la simulation (vérifié par `scenario-texts.spec.ts`). Les
 * indices sont dans `catalog-scenario-hints-fr.ts`.
 */
export const SCENARIO_WATER_CARE_FR = {
  'scenario.condition.chlorineAtMost': 'Chlore : au plus {value} mg/L',
  'scenario.eauRobinet.title': 'L’eau du robinet',
  'scenario.eauRobinet.goal':
    'Comprendre que l’eau du robinet n’est pas prête pour les poissons : son chlore se neutralise au conditionneur, à chaque changement d’eau.',
  'scenario.eauRobinet.conclusion':
    'L’eau du robinet est faite pour nous, pas pour les poissons : son chlore les gêne. Un conditionneur la rend sûre, et il se verse à chaque changement d’eau, avant que l’eau neuve n’entre dans le bac.',
  'scenario.eauRobinet.test.title': 'Lire le tableau de bord et tester l’eau',
  'scenario.eauRobinet.test.action':
    'Regardez le tableau de bord : une alerte « Chlore dans l’eau ». Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.eauRobinet.test.why': `On vient de changer l’eau avec l’eau du robinet, sans la traiter. Le chlore qui la rend potable gêne les poissons dès ${frenchNumber(TAP_WATER_HARMFUL)} mg/L (Merck). Le test de l’eau ne le mesure pas : ammoniaque et nitrites peuvent sembler bons (approximation de jeu).`,
  'scenario.eauRobinet.dose.title': 'Verser le conditionneur',
  'scenario.eauRobinet.dose.action':
    'Réglages, Soins et produits : « Déchlorer » (ou « Liant »). Le chlore disparaît tout de suite.',
  'scenario.eauRobinet.dose.why':
    'Le conditionneur au thiosulfate neutralise le chlore aussitôt (Merck). Changer l’eau ne suffit pas : l’eau neuve, elle aussi, sort du robinet avec son chlore.',
  'scenario.eauRobinet.change.title': 'Changer l’eau, traitée cette fois',
  'scenario.eauRobinet.change.action':
    'Désactivez « Robinet » (eau non traitée) dans Réglages, Soins et produits, puis Réglages, Eau et matériel : « Changer l’eau ».',
  'scenario.eauRobinet.change.why':
    'Dans un vrai bac, on verse le conditionneur dans le seau d’eau neuve avant de la mettre dans l’aquarium : les poissons ne rencontrent jamais le chlore.',
  'scenario.eauRobinet.check.title': 'Vérifier qu’il n’y a plus de chlore',
  'scenario.eauRobinet.check.action':
    'Regardez le tableau de bord : plus d’alerte « Chlore dans l’eau ». S’il en reste, versez de nouveau le conditionneur.',
  'scenario.eauRobinet.check.why':
    'Chaque changement d’eau à l’eau non traitée ramène du chlore : il faut traiter l’eau à chaque fois, pas une seule fois pour toutes.',
} as const;
