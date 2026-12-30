import { ALGAE_LIGHT_LIMIT_HOURS, ALGAE_PATCH_COUNT, ALGAE_WATCH_COVERAGE } from './algae';
import { NITROGEN_CYCLE_SCENARIO, type ClassroomScenario } from './classroom-scenario';
import { BACTERIA_STARTER_SCENARIO } from './classroom-scenario-starter';
import { BUBBLE_NEST_SCENARIO } from './classroom-scenario-bubble-nest';
import { TAP_WATER_SCENARIO } from './classroom-scenario-tap-water';
import { DROPSY_SCENARIO } from './classroom-scenario-dropsy';
import { FRY_SCENARIO } from './classroom-scenario-fry';
import { QUARANTINE_SCENARIO } from './classroom-scenario-quarantine';
import { CATAPPA_SCENARIO } from './classroom-scenario-catappa';
import { CARBON_SCENARIO } from './classroom-scenario-carbon';
import { PH_DOSES_SCENARIO } from './classroom-scenario-ph-doses';
import { GLASS_TAP_SCENARIO } from './classroom-scenario-glass-tap';
import { SHRIMP_COLONY_SCENARIO } from './classroom-scenario-shrimp-colony';
import { SLUDGE_SCENARIO } from './classroom-scenario-sludge';
import { SCAVENGERS_SCENARIO } from './classroom-scenario-scavengers';
import { REEF_ANEMONES_SCENARIO } from './classroom-scenario-reef-anemones';
import { NIGHT_REST_SCENARIO } from './classroom-scenario-night-rest';
import { TRANSFER_SCENARIO } from './classroom-scenario-transfer';
import { GRAZER_SCENARIO } from './classroom-scenario-grazer';
import { TAP_RINSE_SCENARIO } from './classroom-scenario-tap-rinse';
import { LAMP_ALGAE_SCENARIO } from './classroom-scenario-lamp-algae';
import { WEEKEND_FEEDER_SCENARIO } from './classroom-scenario-weekend-feeder';
import { HARD_WATER_SCENARIO } from './classroom-scenario-hard-water';
import { NITRATE_PLANTS_SCENARIO } from './classroom-scenario-nitrate-plants';
import { LONELY_SCHOOL_SCENARIO } from './classroom-scenario-lonely-school';
import { WHO_EATS_SCENARIO } from './classroom-scenario-who-eats-whom';
import { DIET_SCENARIO } from './classroom-scenario-diet';
import { CRAMPED_GOLDFISH_SCENARIO } from './classroom-scenario-cramped-goldfish';
import { CURRENT_SCENARIO } from './classroom-scenario-current';
import { FIN_ROT_SCENARIO } from './classroom-scenario-fin-rot';
import { FUNGUS_SCENARIO } from './classroom-scenario-fungus';
import { HEATWAVE_SCENARIO } from './classroom-scenario-heatwave';
import { MOLT_SCENARIO } from './classroom-scenario-molt';
import { NEWCOMER_SCENARIO } from './classroom-scenario-newcomer';
import { NEWT_EGGS_SCENARIO } from './classroom-scenario-newt-eggs';
import { OVERFEEDING_SCENARIO } from './classroom-scenario-overfeeding';
import { ROCK_SCENARIO } from './classroom-scenario-rock';
import { VACATION_SCENARIO } from './classroom-scenario-vacation';
import { VELVET_SCENARIO } from './classroom-scenario-velvet';
import { WINTER_SCENARIO } from './classroom-scenario-winter';
import { WATER_TEMPERATURES } from './water';
import { SPECIES_PH } from './water-ph';
import { frenchNumber, speciesSheet } from './species-sheet';
import { heatCeiling } from './treatment';

