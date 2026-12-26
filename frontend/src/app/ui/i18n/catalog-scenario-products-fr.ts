import {
  CRAMPED_ADULT_CM,
  CRAMPED_ADVISED_WIDTH_CM,
  CRAMPED_COUNT,
  CRAMPED_EXTRA_LITERS,
  CRAMPED_FIRST_LITERS,
  CRAMPED_NEED_LITERS,
  CRAMPED_START_LITERS,
} from '../../sim/classroom-scenario-cramped-goldfish';
import {
  DIET_DAYS,
  DIET_PREY_MEALS,
  DIET_RELIEF_PERCENT,
  DIET_TARGET_PERCENT,
  DIET_THRESHOLD_PERCENT,
} from '../../sim/classroom-scenario-diet';
import {
  WHO_EATS_FISH_START,
  WHO_EATS_PREY_START,
  WHO_EATS_SPECIES,
} from '../../sim/classroom-scenario-who-eats-whom';
import {
  LONELY_SCHOOL_MIN_GROUP,
  LONELY_SCHOOL_START,
} from '../../sim/classroom-scenario-lonely-school';
import {
  NITRATE_PLANTS_START_NITRATE,
  NITRATE_PLANTS_START_PERCENT,
  NITRATE_PLANTS_TARGET_NITRATE,
  NITRATE_PLANTS_TARGET_PERCENT,
  NITRATE_PLANTS_TO_ADD,
  NITRATE_PLANTS_UPTAKE,
  NITRATE_PLANTS_WAIT_DAYS,
  NITRATE_PLANTS_WATCH_PERCENT,
} from '../../sim/classroom-scenario-nitrate-plants';
import {
  HARD_WATER_COUNT,
  HARD_WATER_GH,
  HARD_WATER_KH,
  HARD_WATER_TAP_GH,
  hardWaterRangeFr,
} from '../../sim/classroom-scenario-hard-water';
import {
  WEEKEND_FEEDER_DAYS,
  WEEKEND_FEEDER_MAX_RATIONS,
  WEEKEND_FEEDER_OVERDOSE_DAYS,
  WEEKEND_FEEDER_OVERDOSE_RATIONS,
  WEEKEND_FEEDER_RESERVE,
} from '../../sim/classroom-scenario-weekend-feeder';
import { FEEDER_CAPACITY } from '../../sim/auto-feeder';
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
  SLUDGE_START_AMMONIA,
  SLUDGE_START_SPONGE,
  SLUDGE_TAP_LOSS_PERCENT,
  SLUDGE_TARGET_AMMONIA,
} from '../../sim/classroom-scenario-sludge';
import { SCAVENGERS_ROT_SECONDS } from '../../sim/classroom-scenario-scavengers';
import {
  GRAZER_FRAGILE_GROWTH,
  GRAZER_LAMP_MIN_HOURS,
  GRAZER_START_PERCENT,
  GRAZER_TARGET_PERCENT,
  GRAZER_WAIT_DAYS,
  GRAZER_WATCH_PERCENT,
} from '../../sim/classroom-scenario-grazer';
import {
  TAP_RINSE_ALERT_PERCENT,
  TAP_RINSE_CLEAN_PERCENT,
  TAP_RINSE_KEPT_PERCENT,
  TAP_RINSE_LOSS_PERCENT,
  TAP_RINSE_START_PERCENT,
  TAP_RINSE_WAIT_DAYS,
} from '../../sim/classroom-scenario-tap-rinse';
import {
  LAMP_ALGAE_FRAGILE_GROWTH,
  LAMP_ALGAE_LAMP_MIN_HOURS,
  LAMP_ALGAE_MAX_HOURS,
  LAMP_ALGAE_MIN_HOURS,
  LAMP_ALGAE_START_HOURS,
  LAMP_ALGAE_START_NITRATE,
  LAMP_ALGAE_START_PERCENT,
  LAMP_ALGAE_TARGET_PERCENT,
  LAMP_ALGAE_WAIT_DAYS,
  LAMP_ALGAE_WATCH_PERCENT,
} from '../../sim/classroom-scenario-lamp-algae';
import {
  CLOWN_PREFERRED,
  REEF_ANEMONES_CHANGE_PERCENT,
  REEF_ANEMONES_GUESTS,
  REEF_ANEMONES_MAX_NITRATE,
  REEF_ANEMONES_START_NITRATE,
  REEF_ANEMONES_TEMPERATURE,
} from '../../sim/classroom-scenario-reef-anemones';
import {
  NIGHT_PACE_PERCENT,
  NIGHT_REST_HEALTH_PERCENT,
} from '../../sim/classroom-scenario-night-rest';
import {
  TRANSFER_ARRIVAL_TEMPERATURE,
  TRANSFER_ARRIVAL_TEXT,
  TRANSFER_PH_DOSES,
  TRANSFER_PH_GAP,
  TRANSFER_START_TEXT,
  TRANSFER_TEMPERATURE_GAP,
  TRANSFER_WATCH_DAYS,
} from '../../sim/classroom-scenario-transfer';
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
  'scenario.condition.sludgeAtMost': 'Granulés déposés au fond : au plus {count}',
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
  'scenario.bacBouche.title': 'Le bac qui se bouche, le siphon qui sauve',
  'scenario.bacBouche.goal':
    'Apprendre l’ordre des deux gestes d’entretien : siphonner le fond d’abord, puis rincer l’éponge du filtre dans l’eau retirée.',
  'scenario.bacBouche.conclusion':
    'Le siphon d’abord, l’éponge ensuite : le siphon retire les dépôts avant qu’ils pourrissent et fournit l’eau du bac où rincer l’éponge sans tuer ses bactéries. Dans cet ordre, le filtre fait vite retomber l’ammoniaque.',
  'scenario.bacBouche.test.title': 'Mesurer l’eau',
  'scenario.bacBouche.test.action':
    'Lisez la jauge NH₃/NH₄⁺, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.bacBouche.test.why': `Des granulés se sont déposés au fond et l’éponge du filtre est encrassée à ${Math.round(SLUDGE_START_SPONGE * 100)} % (alerte « Filtre encrassé ») : l’ammoniaque approche ${frenchNumber(SLUDGE_START_AMMONIA)} mg/L, le seuil « à surveiller » de la jauge. On mesure avant d’agir, pour voir ensuite l’effet des gestes.`,
  'scenario.bacBouche.siphon.title': 'Siphonner le fond d’abord',
  'scenario.bacBouche.siphon.action':
    '« Entretien » en bas, puis « Entretenir le bac » ; à l’étape « Le siphon », promenez le tuyau sur les granulés du fond jusqu’au dernier.',
  'scenario.bacBouche.siphon.why':
    'Un granulé posé au fond pourrit en une demi-minute de jeu : tout son azote passe dans l’eau en ammoniaque (approximation de jeu). Le siphon l’aspire avant, et l’eau qu’il retire remplit le seau où l’on rincera l’éponge : c’est pour cela qu’il passe en premier.',
  'scenario.bacBouche.rinse.title': 'Rincer l’éponge dans l’eau siphonnée',
  'scenario.bacBouche.rinse.action':
    'Toujours dans « Entretenir le bac » : à l’étape « Le filtre », rincez l’éponge « Dans l’eau du bac ».',
  'scenario.bacBouche.rinse.why': `L’éponge rincée laisse de nouveau passer l’eau vers ses bactéries. On la rince dans l’eau retirée par le siphon, jamais au robinet : le chlore est un désinfectant qui tue aussi les bactéries du filtre. Dans le jeu, un rinçage au robinet en tue ${SLUDGE_TAP_LOSS_PERCENT} % (approximation de jeu).`,
  'scenario.bacBouche.check.title': 'Vérifier : l’ammoniaque retombe',
  'scenario.bacBouche.check.action': `Laissez tourner le bac (vitesse ×4), une petite ration par jour de jeu ; suivez la courbe NH₃/NH₄⁺ jusqu’à ${frenchNumber(SLUDGE_TARGET_AMMONIA)} mg/L au plus.`,
  'scenario.bacBouche.check.why':
    'Plus de dépôts qui pourrissent, une éponge propre aux bactéries intactes : le filtre élimine l’ammoniaque plus vite qu’elle n’arrive. Éponge rincée au robinet, le filtre affaibli n’y arrive pas dans le temps de la séance. Seuil d’observation : approximation de jeu.',
  'scenario.condition.scavengersAtLeast':
    'Nettoyeurs du fond (crevettes cerises, néritines) : au moins {count}',
  'scenario.nettoyeursFond.title': 'Les nettoyeurs du fond',
  'scenario.nettoyeursFond.goal':
    'Voir ce que font les nettoyeurs du fond, crevettes cerises et néritines : ils mangent les restes tombés, sans remplacer le siphon ni la bonne ration.',
  'scenario.nettoyeursFond.conclusion':
    'Les crevettes cerises et les néritines mangent les restes tombés au fond avant qu’ils pourrissent, un granulé par repas. Elles aident à garder le fond propre, mais la bonne ration reste le premier geste, et le siphon le second.',
  'scenario.nettoyeursFond.look.title': 'Constater les restes',
  'scenario.nettoyeursFond.look.action':
    'Tournez la vue pour regarder le fond : des granulés y sont posés. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.nettoyeursFond.look.why': `Trop de nourriture a été donnée : les néons ne cherchent que les granulés qui flottent ou qui coulent, et ceux tombés au fond restent là. Un granulé posé pourrit en ${SCAVENGERS_ROT_SECONDS} secondes de jeu et son azote passe dans l’eau en ammoniaque (approximation de jeu). On observe avant d’agir.`,
  'scenario.nettoyeursFond.add.title': 'Ajouter un nettoyeur du fond',
  'scenario.nettoyeursFond.add.action':
    'Réglages, Population : ajoutez une crevette cerise ou une néritine, deux espèces de ce bac.',
  'scenario.nettoyeursFond.add.why':
    'La crevette cerise et la néritine marchent sur le sol et mangent les granulés tombés, où qu’ils soient, sans les chercher en nageant : ce sont des charognards. Ce qu’elles mangent ne pourrit pas et rend deux fois moins d’ammoniaque (approximation de jeu).',
  'scenario.nettoyeursFond.feed.title': 'Redonner une petite ration',
  'scenario.nettoyeursFond.feed.action': 'Bouton « Nourrir » ou touche G, un seul clic.',
  'scenario.nettoyeursFond.feed.why':
    'Une petite ration : les néons mangent ce qui flotte, le nettoyeur ce qui tombe. Rassasié, un nettoyeur ne mange plus avant d’avoir de nouveau faim : il ne vide pas le fond d’une grosse ration (approximation de jeu).',
  'scenario.nettoyeursFond.check.title': 'Vérifier : le fond est propre',
  'scenario.nettoyeursFond.check.action':
    'Regardez le nettoyeur picorer au fond ; la consigne se coche quand il n’y reste plus aucun granulé.',
  'scenario.nettoyeursFond.check.why': `Le nettoyeur mange un granulé tombé quand il a faim ; ceux qu’il laisse pourrissent en ${SCAVENGERS_ROT_SECONDS} secondes de jeu. Il aide, mais même une colonie ne remplace ni la petite ration ni le siphon : un nettoyeur mange un seul granulé par repas (approximation de jeu).`,
  'scenario.condition.anemoneGuestsAtLeast':
    'Hôtes des anémones (poissons-clowns) : au moins {count}',
  'scenario.recifAnemones.title': 'Le récif et ses anémones',
  'scenario.recifAnemones.goal':
    'Voir à quoi servent les anémones du récif : un abri pour les poissons-clowns, qu’on installe en gardant une eau propre.',
  'scenario.recifAnemones.conclusion':
    'Les anémones sont l’abri des poissons-clowns, qui ne s’en éloignent guère. On n’ajoute des animaux à un récif qu’avec une eau mesurée et dans la plage, et on les nourrit avec mesure pour qu’elle le reste. Dans ce jeu, les anémones font partie du décor : on ne peut pas en ajouter.',
  'scenario.recifAnemones.test.title': 'Mesurer l’eau du récif',
  'scenario.recifAnemones.test.action':
    'Repérez les deux anémones sur le sable, notez les nitrates (jauge NO₃⁻) et la température, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.recifAnemones.test.why': `Les anémones sont des animaux fixés, cousins des coraux : elles restent à leur place et attrapent leur nourriture avec leurs tentacules. Un récif demande une eau stable : ${REEF_ANEMONES_TEMPERATURE} °C ici, et des nitrates bas. Ils sont à ${REEF_ANEMONES_START_NITRATE} mg/L : on mesure avant d’ajouter un animal.`,
  'scenario.recifAnemones.water.title': 'Ramener l’eau dans la plage',
  'scenario.recifAnemones.water.action': `Réglages, Eau et matériel : « Changer l’eau », puis vérifiez la jauge NO₃⁻ : sous ${REEF_ANEMONES_MAX_NITRATE} mg/L.`,
  'scenario.recifAnemones.water.why': `Au-dessus de ${REEF_ANEMONES_MAX_NITRATE} mg/L, la jauge des nitrates est « à surveiller ». Le filtre ne les retire pas ; un changement d’eau remplace ${REEF_ANEMONES_CHANGE_PERCENT} % de l’eau et en retire autant. Seuil d’observation : approximation de jeu.`,
  'scenario.recifAnemones.guests.title': 'Installer un couple de poissons-clowns',
  'scenario.recifAnemones.guests.action': `Réglages, Population : ajoutez ${REEF_ANEMONES_GUESTS} poissons-clowns, puis regardez où ils vont.`,
  'scenario.recifAnemones.guests.why': `Le poisson-clown vit dans une anémone : il reste près de ses tentacules et s’y cache au moindre danger. Les autres poissons du récif ne s’y attachent pas. Dans ce jeu, les poissons-clowns se répartissent par quatre entre les anémones ; ils sont bien entre ${CLOWN_PREFERRED.min} et ${CLOWN_PREFERRED.max} °C (approximation de jeu).`,
  'scenario.recifAnemones.feed.title': 'Nourrir sans excès',
  'scenario.recifAnemones.feed.action': 'Bouton « Nourrir » ou touche G, un seul clic.',
  'scenario.recifAnemones.feed.why':
    'Deux poissons de plus, c’est plus de déchets : ce qui n’est pas mangé pourrit et devient de l’ammoniaque, puis des nitrates. Une petite ration, presque toute mangée, garde l’eau propre (approximation de jeu).',
  'scenario.condition.nightRestObserved':
    'Repos de nuit des poissons de jour : au moins {rest} %, santé d’au moins {health} %',
  'scenario.nuitRepos.title': 'La nuit, le bac dort',
  'scenario.nuitRepos.goal':
    'Apprendre à reconnaître le repos nocturne des poissons (nage lente, près du fond) avant de croire à une maladie.',
  'scenario.nuitRepos.conclusion':
    'La nuit, les poissons de jour se reposent : ils nagent lentement, près du fond, et repartent au matin. Avant de soigner, on compare avec le jour et on regarde la fiche : une santé stable et aucun signe de maladie, c’est du sommeil, pas une maladie.',
  'scenario.nuitRepos.test.title': 'Constater que tout va bien',
  'scenario.nuitRepos.test.action':
    'Regardez nager les néons et la jauge de santé du tableau de bord, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.nuitRepos.test.why':
    'Avant la nuit, on note comment le bac va de jour : une eau dans la plage et des poissons en bonne santé. C’est le point de comparaison pour la suite.',
  'scenario.nuitRepos.feed.title': 'Nourrir avant la nuit',
  'scenario.nuitRepos.feed.action':
    'Bouton « Nourrir » ou touche G, un seul clic, tant qu’il fait jour.',
  'scenario.nuitRepos.feed.why':
    'Les néons mangent de jour, quand ils voient leur nourriture. Ce qui tombe la nuit reste au fond et pourrit : on nourrit avant le soir, en petite quantité (approximation de jeu).',
  'scenario.nuitRepos.dusk.title': 'Regarder le soir tomber',
  'scenario.nuitRepos.dusk.action':
    'Laissez la journée avancer jusqu’au soir et regardez les néons : ils nagent plus lentement et descendent.',
  'scenario.nuitRepos.dusk.why': `Les néons sont des poissons de jour : quand la lumière baisse, ils ralentissent et se rapprochent du fond. Les corydoras, eux, sont actifs au crépuscule et la nuit. En pleine nuit, un néon ne nage plus qu’à ${NIGHT_PACE_PERCENT} % de sa vitesse de jour (approximation de jeu).`,
  'scenario.nuitRepos.night.title': 'Ouvrir la fiche d’un néon endormi',
  'scenario.nuitRepos.night.action':
    'En pleine nuit, survolez un néon posé près du fond (ou touchez-le) : son cartel ouvre sa fiche, qui montre sa santé. Ne traitez pas le bac.',
  'scenario.nuitRepos.night.why': `Un poisson qui dort n’est pas malade : sa santé reste au-dessus de ${NIGHT_REST_HEALTH_PERCENT} %, sans point blanc ni nageoire abîmée. Un traitement sans malade est inutile ; dans ce jeu, il est d’ailleurs refusé (approximation de jeu).`,
  'scenario.condition.transferAcclimated':
    '{species} encore au départ, eau à moins de {temperature} °C et {ph} de pH d’un bac de transfert',
  'scenario.bacTransfert.title': 'Un bac de transfert pour l’achat',
  'scenario.bacTransfert.goal':
    'Apprendre à déplacer un animal d’une eau à une autre sans choc : comparer les deux eaux et les rapprocher avant le transfert, pas après.',
  'scenario.bacTransfert.conclusion':
    'Le platy a changé d’eau sans choc : on a comparé les deux eaux, rapproché celle du départ de celle d’arrivée, puis seulement transféré. Un animal versé d’un coup dans une eau différente est stressé, et un poisson stressé tombe plus facilement malade.',
  'scenario.bacTransfert.compare.title': 'Comparer les deux eaux',
  'scenario.bacTransfert.compare.action':
    'Réglages, Bac et milieu : « Isoler en quarantaine » pour installer le bac de transfert. Puis « Entretien » en bas : « Fait » sur « Test de l’eau » du bac du magasin.',
  'scenario.bacTransfert.compare.why': `Le bac du magasin est à ${TRANSFER_START_TEXT} ; le bac de transfert, rempli d’eau neuve, est à ${TRANSFER_ARRIVAL_TEXT}. Un poisson versé d’un coup d’une eau à l’autre subit un choc : il faut d’abord connaître l’écart.`,
  'scenario.bacTransfert.match.title': 'Rapprocher l’eau du départ',
  'scenario.bacTransfert.match.action': `Le platy encore dans le bac du magasin : réglez le chauffage à ${frenchNumber(TRANSFER_ARRIVAL_TEMPERATURE)} °C (Réglages, Eau et matériel), puis versez ${TRANSFER_PH_DOSES} doses de « pH − » espacées (Réglages, Soins et produits). La consigne se coche à moins de ${frenchNumber(TRANSFER_TEMPERATURE_GAP)} °C et ${frenchNumber(TRANSFER_PH_GAP)} de pH d’écart.`,
  'scenario.bacTransfert.match.why':
    'Dans la réalité, on mêle peu à peu l’eau d’arrivée à celle du sachet pour que le poisson s’habitue. Ici, le bac de transfert ne bouge pas : on amène doucement l’eau du départ vers la sienne (approximation de jeu).',
  'scenario.bacTransfert.transfer.title': 'Transférer le platy',
  'scenario.bacTransfert.transfer.action':
    'Réglages, Bac et milieu : « Transférer à l’épuisette » le platy vers « Quarantaine », le bac de transfert.',
  'scenario.bacTransfert.transfer.why':
    'Les deux eaux sont maintenant proches : le platy change de bac sans choc de température ni de pH.',
  'scenario.bacTransfert.watch.title': 'Surveiller le platy',
  'scenario.bacTransfert.watch.action': `Laissez tourner (vitesse ×4) et regardez le platy dans son nouveau bac : nage, appétit, nageoires. Nourrissez d’un clic les néons restés au magasin. La consigne se coche après ${TRANSFER_WATCH_DAYS} jour de jeu dans le bac de transfert.`,
  'scenario.bacTransfert.watch.why':
    'Un poisson stressé par un transfert se cache, respire vite, serre ses nageoires ou refuse de manger. Rien de tout cela ici : l’acclimatation a été faite avant le transfert.',
  'scenario.condition.grazerBalance':
    'Au moins {grazers} brouteur d’algues, vitres couvertes à {coverage} % au plus, plante fragile poussée d’au moins {growth} voxels',
  'scenario.brouteurPlante.title': 'Le brouteur et la plante fragile',
  'scenario.brouteurPlante.goal':
    'Régler des algues avec un brouteur, sans abîmer une plante qui a besoin de beaucoup de lumière : comparer ce geste à celui qui coupe la lumière.',
  'scenario.brouteurPlante.conclusion':
    'Le brouteur a réglé les algues et la plante fragile a continué de pousser. Couper la lumière aurait laissé les algues en place et arrêté la ludwigia : on choisit le geste qui traite le problème sans en créer un autre.',
  'scenario.brouteurPlante.measure.title': 'Relever les algues',
  'scenario.brouteurPlante.measure.action':
    'Tournez autour du bac : comptez les taches vertes sur les vitres et repérez la ludwigia parmi les plantes. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.brouteurPlante.measure.why': `Les vitres sont couvertes d’algues à ${GRAZER_START_PERCENT} %, au-dessus de l’alerte « prolifération » (${GRAZER_WATCH_PERCENT} %). Les nitrates sont bas et la lampe à son réglage normal : les algues ne repoussent plus, mais celles qui sont là restent. On relève avant d’agir.`,
  'scenario.brouteurPlante.add.title': 'Ajouter un brouteur d’algues',
  'scenario.brouteurPlante.add.action':
    'Réglages, Population : ajoutez une néritine, un otocinclus, un ancistrus ou une crevette cerise. Ne touchez pas à l’éclairage.',
  'scenario.brouteurPlante.add.why': `Ces animaux râpent les algues des vitres et du décor quand ils ont faim. Couper la lumière semble plus simple, mais la ludwigia a besoin de beaucoup de lumière : à ${GRAZER_LAMP_MIN_HOURS} h par jour, elle ne pousse plus, et les algues déjà posées ne partent pas pour autant (approximation de jeu).`,
  'scenario.brouteurPlante.wait.title': 'Laisser brouter',
  'scenario.brouteurPlante.wait.action': `Laissez tourner le bac (vitesse ×4) pendant ${GRAZER_WAIT_DAYS} jour de jeu, une petite ration par jour ; regardez le brouteur sur les vitres.`,
  'scenario.brouteurPlante.wait.why':
    'Un brouteur mange par petites bouchées, réparties sur les taches qu’il peut atteindre : les algues reculent peu à peu, pas d’un coup comme sous la raclette. Les plantes, elles, continuent de pousser à la lumière.',
  'scenario.brouteurPlante.check.title': 'Vérifier les algues et la plante',
  'scenario.brouteurPlante.check.action': `La consigne se coche quand les vitres ne sont plus couvertes qu’à ${GRAZER_TARGET_PERCENT} % au plus et que la ludwigia a gagné ${GRAZER_FRAGILE_GROWTH} voxels de pousse.`,
  'scenario.brouteurPlante.check.why':
    'Le brouteur a fait reculer les algues sans toucher la ludwigia : dans ce jeu, les brouteurs d’algues ne mangent aucune plante. La crevette cerise et l’otocinclus laissent les taches dures, assez peu pour lever l’alerte (approximation de jeu).',
  'scenario.condition.spongeRinsedGently':
    'Éponge encrassée à {dirt} % au plus, bactéries du filtre à {maturity} % au moins',
  'scenario.filtreRobinet.title': 'Le filtre qu’on ne rince pas au robinet',
  'scenario.filtreRobinet.goal':
    'Rincer une éponge de filtre encrassée sans tuer ses bactéries : comprendre pourquoi on la rince dans l’eau du bac et jamais au robinet.',
  'scenario.filtreRobinet.conclusion':
    'L’éponge est propre et le filtre a gardé ses bactéries. On la rince régulièrement, dans de l’eau retirée du bac, jamais au robinet : une éponge propre sans bactéries ne filtre plus l’ammoniaque.',
  'scenario.filtreRobinet.read.title': 'Lire l’encrassement',
  'scenario.filtreRobinet.read.action':
    'Lisez l’alerte « Filtre encrassé » du tableau de bord. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.filtreRobinet.read.why': `L’éponge du filtre est encrassée à ${TAP_RINSE_START_PERCENT} %, au-dessus de l’alerte (${TAP_RINSE_ALERT_PERCENT} %) : l’eau la traverse mal. Elle abrite aussi les bactéries qui transforment l’ammoniaque des poissons : c’est le filtre biologique (UF/IFAS).`,
  'scenario.filtreRobinet.rinse.title': 'Rincer l’éponge dans l’eau du bac',
  'scenario.filtreRobinet.rinse.action':
    '« Entretien » en bas, puis « Entretenir le bac » : à l’étape « Le filtre », rincez l’éponge « Dans l’eau du bac ».',
  'scenario.filtreRobinet.rinse.why': `L’eau retirée du bac au seau nettoie l’éponge sans toucher ses bactéries. Le chlore de l’eau du robinet en tue une partie : dans le jeu, la moitié (${TAP_RINSE_LOSS_PERCENT} %), et le filtre met des semaines à se repeupler (approximation de jeu).`,
  'scenario.filtreRobinet.wait.title': 'Laisser tourner',
  'scenario.filtreRobinet.wait.action': `Laissez tourner le bac (vitesse ×4) pendant ${TAP_RINSE_WAIT_DAYS} jour de jeu, une petite ration par jour.`,
  'scenario.filtreRobinet.wait.why':
    'L’éponge propre laisse de nouveau passer l’eau vers ses bactéries : le filtre épure à plein. Elle se réencrasse peu à peu, avec la nourriture et les déchets des poissons.',
  'scenario.filtreRobinet.check.title': 'Vérifier l’éponge et les bactéries',
  'scenario.filtreRobinet.check.action': `La consigne se coche quand l’éponge est encrassée à ${TAP_RINSE_CLEAN_PERCENT} % au plus et que les bactéries du filtre sont à ${TAP_RINSE_KEPT_PERCENT} % au moins (« Entretenir le bac », étape « Le filtre »).`,
  'scenario.filtreRobinet.check.why':
    'La saleté est partie et les bactéries sont restées : le filtre continue de transformer l’ammoniaque. Rincée au robinet, l’éponge serait aussi propre, mais le filtre affaibli laisserait monter l’ammoniaque les jours suivants.',
  'scenario.condition.lightingBalance':
    'Éclairage entre {min} et {max} h par jour, vitres couvertes à {coverage} % au plus, plante fragile poussée d’au moins {growth} voxels',
  'scenario.lampeAlgues.title': 'La lampe et les algues',
  'scenario.lampeAlgues.goal':
    'Trouver une durée d’éclairage qui calme les algues sans affamer une plante qui a besoin de beaucoup de lumière.',
  'scenario.lampeAlgues.conclusion': `Entre ${LAMP_ALGAE_MIN_HOURS} et ${LAMP_ALGAE_MAX_HOURS} h de lumière par jour, les algues ne poussent plus et la plante exigeante continue de grandir. On cherche la durée qui convient au bac entier : éteindre la lampe calme les algues, mais affame les plantes.`,
  'scenario.lampeAlgues.measure.title': 'Relever les algues',
  'scenario.lampeAlgues.measure.action':
    'Tournez autour du bac : comptez les taches vertes sur les vitres et repérez la ludwigia. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.lampeAlgues.measure.why': `La lampe reste allumée ${LAMP_ALGAE_START_HOURS} h par jour et les vitres sont couvertes d’algues à ${LAMP_ALGAE_START_PERCENT} %, au-dessus de l’alerte « prolifération » (${LAMP_ALGAE_WATCH_PERCENT} %). Les nitrates sont bas (${LAMP_ALGAE_START_NITRATE} mg/L) : la lumière est la cause (approximation de jeu).`,
  'scenario.lampeAlgues.light.title': 'Régler la durée d’éclairage',
  'scenario.lampeAlgues.light.action': `Réglages, Eau et matériel : « Éclairage » entre ${LAMP_ALGAE_MIN_HOURS} et ${LAMP_ALGAE_MAX_HOURS} h par jour. N’éteignez pas la lampe.`,
  'scenario.lampeAlgues.light.why': `Au-delà de ${LAMP_ALGAE_MAX_HOURS} h, les algues profitent du surplus de lumière. Mais la ludwigia a besoin de beaucoup de lumière : sous ${LAMP_ALGAE_MIN_HOURS} h, elle pousse moins, et à ${LAMP_ALGAE_LAMP_MIN_HOURS} h elle ne pousse plus du tout (approximation de jeu).`,
  'scenario.lampeAlgues.scrape.title': 'Racler les vitres',
  'scenario.lampeAlgues.scrape.action': `Barre du bas : « Raclette », puis cliquez sur les taches d’algues jusqu’à ${LAMP_ALGAE_TARGET_PERCENT} % de vitres couvertes au plus.`,
  'scenario.lampeAlgues.scrape.why':
    'Moins de lumière arrête la pousse des algues, mais ne retire pas celles qui sont déjà posées : la raclette s’en charge.',
  'scenario.lampeAlgues.wait.title': 'Laisser passer un jour',
  'scenario.lampeAlgues.wait.action': `Laissez tourner le bac (vitesse ×4) pendant ${LAMP_ALGAE_WAIT_DAYS} jour de jeu, une petite ration par jour ; regardez la lampe s’allumer et s’éteindre.`,
  'scenario.lampeAlgues.wait.why':
    'La lampe s’allume chaque jour à la même heure, pendant la durée réglée. Avec moins d’heures de lumière, les vitres restent propres ; les plantes, elles, ont encore assez de lumière pour pousser.',
  'scenario.lampeAlgues.check.title': 'Vérifier les algues et la plante',
  'scenario.lampeAlgues.check.action': `La consigne se coche quand l’éclairage est entre ${LAMP_ALGAE_MIN_HOURS} et ${LAMP_ALGAE_MAX_HOURS} h, les vitres couvertes à ${LAMP_ALGAE_TARGET_PERCENT} % au plus et la ludwigia poussée de ${LAMP_ALGAE_FRAGILE_GROWTH} voxels.`,
  'scenario.lampeAlgues.check.why':
    'Les algues n’ont pas repoussé et la ludwigia a continué de grandir : la durée d’éclairage convient aux deux. Lampe éteinte, les algues auraient aussi cessé de pousser, mais la plante se serait arrêtée.',
  'scenario.condition.feederRationsAtMost':
    'Distributeur posé, {rations} rations par jour au plus, au moins {stock} rations en réserve',
  'scenario.distributeurWeekEnd.title': 'Le distributeur qui part en week-end',
  'scenario.distributeurWeekEnd.goal':
    'Régler le distributeur automatique pour trois jours d’absence : une ou deux petites rations par jour, pas plus.',
  'scenario.distributeurWeekEnd.conclusion':
    'Une ou deux petites rations par jour suffisent pour un week-end : la réserve tient, et l’eau ne reçoit pas de restes à faire pourrir. Au retour, on remplit le distributeur et on teste l’eau.',
  'scenario.distributeurWeekEnd.feeder.title': 'Poser le distributeur',
  'scenario.distributeurWeekEnd.feeder.action':
    '« Entretien » en bas, puis « Poser un distributeur » : il est posé plein, sur le bord du bac.',
  'scenario.distributeurWeekEnd.feeder.why': `Trois jours d’absence : un long week-end. Un poisson tropical adulte en bonne santé supporte quelques jours sans manger (Aquarium Co-Op, Petco) ; le distributeur lui donne tout de même de petites rations. Plein, il contient ${FEEDER_CAPACITY} rations (approximation de jeu).`,
  'scenario.distributeurWeekEnd.rations.title': 'Régler une ou deux rations par jour',
  'scenario.distributeurWeekEnd.rations.action': `Dans le distributeur, « Par jour » : 1 ou ${WEEKEND_FEEDER_MAX_RATIONS} rations. Pas ${WEEKEND_FEEDER_OVERDOSE_RATIONS}.`,
  'scenario.distributeurWeekEnd.rations.why': `Chaque ration lâche une pincée de granulés. À ${WEEKEND_FEEDER_OVERDOSE_RATIONS} rations par jour, la réserve se vide en ${frenchNumber(WEEKEND_FEEDER_OVERDOSE_DAYS)} jours, et les granulés que personne ne mange tombent au fond et pourrissent en ammoniaque (approximation de jeu).`,
  'scenario.distributeurWeekEnd.away.title': 'Partir trois jours',
  'scenario.distributeurWeekEnd.away.action': `Laissez tourner le bac (vitesse ×4) sans nourrir à la main : la consigne se coche après ${WEEKEND_FEEDER_DAYS} jours de jeu.`,
  'scenario.distributeurWeekEnd.away.why':
    'Le distributeur lâche ses rations aux heures réglées, sans personne pour appuyer sur « Nourrir » : sa réserve baisse d’une ration à chaque fois.',
  'scenario.distributeurWeekEnd.check.title': 'Vérifier le distributeur au retour',
  'scenario.distributeurWeekEnd.check.action': `La consigne se coche quand le distributeur est réglé sur ${WEEKEND_FEEDER_MAX_RATIONS} rations par jour au plus et garde au moins ${WEEKEND_FEEDER_RESERVE} rations en réserve (« Entretien »).`,
  'scenario.distributeurWeekEnd.check.why': `Deux rations par jour pendant ${WEEKEND_FEEDER_DAYS} jours laissent au moins la moitié de la réserve : de quoi tenir si le retour est retardé. À ${WEEKEND_FEEDER_OVERDOSE_RATIONS} rations par jour, il n’en resterait presque plus, et les restes auraient pourri au fond.`,
  'scenario.condition.hardnessCompatibleSpecies':
    'Au moins {count} animaux, tous dans la plage de dureté de leur fiche',
  'scenario.eauDure.title': 'L’eau dure et les poissons d’eau douce',
  'scenario.eauDure.goal':
    'Lire la dureté de l’eau avant d’acheter, et choisir des poissons qui vivent bien dans cette eau plutôt que de la corriger.',
  'scenario.eauDure.conclusion':
    'On lit l’eau avant d’acheter : dans une eau dure, on choisit des poissons d’eau dure, comme les platys, plutôt que de corriger l’eau. Les néons et les corydoras resteront pour un bac d’eau douce.',
  'scenario.eauDure.test.title': 'Mesurer la dureté',
  'scenario.eauDure.test.action':
    '« Pharmacie », Tests de l’eau : kit « Dureté » (GH et KH) ; puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.eauDure.test.why': `Cette eau vient d’un robinet calcaire : GH ${HARD_WATER_GH} °dGH, KH ${HARD_WATER_KH} °dKH, bien plus dure que l’eau du robinet habituelle du jeu, à GH ${HARD_WATER_TAP_GH} (approximation de jeu). La GH compte le calcium et le magnésium dissous, la KH les carbonates ; 1 degré vaut 17,8 mg/L de carbonate de calcium.`,
  'scenario.eauDure.choose.title': 'Lire les fiches et choisir l’espèce',
  'scenario.eauDure.choose.action': `Bouton « Wiki » : comparez la ligne « Dureté (GH) » du néon, du corydoras et du platy avec la mesure, puis ajoutez ${HARD_WATER_COUNT} poissons de l’espèce dont la plage couvre ${HARD_WATER_GH} °dGH.`,
  'scenario.eauDure.choose.why': `Le néon (${hardWaterRangeFr('neon')} °dGH) et le corydoras (${hardWaterRangeFr('corydora')} °dGH) viennent d’eaux douces (Seriously Fish) ; le platy (${hardWaterRangeFr('platy')} °dGH, approximation de jeu) vit bien en eau dure. Adoucir l’eau du bac demanderait de l’eau osmosée à chaque changement d’eau.`,
  'scenario.eauDure.wait.title': 'Laisser les poissons s’installer',
  'scenario.eauDure.wait.action':
    'Laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu. N’ajoutez pas d’autres espèces.',
  'scenario.eauDure.wait.why':
    'Un poisson choisi selon l’eau n’a pas besoin qu’on la change : la dureté de ce bac reste stable d’un jour à l’autre.',
  'scenario.eauDure.check.title': 'Vérifier que tout le bac convient',
  'scenario.eauDure.check.action': `La consigne se coche quand le bac compte au moins ${HARD_WATER_COUNT} animaux et qu’aucun n’est hors de sa plage de dureté.`,
  'scenario.eauDure.check.why':
    'Un seul poisson d’eau douce dans une eau dure suffit à rendre le bac mal choisi : on vérifie chaque espèce, pas seulement la dernière achetée.',
  'scenario.condition.nitrateAlgaeAtMost':
    'Nitrates à {nitrate} mg/L au plus et vitres couvertes d’algues à {coverage} % au plus, en même temps',
  'scenario.plantesBoiventNitrates.title': 'Les plantes qui boivent les nitrates',
  'scenario.plantesBoiventNitrates.goal':
    'Choisir des plantes qui prennent l’azote de l’eau avant les algues, et voir baisser les nitrates sans que les algues s’étendent.',
  'scenario.plantesBoiventNitrates.conclusion':
    'Des plantes gourmandes, flottantes surtout, prennent l’azote avant les algues : les nitrates baissent et les algues cessent de s’étendre. Des plantes lentes ne suffisent pas, et aucune plante ne remplace tout à fait les changements d’eau.',
  'scenario.plantesBoiventNitrates.measure.title': 'Mesurer les nitrates',
  'scenario.plantesBoiventNitrates.measure.action':
    'Notez les nitrates (jauge NO₃⁻) et repérez les taches vertes sur les vitres ; puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
  'scenario.plantesBoiventNitrates.measure.why': `Les nitrates sont à ${NITRATE_PLANTS_START_NITRATE} mg/L : au-dessus de ${NITRATE_PLANTS_TARGET_NITRATE} mg/L, ils nourrissent les algues, déjà posées à ${NITRATE_PLANTS_START_PERCENT} % sur les vitres (approximation de jeu). Le filtre ne retire pas les nitrates ; les plantes et les changements d’eau, si.`,
  'scenario.plantesBoiventNitrates.plant.title': 'Planter des plantes gourmandes',
  'scenario.plantesBoiventNitrates.plant.action': `Réglages, Décor : « Éditer le décor », puis posez au moins ${NITRATE_PLANTS_TO_ADD} plantes. Choisissez la « Salvinia flottante » : c’est elle qui boit le plus.`,
  'scenario.plantesBoiventNitrates.plant.why': `Toutes les plantes ne boivent pas autant : une couverture de salvinia flottante prend ${NITRATE_PLANTS_UPTAKE.flottante} mg d’azote par m² et par jour, une plante à tige rapide comme l’égéria ${NITRATE_PLANTS_UPTAKE.rapide} (Reddy et De Busk 1985), une touffe lente bien moins (${frenchNumber(NITRATE_PLANTS_UPTAKE.lente)}, approximation de jeu).`,
  'scenario.plantesBoiventNitrates.wait.title': 'Laisser les plantes boire',
  'scenario.plantesBoiventNitrates.wait.action': `Laissez tourner le bac (vitesse ×4) pendant ${NITRATE_PLANTS_WAIT_DAYS} jours de jeu au moins, une petite ration par jour ; suivez la courbe NO₃⁻.`,
  'scenario.plantesBoiventNitrates.wait.why':
    'Les plantes rapides et flottantes prennent l’azote au moment où il arrive, avant les algues : celles-ci poussent moins, même avant que les nitrates aient baissé (méthode Walstad).',
  'scenario.plantesBoiventNitrates.check.title': 'Vérifier les nitrates et les algues',
  'scenario.plantesBoiventNitrates.check.action': `La consigne se coche quand les nitrates sont à ${NITRATE_PLANTS_TARGET_NITRATE} mg/L au plus et les vitres couvertes à ${NITRATE_PLANTS_TARGET_PERCENT} % au plus, en même temps.`,
  'scenario.plantesBoiventNitrates.check.why': `Sous ${NITRATE_PLANTS_TARGET_NITRATE} mg/L, les nitrates ne nourrissent plus les algues : elles cessent de s’étendre. Avec des touffes lentes seulement, les nitrates continuent de monter et les algues dépassent l’alerte « prolifération » (${NITRATE_PLANTS_WATCH_PERCENT} %).`,
  'scenario.condition.schoolComplete':
    'Espèces de groupe : chacune à son groupe minimal de fiche, au moins {count} dans le bac',
  'scenario.bancSeul.title': 'Le banc qui se sent seul',
  'scenario.bancSeul.goal':
    'Lire sur la fiche combien de poissons forment un banc, et compléter le groupe plutôt que d’ajouter une autre espèce.',
  'scenario.bancSeul.conclusion':
    'Un poisson de banc ne vit pas seul : on lit le groupe minimal sur la fiche avant d’acheter, et on complète le banc avec des congénères plutôt qu’avec une autre espèce.',
  'scenario.bancSeul.count.title': 'Compter les poissons au repas',
  'scenario.bancSeul.count.action':
    'Bouton « Nourrir », une fois : quand les poissons montent manger, comptez-les.',
  'scenario.bancSeul.count.why': `Au repas, tous les poissons viennent à la surface : c’est le moment le plus simple pour les compter. Ici, ${LONELY_SCHOOL_START} néons seulement.`,
  'scenario.bancSeul.complete.title': 'Lire la fiche et compléter le groupe',
  'scenario.bancSeul.complete.action':
    'Bouton « Wiki » : lisez la ligne « Groupe minimal » de la fiche du néon, puis ajoutez des néons jusqu’à atteindre ce nombre.',
  'scenario.bancSeul.complete.why': `Le néon vit en banc : sa fiche conseille ${LONELY_SCHOOL_MIN_GROUP} individus au moins (approximation de jeu). À deux, il n’a pas de groupe où se fondre ; le wiki affiche d’ailleurs « Groupe trop petit » à l’ajout.`,
  'scenario.bancSeul.wait.title': 'Laisser le banc s’installer',
  'scenario.bancSeul.wait.action':
    'Laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu.',
  'scenario.bancSeul.wait.why':
    'Les nouveaux venus rejoignent les premiers et nagent avec eux : un banc complet se déplace groupé dans le bac.',
  'scenario.bancSeul.check.title': 'Vérifier que chaque banc est complet',
  'scenario.bancSeul.check.action': `La consigne se coche quand chaque espèce de groupe du bac compte au moins le groupe minimal de sa fiche, ${LONELY_SCHOOL_MIN_GROUP} pour le néon.`,
  'scenario.bancSeul.check.why':
    'Ajouter une autre espèce ne remplace pas les congénères : un poisson de banc cherche les siens, pas des voisins.',
  'scenario.condition.neighboursCompatible':
    'Voisins : au moins {count} espèces dans le bac, sans paire déconseillée',
  'scenario.quiMangeQui.title': 'Qui mange qui',
  'scenario.quiMangeQui.goal':
    'Lire l’avertissement d’ajout avant d’acheter un poisson, comprendre qui mange qui, et choisir des voisins compatibles avec les habitants du bac.',
  'scenario.quiMangeQui.conclusion':
    'Avant d’acheter, on lit qui mange qui : un grand poisson prend les petites crevettes pour un en-cas. On choisit des voisins compatibles avec tous les habitants du bac, plutôt que de compter sur la chance.',
  'scenario.quiMangeQui.observe.title': 'Observer qui vit où',
  'scenario.quiMangeQui.observe.action':
    'Bouton « Nourrir », une fois : regardez qui monte manger en pleine eau et qui reste au fond.',
  'scenario.quiMangeQui.observe.why': `Les ${WHO_EATS_FISH_START} néons mangent en pleine eau ; les ${WHO_EATS_PREY_START} crevettes cerises, petites, fouillent le fond. Tout nouveau venu devra vivre avec les deux.`,
  'scenario.quiMangeQui.choose.title': 'Lire l’avertissement et choisir les voisins',
  'scenario.quiMangeQui.choose.action':
    'Bouton « Wiki » : sur la fiche du xipho, lisez la ligne « À éviter avec ». Renoncez-y, et ajoutez plutôt une espèce dont la ligne ne cite ni les néons, ni les crevettes cerises. La consigne se coche dès le premier animal compatible ; complétez ensuite le groupe conseillé par sa fiche.',
  'scenario.quiMangeQui.choose.why':
    'Le xipho, grand nageur, prend la crevette cerise pour un en-cas (FishKeeper) : le wiki l’avertit à l’ajout, « déconseillés avec les crevettes cerises (prédateur) ». Un voisin se choisit d’après ceux qui sont déjà dans le bac.',
  'scenario.quiMangeQui.wait.title': 'Laisser les nouveaux venus s’installer',
  'scenario.quiMangeQui.wait.action':
    'Laissez tourner le bac (vitesse ×4) : la consigne se coche après un jour de jeu. N’ajoutez pas d’autres espèces.',
  'scenario.quiMangeQui.wait.why':
    'Des voisins compatibles partagent le bac sans se chasser : chacun garde sa place, en pleine eau ou au fond.',
  'scenario.quiMangeQui.check.title': 'Vérifier qu’aucun voisin n’en mange un autre',
  'scenario.quiMangeQui.check.action': `La consigne se coche quand le bac compte au moins ${WHO_EATS_SPECIES} espèces et qu’aucune paire n’est déconseillée : ni prédateur avec sa proie, ni deux territoriaux, ni eau froide avec eau tropicale.`,
  'scenario.quiMangeQui.check.why':
    'Un seul mauvais voisin suffit : on relit la fiche de chaque espèce du bac, pas seulement celle du dernier acheté.',
  'scenario.condition.deficiencyAtMost':
    'Carence la plus forte des herbivores : au plus {value} %, au moins un herbivore dans le bac',
  'scenario.chacunSonRegime.title': 'Chacun son régime',
  'scenario.chacunSonRegime.goal':
    'Lire le régime d’un animal sur sa fiche, choisir une nourriture qui lui convient, et voir une carence alimentaire se résorber.',
  'scenario.chacunSonRegime.conclusion':
    'La nourriture se choisit d’après le régime de la fiche : des proies affaiblissent un herbivore, alors que des végétaux le remettent d’aplomb. On lit la fiche de l’animal avant d’acheter sa nourriture.',
  'scenario.chacunSonRegime.read.title': 'Lire le régime et choisir la nourriture',
  'scenario.chacunSonRegime.read.action':
    'Bouton « Wiki » : sur la fiche de l’otocinclus, lisez la ligne « Régime ». Choisissez ensuite une nourriture végétale à côté de « Nourrir » (pastilles végétales, flocons de spiruline ou légumes blanchis), puis nourrissez une fois. La consigne se coche au premier repas, quelle que soit la nourriture : la suivante, elle, ne se coche que si la carence recule.',
  'scenario.chacunSonRegime.read.why': `L’otocinclus est herbivore (Seriously Fish). Nourri de proies congelées, ${DIET_PREY_MEALS} repas de suite, il souffre d’une carence : il nage moins vite et ses couleurs ternissent. Seule la nourriture animale donne cette carence à un herbivore.`,
  'scenario.chacunSonRegime.relief.title': 'Voir la carence reculer',
  'scenario.chacunSonRegime.relief.action': `Laissez tourner le bac (vitesse ×4) et donnez la même nourriture végétale matin et soir, deux fois à chaque repas, avec le bouton « Nourrir » ou la touche G. La consigne se coche quand plus aucun otocinclus ne souffre : carence la plus forte à ${DIET_RELIEF_PERCENT} % au plus, sous le seuil de ${DIET_THRESHOLD_PERCENT} %.`,
  'scenario.chacunSonRegime.relief.why':
    'Chaque granulé végétal mangé résorbe un peu de la carence. Un poisson ne mange que s’il a faim : des repas réguliers nourrissent tout le groupe, une grosse ration finit au fond (approximation de jeu).',
  'scenario.chacunSonRegime.keep.title': 'Garder le régime végétal',
  'scenario.chacunSonRegime.keep.action': `Continuez les repas végétaux, matin et soir : la consigne se coche après ${DIET_DAYS} jours de jeu depuis le début du scénario.`,
  'scenario.chacunSonRegime.keep.why':
    'Un animal qui ne souffre plus n’est pas encore remis : sa carence ne redescend que d’un cran à chaque granulé adapté (approximation de jeu).',
  'scenario.chacunSonRegime.check.title': 'Relever la carence',
  'scenario.chacunSonRegime.check.action': `La consigne se coche quand la carence la plus forte des otocinclus est redescendue à ${DIET_TARGET_PERCENT} % au plus, sous le seuil de souffrance de ${DIET_THRESHOLD_PERCENT} %. Continuez les repas végétaux tant qu’elle ne l’est pas.`,
  'scenario.chacunSonRegime.check.why':
    'Un seul otocinclus encore carencé suffit à laisser la consigne fausse : on soigne tout le groupe, pas seulement ceux qui mangent les premiers.',
  'scenario.condition.capacityRespected':
    'Capacité du bac : 100 % au plus, en gardant au moins {count} {species}',
  'scenario.poissonsRougesEtroit.title': 'Les poissons rouges à l’étroit',
  'scenario.poissonsRougesEtroit.goal':
    'Lire sur la fiche la taille adulte et le volume conseillé d’un poisson, constater qu’un bac est surpeuplé, et l’agrandir plutôt que d’entasser les poissons.',
  'scenario.poissonsRougesEtroit.conclusion':
    'Un poisson se compte à sa taille adulte : on lit la fiche avant d’acheter et on choisit un bac assez grand pour les adultes. Quand le bac est trop petit, on l’agrandit plutôt que d’entasser les poissons.',
  'scenario.poissonsRougesEtroit.read.title': 'Nourrir et lire la fiche',
  'scenario.poissonsRougesEtroit.read.action':
    'Bouton « Nourrir », une fois. Puis bouton « Wiki » : sur la fiche du poisson rouge, lisez les lignes « Taille adulte » et « Volume conseillé ». Dans Réglages, partie Population, lisez la ligne de capacité.',
  'scenario.poissonsRougesEtroit.read.why': `Un poisson rouge adulte mesure jusqu’à ${CRAMPED_ADULT_CM} cm en aquarium. Il lui faut ${CRAMPED_FIRST_LITERS} litres, puis ${CRAMPED_EXTRA_LITERS} litres par adulte en plus (OATA) : ${CRAMPED_NEED_LITERS} litres pour ${CRAMPED_COUNT}. Ce bac n’en offre qu’environ ${CRAMPED_START_LITERS} : il est surpeuplé.`,
  'scenario.poissonsRougesEtroit.resize.title': 'Agrandir le bac',
  'scenario.poissonsRougesEtroit.resize.action': `Réglages, partie Décor : « Éditer le décor », puis « Dimensions du bac ». Allongez le bac, par exemple à ${CRAMPED_ADVISED_WIDTH_CM} cm, et gardez les ${CRAMPED_COUNT} poissons rouges. La consigne se coche quand la capacité est à 100 % au plus.`,
  'scenario.poissonsRougesEtroit.resize.why':
    'Le calcul compte chaque poisson à sa taille adulte, même jeune : un poisson rouge acheté petit grandit. On choisit le bac pour les adultes, pas pour les poissons achetés petits.',
  'scenario.poissonsRougesEtroit.test.title': 'Vérifier l’eau',
  'scenario.poissonsRougesEtroit.test.action':
    '« Entretien » en bas : « Fait » sur la ligne « Test de l’eau ».',
  'scenario.poissonsRougesEtroit.test.why':
    'Un bac plus grand dilue mieux les déchets : l’ammoniaque et les nitrites montent moins vite qu’avec la même population dans peu d’eau (approximation de jeu).',
  'scenario.poissonsRougesEtroit.check.title': 'Relever la capacité',
  'scenario.poissonsRougesEtroit.check.action': `La consigne se coche quand le bac respecte sa capacité, ${CRAMPED_NEED_LITERS} litres demandés au plus pour son eau réelle, avec ses ${CRAMPED_COUNT} poissons rouges.`,
  'scenario.poissonsRougesEtroit.check.why':
    'Un bac juste assez grand le reste tant que la population ne change pas : chaque poisson ajouté plus tard demande encore de la place.',
} as const;
