import { CARBON_HALF_LIFE_HOURS } from '../../sim/classroom-scenario-carbon';
import { frenchNumber } from '../../sim/species-sheet';
import { WATER_TEMPERATURES } from '../../sim/water';

/**
 * Textes des scénarios de l'épopée « Classe : produits et gestes » (v1.58, #1259, ADR 0214), en
 * français : ceux de la simulation (vérifié par `scenario-texts.spec.ts`). Les indices sont dans
 * `catalog-scenario-hints-fr.ts`.
 */
export const SCENARIO_PRODUCTS_FR = {
  'scenario.condition.carbonAbsent': 'Charbon actif : retiré du filtre',
  'scenario.charbonMedicament.title': 'Le charbon qui avale le médicament',
  'scenario.charbonMedicament.goal':
    'Comprendre pourquoi un traitement n’agit pas avec du charbon actif dans le filtre, et le retirer avant de soigner.',
  'scenario.charbonMedicament.conclusion':
    'Le charbon actif retire le médicament de l’eau : un traitement donné avec lui ne sert à rien. On le retire pendant tout le traitement, puis on traite jusqu’au bout. Après la guérison, on peut le remettre pour retirer les restes du médicament (PubMed 18817004).',
  'scenario.charbonMedicament.spots.title': 'Repérer le malade',
  'scenario.charbonMedicament.spots.action':
    'Laissez tourner le bac (vitesse ×4) et regardez les poissons de près : des points blancs apparaissent.',
  'scenario.charbonMedicament.spots.why':
    'Ce sont des parasites (Ichthyophthirius), contagieux : il faut traiter tôt (Merck).',
  'scenario.charbonMedicament.dose.title': 'Essayer le médicament',
  'scenario.charbonMedicament.dose.action':
    'Réglages, Soins et produits : « Médicament », une dose ; puis lisez l’alerte du tableau de bord.',
  'scenario.charbonMedicament.dose.why': `Le filtre contient du charbon actif : il retire le médicament de l’eau. Avec lui, la dose perd la moitié de sa force toutes les ${frenchNumber(CARBON_HALF_LIFE_HOURS)} heures de jeu, au lieu d’un jour : la cure s’arrête avant d’avoir agi (approximation de jeu).`,
  'scenario.charbonMedicament.carbon.title': 'Retirer le charbon',
  'scenario.charbonMedicament.carbon.action':
    'Réglages, Soins et produits : cliquez sur « Charbon » pour le retirer du filtre (le bouton n’est plus enfoncé).',
  'scenario.charbonMedicament.carbon.why':
    'Le charbon actif est à retirer pendant tout traitement (docs/SOINS.md ; chez des axolotls, un médicament a été retiré de l’eau en 30 minutes par des filtres à charbon, PubMed 18817004).',
  'scenario.charbonMedicament.treat.title': 'Traiter pour de bon',
  'scenario.charbonMedicament.treat.action':
    'Réglages, Soins et produits : « Médicament », une dose ; puis une autre tous les deux jours de jeu.',
  'scenario.charbonMedicament.treat.why':
    'Sans charbon, la dose agit plus de deux jours de jeu. Notice du produit : une dose les jours 1 et 3 (Sera).',
  'scenario.charbonMedicament.cured.title': 'Constater la guérison',
  'scenario.charbonMedicament.cured.action':
    'Laissez tourner le bac (vitesse ×4), en redosant le médicament : les points reculent, puis disparaissent.',
  'scenario.charbonMedicament.cured.why': `À ${WATER_TEMPERATURES.tropical} °C, il faut traiter au moins cinq cycles du parasite, un par jour (aquariumscience.org, source secondaire ; Texas A&M). Arrêter trop tôt, et la maladie reprend.`,
} as const;