/**
 * Scénarios guidés proposés à la classe (#1117, #1118, #1131, #1132, #1133, #1145, #1149, #1172,
 * #1176, #1177, #1178, #1190, #1191, #1192, #1210, #1211, #1225, #1226, #1227, #1228, #1229, #1242, #1243, #1244, #1245, #1246, #1259, #1260, #1261, #1262, #1263, #1274, #1275, #1276, #1277, #1278, #1287, #1288, #1289, #1290, #1291, #1302, #1303, #1304, #1306, ADR 0214), en données : bac de départ, consignes et texte de fin. Chaque affirmation cite sa source
 * (`docs/ECOSYSTEME.md`, `docs/SOINS.md`) ou porte la mention « approximation de jeu ». Aucune consigne ne porte sur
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
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Voir qu’un bac trop peuplé se pollue plus vite que son filtre ne le nettoie, et comment y remédier.',
  start: { environment: 'tropical', newFilter: false, population: OVERSTOCK_POPULATION },
  steps: [
    {
      id: 'feed',
      title: 'Nourrir',
      action: 'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
      why: 'La pollution suit ce qu’on donne à manger : plus de poissons, plus de nourriture, donc plus d’ammoniaque (Global Seafood Alliance).',
      hint: 'Un clic sur « Nourrir » suffit : la consigne se coche dès que des granulés tombent dans l’eau.',
      condition: { kind: 'fed' },
    },
    {
      id: 'ammonia',
      title: 'Observer la montée de l’ammoniaque',
      action:
        'Laissez tourner le bac (vitesse ×4), en nourrissant chaque jour ; suivez la courbe NH₃/NH₄⁺.',
      why: `Cinquante animaux dépassent la capacité de ce bac : son filtre, pourtant mûr, n’élimine plus toute l’ammoniaque. Avec ${OVERSTOCK_MAX_ANIMALS} animaux, elle reste sous ce seuil. Seuil d’observation : approximation de jeu.`,
      hint: 'Avec autant de poissons, l’ammoniaque monte vite : accélérez le temps et nourrissez chaque jour.',
      condition: { kind: 'compound-at-least', compound: 'ammonia', mgPerLiter: OVERSTOCK_AMMONIA },
    },
    {
      id: 'test-water',
      title: 'Mesurer l’eau',
      action:
        'Notez les valeurs des jauges, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'Un test montre le problème avant que les poissons en souffrent.',
      hint: 'Dans le panneau Entretien, en bas de l’écran, cherchez la ligne « Test de l’eau » et cliquez sur « Fait ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'remove',
      title: 'Retirer des animaux',
      action: `Réglages, Population : ${OVERSTOCK_MAX_ANIMALS} animaux au plus, toutes espèces comprises.`,
      why: 'Il faut de 1,5 à 2 L d’eau par cm de poisson tropical adulte (RSPCA) ; la capacité affichée dans Réglages, Population le calcule pour chaque espèce.',
      hint: 'Dans Réglages, Population, baissez l’effectif de chaque espèce : le total compte toutes les espèces ensemble.',
      condition: { kind: 'animals-at-most', count: OVERSTOCK_MAX_ANIMALS },
    },
    {
      id: 'change-water',
      title: 'Changer une partie de l’eau',
      action: 'Réglages, Eau et matériel : « Changer l’eau ».',
      why: 'Moins de poissons produisent moins de déchets ; changer une partie de l’eau retire tout de suite une partie de l’ammoniaque déjà là (UF/IFAS).',
      hint: 'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel.',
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
  level: 'intermediaire',
  durationMinutes: 20,
  goal: 'Relier la température de l’eau à la santé des poissons tropicaux : une panne de chauffage les affaiblit et favorise les points blancs.',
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
      hint: 'Rien à régler pour l’instant : accélérez le temps et regardez le thermomètre baisser.',
      condition: { kind: 'temperature-at-most', celsius: COLD_WATER },
    },
    {
      id: 'test-water',
      title: 'Mesurer l’eau',
      action: 'Notez la température, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: 'Le test confirme ce que montre le thermomètre : l’eau est trop froide pour ces poissons.',
      hint: 'Notez la température, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'spots',
      title: 'Repérer les points blancs',
      action:
        'Regardez les poissons de près : des points blancs apparaissent sur la peau et les nageoires.',
      why: 'Un brusque changement de température stresse les poissons, et le parasite des points blancs en profite (approximation de jeu). Sans traitement, il peut tuer beaucoup de poissons d’un coup (Merck).',
      hint: 'Approchez la caméra des poissons avec la molette ; si rien n’apparaît encore, laissez passer un peu de temps.',
      condition: { kind: 'ich-visible-at-least', count: 1 },
    },
    {
      id: 'heater',
      title: 'Réparer le chauffage',
      action: `Réglages, Eau et matériel : remettez le chauffage à ${HEATER_REPAIRED} °C.`,
      why: 'Un chauffage à thermostat garde l’eau à la température de l’espèce, quelle que soit celle de la pièce.',
      hint: 'Le chauffage se règle dans Réglages, partie Eau et matériel : remettez la température où vivent les poissons tropicaux.',
      condition: { kind: 'heater-at-least', celsius: HEATER_REPAIRED },
    },
    {
      id: 'warm',
      title: 'Laisser l’eau se réchauffer',
      action: `Suivez la température : l’eau remonte doucement jusqu’à ${WARM_AGAIN} °C au moins.`,
      why: 'Au chaud, le parasite boucle son cycle plus vite : un traitement répété en vient à bout plus tôt (aquariumscience.org, source secondaire). La chaleur seule ne guérit pas.',
      hint: 'Le chauffage est réglé : accélérez le temps, l’eau se réchauffe peu à peu.',
      condition: { kind: 'temperature-at-least', celsius: WARM_AGAIN },
    },
  ],
  conclusion:
    'Une panne de chauffage refroidit l’eau en quelques heures et affaiblit les poissons tropicaux. Contre les points blancs : remonter la température, puis traiter plusieurs jours de suite (Réglages, Soins et produits).',
};

/** Animaux de départ de « Les plantes et les nitrates » : un petit banc, nourri chaque jour. */
export const PLANTS_POPULATION = [{ species: 'neon', count: 6 }] as const;

