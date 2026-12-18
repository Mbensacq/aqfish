import { CARBON_HALF_LIFE_HOURS } from '../../sim/classroom-scenario-carbon';
import {
  PH_DOSES_MAX_PER_DAY,
  PH_DOSES_START,
  PH_DOSES_TARGET,
  PH_DOSES_WAIT_HOURS,
} from '../../sim/classroom-scenario-ph-doses';
import { PH_REGULATOR_DOSES_PER_DAY, PH_REGULATOR_STEP } from '../../sim/ph-regulator';
import { frenchNumber } from '../../sim/species-sheet';
import { WATER_TEMPERATURES } from '../../sim/water';
import { SPECIES_PH } from '../../sim/water-ph';

/**
 * Textes des scénarios de l'épopée « Classe : produits et gestes » (v1.58, #1259, ADR 0214), en
 * français : ceux de la simulation (vérifié par `scenario-texts.spec.ts`). Les indices sont dans
 * `catalog-scenario-hints-fr.ts`.
 */
export const SCENARIO_PRODUCTS_FR = {
  'scenario.condition.carbonAbsent': 'Charbon actif : retiré du filtre',
  'scenario.condition.phRegulatorDosesAtMost':
    'Régulateur de pH : au moins une dose versée, au plus {count}',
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
  'scenario.phUneDose.title': 'Le pH, une dose à la fois',
  'scenario.phUneDose.goal':
    'Corriger un pH trop haut sans brusquer les poissons : une dose de régulateur, puis attendre avant la suivante.',
  'scenario.phUneDose.conclusion':
    'Un pH se corrige pas à pas : une dose, une attente, une mesure, puis la dose suivante. Le régulateur ne remplace pas les changements d’eau réguliers, qui gardent le pH stable.',
  'scenario.phUneDose.test.title': 'Mesurer le pH',
  'scenario.phUneDose.test.action':
    'Notez le pH (jauge pH), puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.phUneDose.test.why': `Le pH est à ${frenchNumber(PH_DOSES_START)}, au-dessus de l’idéal des néons (${frenchNumber(SPECIES_PH.neon.ideal.min)} à ${frenchNumber(PH_DOSES_TARGET)}, approximation de jeu) : on mesure toujours avant de corriger.`,
  'scenario.phUneDose.first.title': 'Verser une seule dose',
  'scenario.phUneDose.first.action': 'Réglages, Soins et produits : « pH − », une seule fois.',
  'scenario.phUneDose.first.why': `Une dose baisse le pH de ${frenchNumber(PH_REGULATOR_STEP)}, pas plus : un pH qui change brusquement fait du tort aux poissons (approximation de jeu).`,
  'scenario.phUneDose.second.title': 'Attendre, puis la seconde dose',
  'scenario.phUneDose.second.action': `Laissez tourner le bac (vitesse ×4) ${frenchNumber(PH_DOSES_WAIT_HOURS)} heures de jeu, puis « pH − » de nouveau, jusqu’à ${frenchNumber(PH_DOSES_TARGET)}.`,
  'scenario.phUneDose.second.why': `Le régulateur refuse une nouvelle dose avant ${frenchNumber(PH_DOSES_WAIT_HOURS)} heures de jeu : au plus ${PH_REGULATOR_DOSES_PER_DAY} doses par jour, soit ${frenchNumber(PH_DOSES_MAX_PER_DAY)} de pH (approximation de jeu).`,
  'scenario.phUneDose.check.title': 'Vérifier : deux doses ont suffi',
  'scenario.phUneDose.check.action': `Lisez la jauge pH : à ${frenchNumber(PH_DOSES_TARGET)}, elle est au vert, sans dose de plus.`,
  'scenario.phUneDose.check.why':
    'Deux petites doses, espacées, ont corrigé le pH sans à-coup. Une dose dans le mauvais sens (« pH + ») en aurait demandé d’autres.',
} as const;
