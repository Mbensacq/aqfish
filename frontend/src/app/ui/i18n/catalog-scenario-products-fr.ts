import { CARBON_HALF_LIFE_HOURS } from '../../sim/classroom-scenario-carbon';
import {
  PH_DOSES_MAX_PER_DAY,
  PH_DOSES_START,
  PH_DOSES_TARGET,
  PH_DOSES_WAIT_HOURS,
} from '../../sim/classroom-scenario-ph-doses';
import {
  SHRIMP_CLUTCH_DAYS,
  SHRIMP_COLONY_PLANTS,
  SHRIMP_COLONY_START,
  SHRIMP_COLONY_TARGET,
} from '../../sim/classroom-scenario-shrimp-colony';
import {
  FLEE_MAX_SECONDS,
  FLEE_MIN_SECONDS,
  TAP_STRESS_COUNT,
  TAP_STRESS_WINDOW,
} from '../../sim/glass-tap';
import { MAX_CLUTCH, MIN_CLUTCH } from '../../sim/shrimp-colony';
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
  'scenario.condition.glassTapStressAtMost': `Vitre : au moins un tapotement, jamais plus de {count} en ${TAP_STRESS_WINDOW} secondes`,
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
  'scenario.vitreTapotee.title': 'Ne tapez pas sur la vitre',
  'scenario.vitreTapotee.goal':
    'Observer les poissons sans les déranger : comprendre qu’un coup sur la vitre les effraie, et que des coups répétés les stressent.',
  'scenario.vitreTapotee.conclusion':
    'Un aquarium s’observe sans y toucher : un coup sur la vitre effraie les poissons, des coups répétés les stressent et les affaiblissent. Pour les voir de près, on s’approche doucement et on attend qu’ils viennent.',
  'scenario.vitreTapotee.observe.title': 'Observer le banc au repas',
  'scenario.vitreTapotee.observe.action':
    'Bouton « Nourrir », une fois : regardez les néons monter manger, puis nager ensemble, sans hâte.',
  'scenario.vitreTapotee.observe.why':
    'Un banc détendu nage groupé, à vitesse tranquille : c’est l’allure à retenir avant tout geste (approximation de jeu).',
  'scenario.vitreTapotee.tap.title': 'Un seul tapotement, pour voir',
  'scenario.vitreTapotee.tap.action':
    'Vue « Face », puis un seul clic sur la vitre, sous la surface de l’eau, près du banc : regardez les néons.',
  'scenario.vitreTapotee.tap.why': `Les poissons proches sursautent et fuient la vitre pendant ${FLEE_MIN_SECONDS} à ${FLEE_MAX_SECONDS} secondes ; les néons, craintifs, plus que les gouramis, plus curieux (approximation de jeu).`,
  'scenario.vitreTapotee.calm.title': 'Laisser le banc tranquille',
  'scenario.vitreTapotee.calm.action':
    'Ne touchez plus la vitre et laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu.',
  'scenario.vitreTapotee.calm.why':
    'La fuite est courte : le banc reprend sa nage de lui-même. Un poisson qu’on laisse en paix n’a besoin de rien d’autre.',
  'scenario.vitreTapotee.health.title': 'Vérifier : la santé épargnée',
  'scenario.vitreTapotee.health.action': 'Regardez « Santé » sous le bac : elle n’a pas baissé.',
  'scenario.vitreTapotee.health.why': `Plus de ${TAP_STRESS_COUNT} tapotements en ${TAP_STRESS_WINDOW} secondes stressent les poissons : leur santé baisse tant que les coups continuent (approximation de jeu).`,
  'scenario.condition.shrimpCountAtLeast': 'Crevettes de la colonie : au moins {count}',
  'scenario.colonieCrevettes.title': 'La colonie de crevettes cerises',
  'scenario.colonieCrevettes.goal':
    'Comprendre ce qu’il faut à une colonie de crevettes cerises pour s’installer : des plantes, de la nourriture, et de la patience.',
  'scenario.colonieCrevettes.conclusion':
    'Une colonie de crevettes cerises s’installe seule si on lui donne des plantes, un repas par jour et une eau bonne : les femelles pondent couvée après couvée, et la place du bac fixe la limite.',
  'scenario.colonieCrevettes.shelter.title': 'Planter des abris',
  'scenario.colonieCrevettes.shelter.action': `Réglages, Décor : « Éditer le décor », puis posez au moins ${SHRIMP_COLONY_PLANTS} plantes.`,
  'scenario.colonieCrevettes.shelter.why':
    'Les crevettes broutent le fin dépôt qui couvre les feuilles, et les jeunes, minuscules, se cachent dans le feuillage : dans un bac avec des poissons, c’est ce qui les sauve (refuge des jeunes, approximation de jeu).',
  'scenario.colonieCrevettes.feed.title': 'Nourrir les crevettes',
  'scenario.colonieCrevettes.feed.action':
    'Bouton « Nourrir » ou touche G : les crevettes viennent picorer les granulés au fond.',
  'scenario.colonieCrevettes.feed.why':
    'Une femelle affamée ne pond pas : il lui faut avoir mangé peu avant la fin de la couvée (approximation de jeu).',
  'scenario.colonieCrevettes.hatch.title': 'Attendre la première couvée',
  'scenario.colonieCrevettes.hatch.action': `Laissez tourner le bac (vitesse ×4) : à la fin du jour de jeu, comptez les crevettes, il y en a plus de ${SHRIMP_COLONY_START}.`,
  'scenario.colonieCrevettes.hatch.why': `Toutes les couvées, soit ${SHRIMP_CLUTCH_DAYS} jour de jeu, chaque femelle adulte, nourrie, en bonne santé et dans une eau bonne fait éclore de ${MIN_CLUTCH} à ${MAX_CLUTCH} jeunes, de petites crevettes pâles posées au fond. En vrai, une femelle porte ses œufs environ un mois, et une couvée compte 20 à 30 jeunes (approximation de jeu).`,
  'scenario.colonieCrevettes.count.title': `Voir la colonie atteindre ${SHRIMP_COLONY_TARGET} crevettes`,
  'scenario.colonieCrevettes.count.action': `Nourrissez une fois par jour de jeu et laissez tourner : la colonie grandit couvée après couvée, jusqu’à ${SHRIMP_COLONY_TARGET} crevettes au moins.`,
  'scenario.colonieCrevettes.count.why':
    'Sans nourriture, aucune femelle ne pond et la colonie stagne ; nourries chaque jour, elles pondent à chaque couvée. La place du bac finit par limiter la colonie : elle se règle d’elle-même (approximation de jeu).',
} as const;