/**
 * Nitrates au départ de « Les plantes et les nitrates », en mg/L : un bac mûr qui tourne depuis
 * longtemps sans plantes ni changement d'eau, entre les seuils « à surveiller » (20) et
 * « mauvaise » (40) de `COMPOUND_THRESHOLDS`.
 */
export const PLANTS_START_NITRATE = 30;

/** Plantes à poser dans « Les plantes et les nitrates ». */
export const PLANTS_TO_ADD = 10;

/**
 * Nitrates à atteindre, en mg/L. **Approximation de jeu** : dix plantes (six radeaux de salvinia,
 * quatre grandes plantes) les y amènent en six jours de jeu (une demi-heure à la vitesse ×4), en
 * nourrissant chaque jour ; sans plante, ils montent (testé).
 */
export const PLANTS_TARGET_NITRATE = 27;

/** « Les plantes et les nitrates » (`docs/ECOSYSTEME.md` § 3.3 ; `sim/plant-uptake.ts`). */
export const PLANTS_NITRATE_SCENARIO: ClassroomScenario = {
  id: 'plantes-nitrates',
  title: 'Les plantes et les nitrates',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Montrer que les plantes retirent de l’eau une partie de l’azote produit par les poissons.',
  start: {
    environment: 'tropical',
    newFilter: false,
    withoutPlants: true,
    population: PLANTS_POPULATION,
    nitrate: PLANTS_START_NITRATE,
  },
  steps: [
    {
      id: 'test-water',
      title: 'Mesurer l’eau',
      action:
        'Notez les nitrates (jauge NO₃⁻), puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Ce bac sans plantes tourne depuis longtemps : les nitrates, dernier maillon du cycle de l’azote, s’y accumulent (${PLANTS_START_NITRATE} mg/L). Le filtre ne les retire pas ; un changement d’eau, si (UF/IFAS).`,
      hint: 'Lisez la jauge des nitrates, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'plant',
      title: 'Planter',
      action: `Réglages, Décor : « Éditer le décor », puis posez au moins ${PLANTS_TO_ADD} plantes. La salvinia flottante absorbe le plus.`,
      why: 'Les plantes prennent l’azote dissous pour pousser : l’ammonium d’abord, puis les nitrates. Les plantes flottantes en prennent plus que les plantes à tige (Reddy et De Busk 1985).',
      hint: 'Dans l’éditeur de décor, choisissez une plante, puis cliquez dans le bac pour la poser ; recommencez jusqu’au compte demandé.',
      condition: { kind: 'plants-at-least', count: PLANTS_TO_ADD },
    },
    {
      id: 'feed',
      title: 'Nourrir',
      action: 'Bouton « Nourrir » ou touche G, une fois par jour de jeu.',
      why: 'Les poissons continuent de produire de l’azote : pour que les nitrates baissent, les plantes doivent en prendre plus que les poissons n’en rejettent.',
      hint: 'Les poissons ont toujours faim : un clic sur « Nourrir », comme d’habitude.',
      condition: { kind: 'fed' },
    },
    {
      id: 'nitrate',
      title: 'Laisser pousser et suivre les nitrates',
      action: `Laissez tourner le bac (vitesse ×4), en nourrissant chaque jour ; suivez la courbe NO₃⁻ jusqu’à ${PLANTS_TARGET_NITRATE} mg/L.`,
      why: 'Sans changement d’eau, ce sont les plantes qui font baisser les nitrates, et d’autant plus qu’elles poussent. Seuil d’observation : approximation de jeu.',
      hint: 'Plus il y a de plantes, plus les nitrates baissent vite : accélérez le temps, ou ajoutez des plantes flottantes.',
      condition: {
        kind: 'compound-at-most',
        compound: 'nitrate',
        mgPerLiter: PLANTS_TARGET_NITRATE,
      },
    },
  ],
  conclusion:
    'Les plantes retirent de l’eau une partie de l’azote que produisent les poissons. Elles ne remplacent pas les changements d’eau, mais un bac bien planté se pollue moins vite.',
};

/** Animaux de départ de « Le pH qui dérive » : des guppys, qui aiment l'eau neutre à basique. */
export const PH_DRIFT_POPULATION = [{ species: 'guppy', count: 8 }] as const;

/**
 * pH au départ de « Le pH qui dérive » : celui d'un bac peuplé qu'on n'a pas changé depuis
 * longtemps, sous la plage tolérée des guppys (6,5 à 8,5, `SPECIES_PH`, approximation de jeu).
 * Six dixièmes sous l'eau neuve du bac tropical (7) : des semaines de dérive dans le modèle
 * (`sim/water-ph.ts`), résumées au départ.
 */
export const PH_DRIFT_START = 6.4;

/** Bas de la plage tolérée des guppys (`SPECIES_PH`) : au-dessous, leur santé baisse. */
export const PH_DRIFT_TOLERATED = SPECIES_PH.guppy.tolerated.min;

/** Bas de la plage idéale des guppys (`SPECIES_PH`) : la jauge pH y passe au vert. */
export const PH_DRIFT_IDEAL = SPECIES_PH.guppy.ideal.min;

/**
 * « Le pH qui dérive » (`docs/SOINS.md` §§ 2 et 3 ; `sim/water-ph.ts`, `sim/ph-regulator.ts`).
 * Chaque changement d'eau remplace 30 % de l'eau par de l'eau neuve à pH 7 : de 6,4, le premier
 * remonte le pH à 6,58 (plage tolérée), le deuxième à 6,71 ; une dose de régulateur ajoute 0,1
 * (6,81), ou un quatrième changement d'eau, le troisième s'arrêtant à 6,79 (testé).
 */
export const PH_DRIFT_SCENARIO: ClassroomScenario = {
  id: 'ph-derive',
  title: 'Le pH qui dérive',
  level: 'intermediaire',
  durationMinutes: 20,
  goal: 'Observer qu’un pH qui dérive se corrige par des changements d’eau, mesure après mesure.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: PH_DRIFT_POPULATION,
    ph: PH_DRIFT_START,
  },
  steps: [
    {
      id: 'test-water',
      title: 'Mesurer le pH',
      action: 'Notez le pH (jauge pH), puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Dans un bac peuplé, la transformation des déchets en nitrates acidifie l’eau : sans changement d’eau, le pH baisse peu à peu (UF/IFAS, Merck). Ici, il est à ${frenchNumber(PH_DRIFT_START)}, sous la plage des guppys (${frenchNumber(PH_DRIFT_TOLERATED)} à ${frenchNumber(SPECIES_PH.guppy.tolerated.max)}, approximation de jeu) : la jauge est au rouge.`,
      hint: 'Lisez la jauge pH, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'change-water',
      title: 'Changer une partie de l’eau',
      action: 'Réglages, Eau et matériel : « Changer l’eau ».',
      why: 'L’eau neuve (pH 7 dans ce bac) remonte le pH : en remplacer 30 % le rapproche de 30 % du chemin (approximation de jeu).',
      hint: 'Le bouton « Changer l’eau » est dans Réglages, partie Eau et matériel : l’eau neuve fait remonter le pH.',
      condition: { kind: 'maintenance-done', task: 'waterChange' },
    },
    {
      id: 'tolerated',
      title: 'Revenir dans la plage des guppys',
      action: `Regardez la jauge pH : elle passe à l’orange au-dessus de ${frenchNumber(PH_DRIFT_TOLERATED)}.`,
      why: 'Dans leur plage tolérée, la santé des guppys cesse de baisser. La plupart des poissons d’eau douce supportent des changements lents de pH entre 5,5 et 8,5 (VIN/WSAVA).',
      hint: 'Si la jauge pH reste au rouge, changez encore une partie de l’eau.',
      condition: { kind: 'ph-at-least', ph: PH_DRIFT_TOLERATED },
    },
    {
      id: 'ideal',
      title: 'Atteindre le pH idéal',
      action: `Changez encore l’eau, ou Réglages, Soins et produits : « pH + », une dose à la fois, jusqu’à ${frenchNumber(PH_DRIFT_IDEAL)} au moins.`,
      why: `Un pH qui change brusquement fait du tort aux animaux : on le corrige pas à pas. Le régulateur est limité à trois doses par jour de jeu (approximation de jeu). À ${frenchNumber(PH_DRIFT_IDEAL)}, la jauge passe au vert.`,
      hint: 'Avancez pas à pas : un changement d’eau ou une dose de « pH + », puis regardez la jauge avant de recommencer.',
      condition: { kind: 'ph-at-least', ph: PH_DRIFT_IDEAL },
    },
  ],
  conclusion:
    'Le pH d’un bac peuplé baisse doucement avec le temps. Des changements d’eau réguliers le gardent dans la plage des espèces ; un régulateur ne corrige qu’à petits pas, et ne remplace pas un test.',
};

/** Animaux de départ de « Le poisson malade » : guppys et néons, qui attrapent les points blancs. */
export const SICK_FISH_POPULATION = [
  { species: 'guppy', count: 6 },
  { species: 'neon', count: 6 },
] as const;

/** Poissons porteurs des points blancs au départ, encore sans signe (incubation). */
export const SICK_FISH_CARRIERS = 1;

/**
 * Consigne du chauffage à atteindre, en °C : le haut de la plage tolérée la plus étroite du bac,
 * celle des néons (fiche de l'espèce : 20 à 26 °C, FishBase), plafond du geste « Chaleur »
 * (`heatCeiling`).
 */
export const SICK_FISH_HEAT = heatCeiling(SICK_FISH_POPULATION.map((group) => group.species));

/**
 * « Le poisson malade » (`sim/disease.ts`, `sim/treatment.ts`, `sim/pharmacy.ts` ;
 * `docs/SOINS.md` §§ 1.4 et 5.1). Un guppy porte le parasite sans signe : ses points
 * apparaissent en quelques minutes de jeu, puis la contagion gagne d'autres poissons. Au-dessus
 * de 24 °C, le cycle dure une journée de jeu : cinq cycles, cinq jours de traitement, un
 * médicament redosé tous les deux jours (testé à gros pas).
 */
export const SICK_FISH_SCENARIO: ClassroomScenario = {
  id: 'poisson-malade',
  title: 'Le poisson malade',
  level: 'intermediaire',
  durationMinutes: 25,
  goal: 'Apprendre à repérer une maladie contagieuse et à la soigner jusqu’au bout.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: SICK_FISH_POPULATION,
    ichInfected: SICK_FISH_CARRIERS,
  },
  steps: [
    {
      id: 'spots',
      title: 'Repérer les points blancs',
      action:
        'Laissez tourner le bac (vitesse ×4) et regardez les poissons de près : des points blancs apparaissent sur la peau et les nageoires.',
      why: 'Ce sont des parasites (Ichthyophthirius). Sans traitement, ils peuvent tuer beaucoup de poissons d’un coup (Merck), et ils passent d’un poisson à l’autre dans le bac.',
      hint: 'Les points blancs mettent un peu de temps à se voir : accélérez le temps et approchez la caméra des poissons.',
      condition: { kind: 'ich-visible-at-least', count: 1 },
    },
    {
      id: 'heat',
      title: 'Remonter la température',
      action: `Réglages, Soins et produits : « Chaleur », un degré à la fois, jusqu’à ${SICK_FISH_HEAT} °C.`,
      why: `La fiche des néons donne leur plage tolérée : ${speciesSheet('neon').temperatureTolerated.value.min} à ${SICK_FISH_HEAT} °C (FishBase) ; on ne la dépasse pas. Au chaud, le parasite boucle son cycle plus vite : le traitement agit plus tôt (aquariumscience.org, source secondaire). La chaleur seule ne guérit pas.`,
      hint: 'Le bouton « Chaleur » est dans Réglages, partie Soins et produits : chaque clic monte l’eau d’un degré.',
      condition: { kind: 'heater-at-least', celsius: SICK_FISH_HEAT },
    },
    {
      id: 'treat',
      title: 'Traiter',
      action:
        'Réglages, Soins et produits : « Médicament », une dose ; puis une autre tous les deux jours de jeu.',
      why: 'Le médicament ne tue que les parasites qui nagent librement, pas ceux déjà sous la peau : il faut traiter plusieurs jours de suite (Texas A&M). Notice du produit : une dose les jours 1 et 3 (Sera).',
      hint: 'Le « Médicament » est dans Réglages, partie Soins et produits : une dose suffit pour commencer la cure.',
      condition: { kind: 'ich-treatment-active' },
    },
    {
      id: 'cured',
      title: 'Constater la guérison',
      action:
        'Laissez tourner le bac (vitesse ×4), en redosant le médicament : les points reculent, puis disparaissent.',
      why: 'Au-dessus de 24 °C, il faut traiter au moins cinq cycles du parasite, un par jour (aquariumscience.org, source secondaire ; Texas A&M). Arrêter trop tôt, et la maladie reprend.',
      hint: 'La cure dure plusieurs jours de jeu : accélérez le temps et redonnez une dose quand la précédente s’épuise.',
      condition: { kind: 'ich-infected-at-most', count: 0 },
    },
  ],
  conclusion:
    'Les points blancs sont des parasites contagieux. On les repère tôt, on remonte la température sans dépasser la plage des espèces, puis on traite plusieurs jours de suite, jusqu’au bout.',
};

/** Animaux de départ de « Trop de lumière, trop d'algues » : un banc de néons. */
export const ALGAE_LIGHT_POPULATION = [{ species: 'neon', count: 8 }] as const;

/** Durée d'éclairage au départ, en heures par jour : la plus longue proposée par la lampe. */
export const ALGAE_LIGHT_START_HOURS = 14;

/**
 * Couverture des vitres au départ : chaque plaque à 60 %, prolifération grave (alerte
 * « critique », `ALGAE_BAD_COVERAGE`) ; plusieurs jours de jeu à 14 h d'éclairage, résumés au
 * départ.
 */
export const ALGAE_LIGHT_START_COVER = 0.6;

/**
 * Nitrates au départ, en mg/L : sous le seuil de pousse des algues (`ALGAE_NITRATE_LIMIT`,
 * 20 mg/L), pour que la lumière soit la seule cause.
 */
export const ALGAE_LIGHT_START_NITRATE = 10;

/** Plaques encore visibles après le premier passage de la raclette : la moitié au plus. */
export const ALGAE_LIGHT_SCRAPED_MAX = ALGAE_PATCH_COUNT / 2;

/**
 * Couverture à atteindre : 20 %, sous le seuil de l'alerte « prolifération »
 * (`ALGAE_WATCH_COVERAGE`, 25 %) ; deux plaques à 60 % au plus.
 */
export const ALGAE_LIGHT_TARGET_COVER = 0.2;

/**
 * « Trop de lumière, trop d'algues » (`sim/algae.ts`, `sim/lamp.ts` ; `docs/SOINS.md` § 12).
 * Au-delà de 10 h d'éclairage par jour (`ALGAE_LIGHT_LIMIT_HOURS`), les algues poussent ;
 * nitrates bas : la lumière est seule en cause. Éclairage ramené à 10 h, elles ne repoussent plus,
 * et seule la raclette les retire (testé à gros pas).
 */
export const ALGAE_LIGHT_SCENARIO: ClassroomScenario = {
  id: 'trop-de-lumiere',
  title: 'Trop de lumière, trop d’algues',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Relier la durée d’éclairage à la pousse des algues, et traiter la cause avant le symptôme.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: ALGAE_LIGHT_POPULATION,
    lighting: ALGAE_LIGHT_START_HOURS,
    algae: ALGAE_LIGHT_START_COVER,
    nitrate: ALGAE_LIGHT_START_NITRATE,
  },
  steps: [
    {
      id: 'light',
      title: 'Réduire la durée d’éclairage',
      action: `Réglages, Eau et matériel : « Éclairage », ${ALGAE_LIGHT_LIMIT_HOURS} h par jour au plus.`,
      why: `La lampe reste allumée ${ALGAE_LIGHT_START_HOURS} h par jour. On conseille souvent 8 à 10 h : au-delà de ${ALGAE_LIGHT_LIMIT_HOURS} h, les algues profitent du surplus de lumière (approximation de jeu).`,
      hint: 'Le réglage « Éclairage » est dans Réglages, partie Eau et matériel : baissez la durée jusqu’à la limite de la consigne.',
      condition: { kind: 'lighting-at-most', hours: ALGAE_LIGHT_LIMIT_HOURS },
    },
    {
      id: 'note',
      title: 'Relever les algues visibles',
      action:
        'Comptez les taches d’algues sur les vitres, notez les nitrates, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Les algues poussent quand la lumière dure trop ou quand les nitrates sont élevés. Ici, les nitrates sont bas (${ALGAE_LIGHT_START_NITRATE} mg/L) : la lumière est la cause (approximation de jeu).`,
      hint: 'Comptez les taches vertes sur les vitres, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'scrape',
      title: 'Nettoyer à la raclette',
      action: `Barre du bas : « Raclette », puis cliquez sur les taches d’algues ; ${ALGAE_LIGHT_SCRAPED_MAX} au plus doivent rester.`,
      why: 'La raclette retire les algues des vitres, mais pas leur cause : sans moins de lumière, elles repoussent.',
      hint: 'Prenez la raclette dans la barre du bas, puis cliquez sur chaque tache ; tournez autour du bac pour voir toutes les vitres.',
      condition: { kind: 'algae-visible-at-most', count: ALGAE_LIGHT_SCRAPED_MAX },
    },
    {
      id: 'coverage',
      title: 'Voir le taux d’algues redescendre',
      action: `Continuez à racler jusqu’à ce que l’alerte sur les algues disparaisse : vitres couvertes à ${Math.round(ALGAE_LIGHT_TARGET_COVER * 100)} % au plus.`,
      why: `Sous ${Math.round(ALGAE_WATCH_COVERAGE * 100)} % de vitres couvertes, l’alerte disparaît. Avec ${ALGAE_LIGHT_LIMIT_HOURS} h d’éclairage et peu de nitrates, les algues ne repoussent plus (approximation de jeu).`,
      hint: 'Raclez les taches qui restent ; regardez aussi les vitres de côté et de derrière en tournant la caméra.',
      condition: { kind: 'algae-coverage-at-most', coverage: ALGAE_LIGHT_TARGET_COVER },
    },
  ],
  conclusion:
    'Trop de lumière nourrit les algues. On règle d’abord la durée d’éclairage, puis on nettoie les vitres : nettoyer sans changer la lumière ne fait que repousser le problème.',
};

/** Animaux de départ de « Le filtre encrassé » : un banc de néons. */
export const DIRTY_FILTER_POPULATION = [{ species: 'neon', count: 8 }] as const;

/**
 * Encrassement de l'éponge au départ, dans [0, 1] : presque bouchée, au-dessus du seuil de
 * l'alerte « Filtre encrassé » (`SPONGE_CLOGGED_ALERT`). Le filtre n'épure plus qu'à
 * `cloggingFactor(0,9)` ≈ 0,33 de son efficacité (`sim/sponge-clogging.ts`). Approximation de jeu.
 */
export const DIRTY_FILTER_START_SPONGE = 0.9;

/**
 * Encrassement à atteindre, condition « filtre propre » : 10 % au plus. Seul un rinçage y ramène
 * l'éponge (`rinseFilterInPlace`) ; ensuite, elle ne se réencrasse que d'un centième par jour
 * environ (approximation de jeu).
 */
export const DIRTY_FILTER_CLEAN_SPONGE = 0.1;

/**
 * Ammoniaque au départ, en mg/L : au-dessus du seuil « à surveiller » de la jauge (1 mg/L,
 * `COMPOUND_THRESHOLDS`), sous « mauvaise » (2,5). Approximation de jeu : l'eau chargée par des
 * jours d'éponge bouchée est posée au départ.
 */
export const DIRTY_FILTER_START_AMMONIA = 1.5;

/** Nitrites au départ, en mg/L : au-dessus du seuil « à surveiller » (0,25), sous « mauvaise » (0,625). */
export const DIRTY_FILTER_START_NITRITE = 0.5;

/** Ammoniaque à atteindre, en mg/L : la moitié du seuil « à surveiller ». */
export const DIRTY_FILTER_TARGET_AMMONIA = 0.5;

/** Nitrites à atteindre, en mg/L : moins de la moitié du seuil « à surveiller ». */
export const DIRTY_FILTER_TARGET_NITRITE = 0.1;

/**
 * « Le filtre encrassé » (`sim/filter-rinse.ts`, `sim/sponge-clogging.ts` ; `docs/SOINS.md` § 2,
 * « Cyclage » et « Éponge du filtre »). Bac tropical mûr à l'éponge presque bouchée, dont l'eau
 * est chargée en ammoniaque et en nitrites. On teste l'eau, on rince l'éponge dans l'eau du bac
 * (au robinet, le chlore tue la moitié des bactéries, approximation de jeu), puis le filtre, de
 * nouveau traversé, fait redescendre l'ammoniaque et les nitrites. Sans rinçage, la consigne
 * « filtre propre » ne se valide jamais et les nitrites restent au-dessus de leur seuil pendant
 * toute la séance (testé à gros pas, ADR 0214, lot 16).
 */
export const DIRTY_FILTER_SCENARIO: ClassroomScenario = {
  id: 'filtre-encrasse',
  title: 'Le filtre encrassé',
  level: 'intermediaire',
  durationMinutes: 20,
  goal: 'Comprendre pourquoi une éponge bouchée épure mal, et pourquoi on la rince en douceur : ses bactéries font disparaître l’ammoniaque puis les nitrites.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: DIRTY_FILTER_POPULATION,
    ammonia: DIRTY_FILTER_START_AMMONIA,
    nitrite: DIRTY_FILTER_START_NITRITE,
    spongeDirt: DIRTY_FILTER_START_SPONGE,
  },
  steps: [
    {
      id: 'test',
      title: 'Constater et tester l’eau',
      action:
        'Lisez les jauges NH₃/NH₄⁺ et NO₂⁻, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Le filtre n’a pas été nettoyé depuis longtemps : son éponge est encrassée à ${Math.round(DIRTY_FILTER_START_SPONGE * 100)} % (alerte « Filtre encrassé ») et l’eau est chargée, ammoniaque et nitrites dépassent le seuil « à surveiller ». Les bactéries du filtre ont besoin d’oxygène (UF/IFAS) : une éponge bouchée en laisse passer moins, et le filtre épure moins bien (approximation de jeu).`,
      hint: 'Lisez les jauges d’ammoniaque et de nitrites, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'rinse',
      title: 'Rincer l’éponge dans l’eau du bac',
      action:
        '« Entretien » en bas, puis « Entretenir le bac » : à l’étape « Le filtre », rincez l’éponge « Dans l’eau du bac ».',
      why: 'Rincée, l’éponge redevient propre et l’eau traverse de nouveau tout le filtre. Le chlore du robinet tue aussi ses bactéries : on la rince dans de l’eau retirée du bac. Dans le jeu, un rinçage au robinet en tue la moitié (approximation de jeu).',
      hint: 'Lancez « Entretenir le bac » dans le panneau Entretien et passez les étapes jusqu’au filtre : choisissez l’eau du bac, pas le robinet.',
      condition: { kind: 'sponge-dirt-at-most', dirt: DIRTY_FILTER_CLEAN_SPONGE },
    },
    {
      id: 'ammonia',
      title: 'Voir l’ammoniaque redescendre',
      action: `Laissez tourner le bac (vitesse ×4) ; suivez la courbe NH₃/NH₄⁺ jusqu’à ${frenchNumber(DIRTY_FILTER_TARGET_AMMONIA)} mg/L au plus.`,
      why: 'Les bactéries du filtre transforment l’ammoniaque en nitrites. Éponge rincée, l’eau les traverse de nouveau : l’ammoniaque baisse en un jour de jeu environ ; éponge bouchée, il en faudrait plusieurs (approximation de jeu).',
      hint: 'L’éponge est rincée : il suffit d’attendre. Accélérez le temps et suivez la courbe de l’ammoniaque.',
      condition: {
        kind: 'compound-at-most',
        compound: 'ammonia',
        mgPerLiter: DIRTY_FILTER_TARGET_AMMONIA,
      },
    },
    {
      id: 'nitrite',
      title: 'Voir les nitrites redescendre',
      action: `Continuez ; suivez la courbe NO₂⁻ jusqu’à ${frenchNumber(DIRTY_FILTER_TARGET_NITRITE)} mg/L au plus.`,
      why: 'D’autres bactéries du filtre transforment ensuite les nitrites en nitrates ; un changement d’eau fait baisser les nitrates (UF/IFAS).',
      hint: 'Les nitrites baissent après l’ammoniaque : laissez encore passer du temps.',
      condition: {
        kind: 'compound-at-most',
        compound: 'nitrite',
        mgPerLiter: DIRTY_FILTER_TARGET_NITRITE,
      },
    },
  ],
  conclusion:
    'Une éponge encrassée laisse passer moins d’eau vers ses bactéries : le filtre épure moins bien. On la rince régulièrement, mais en douceur : dans l’eau du bac, elle redevient propre et garde ses bactéries, qui font disparaître l’ammoniaque puis les nitrites.',
};

/** Scénarios proposés, dans l'ordre d'affichage. */
export const CLASSROOM_SCENARIOS: readonly ClassroomScenario[] = [
  NITROGEN_CYCLE_SCENARIO,
  OVERSTOCK_SCENARIO,
  HEATER_FAILURE_SCENARIO,
  PLANTS_NITRATE_SCENARIO,
  PH_DRIFT_SCENARIO,
  SICK_FISH_SCENARIO,
  ALGAE_LIGHT_SCENARIO,
  DIRTY_FILTER_SCENARIO,
  BACTERIA_STARTER_SCENARIO,
  VACATION_SCENARIO,
  NEWCOMER_SCENARIO,
  OVERFEEDING_SCENARIO,
  ROCK_SCENARIO,
  WINTER_SCENARIO,
  CURRENT_SCENARIO,
  NEWT_EGGS_SCENARIO,
  HEATWAVE_SCENARIO,
  FIN_ROT_SCENARIO,
  VELVET_SCENARIO,
  FUNGUS_SCENARIO,
  MOLT_SCENARIO,
  BUBBLE_NEST_SCENARIO,
  TAP_WATER_SCENARIO,
  DROPSY_SCENARIO,
  FRY_SCENARIO,
  QUARANTINE_SCENARIO,
  CATAPPA_SCENARIO,
  CARBON_SCENARIO,
  PH_DOSES_SCENARIO,
  GLASS_TAP_SCENARIO,
  SHRIMP_COLONY_SCENARIO,
  SLUDGE_SCENARIO,
  SCAVENGERS_SCENARIO,
  REEF_ANEMONES_SCENARIO,
  NIGHT_REST_SCENARIO,
  TRANSFER_SCENARIO,
  GRAZER_SCENARIO,
  TAP_RINSE_SCENARIO,
  LAMP_ALGAE_SCENARIO,
  WEEKEND_FEEDER_SCENARIO,
  HARD_WATER_SCENARIO,
  NITRATE_PLANTS_SCENARIO,
  LONELY_SCHOOL_SCENARIO,
  WHO_EATS_SCENARIO,
  DIET_SCENARIO,
  CRAMPED_GOLDFISH_SCENARIO,
];

/** Scénario d'identifiant `id`, `undefined` s'il n'existe pas. */
export function classroomScenarioById(id: string): ClassroomScenario | undefined {
  return CLASSROOM_SCENARIOS.find((scenario) => scenario.id === id);
}
