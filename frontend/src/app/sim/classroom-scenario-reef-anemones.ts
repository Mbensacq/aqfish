import type { ClassroomScenario } from './classroom-scenario';
import { FOOD_PER_DROP } from './food';
import { speciesSheet } from './species-sheet';
import { WATER_CHANGE_SHARE, WATER_TEMPERATURES } from './water';
import { COMPOUND_THRESHOLDS } from './water-quality';

/**
 * Scénario « Le récif et ses anémones » (#1275, ADR 0214, épopée v1.59 « Classe : observer avant
 * d'agir ») : les anémones du récif (`sim/anemones.ts`, ADR 0041) accueillent les poissons-clowns
 * (`SpeciesDefinition.anemone`), qui y reviennent et s'y réfugient. À part de
 * `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la liste des
 * scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1275) : les anémones et les coraux sont tirés de la graine du
 * monde, en nombre fixé par l'environnement ; l'élève ne peut ni en poser ni en retirer, et
 * aucun invertébré fixé ne s'ajoute par le panneau Population. Le bac de départ a donc ses
 * anémones, mais **sans hôte** : le geste est d'y installer un couple de poissons-clowns
 * (`anemone-guests-at-least`), une fois l'eau ramenée dans la plage. Une consigne ne peut pas être
 * vraie sur le bac de départ (`validateScenario`) : la vérification de l'eau porte donc sur des
 * nitrates de départ un peu hauts, qu'un changement d'eau ramène sous le seuil.
 */

/** Animaux de départ : les chirurgiens bleus du récif par défaut, aucun poisson-clown. */
export const REEF_ANEMONES_POPULATION = [{ species: 'chirurgien', count: 4 }] as const;

/** Poissons-clowns à installer : un couple. */
export const REEF_ANEMONES_GUESTS = 2;

/**
 * Nitrates au départ, en mg/L : un récif qu'on n'a pas changé depuis un moment, juste au-dessus
 * du seuil « à surveiller » (`COMPOUND_THRESHOLDS`) ; un changement d'eau de
 * `WATER_CHANGE_SHARE` les ramène à 17,5 mg/L, sous le seuil (testé, approximation de jeu).
 */
export const REEF_ANEMONES_START_NITRATE = 25;

/** Part de l'eau remplacée par un changement d'eau, en pour cent (affichée). */
export const REEF_ANEMONES_CHANGE_PERCENT = Math.round(WATER_CHANGE_SHARE * 100);

/** Nitrates à ne pas dépasser, en mg/L : le seuil « à surveiller » de la jauge. */
export const REEF_ANEMONES_MAX_NITRATE = COMPOUND_THRESHOLDS.nitrate.watch;

/** Température de l'eau du récif, en °C (`WATER_TEMPERATURES`). */
export const REEF_ANEMONES_TEMPERATURE = WATER_TEMPERATURES.recif;

/** Plage de température préférée du poisson-clown (fiche de l'espèce, approximation de jeu). */
export const CLOWN_PREFERRED = speciesSheet('clown').temperaturePreferred.value;

/** Ration du premier repas, en granulés : un seul clic sur « Nourrir ». */
export const REEF_ANEMONES_RATION = FOOD_PER_DROP;

/**
 * « Le récif et ses anémones » (ADR 0041 : anémones et poissons-clowns). Récif mûr, quatre
 * chirurgiens bleus, deux anémones sans poisson-clown, nitrates « à surveiller ». On mesure l'eau,
 * on ramène les nitrates sous le seuil par un changement d'eau, on installe un couple de
 * poissons-clowns, puis on les nourrit d'un seul clic. Ajouter un autre poisson ou une crevette
 * nettoyeuse laisse la consigne d'installation fausse ; installer les poissons-clowns sans changer
 * l'eau laisse la vérification de l'eau fausse ; une poignée de nourriture laisse la ration
 * fausse : le scénario ne se termine pas (testé).
 */
export const REEF_ANEMONES_SCENARIO: ClassroomScenario = {
  id: 'recif-anemones',
  title: 'Le récif et ses anémones',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Voir à quoi servent les anémones du récif : un abri pour les poissons-clowns, qu’on installe en gardant une eau propre.',
  start: {
    environment: 'recif',
    newFilter: false,
    population: REEF_ANEMONES_POPULATION,
    nitrate: REEF_ANEMONES_START_NITRATE,
  },
  steps: [
    {
      id: 'test',
      title: 'Mesurer l’eau du récif',
      action:
        'Repérez les deux anémones sur le sable, notez les nitrates (jauge NO₃⁻) et la température, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Les anémones sont des animaux fixés, cousins des coraux : elles restent à leur place et attrapent leur nourriture avec leurs tentacules. Un récif demande une eau stable : ${REEF_ANEMONES_TEMPERATURE} °C ici, et des nitrates bas. Ils sont à ${REEF_ANEMONES_START_NITRATE} mg/L : on mesure avant d’ajouter un animal.`,
      hint: 'La température et la jauge des nitrates sont en haut du tableau de bord ; puis, dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'water',
      title: 'Ramener l’eau dans la plage',
      action: `Réglages, Eau et matériel : « Changer l’eau », puis vérifiez la jauge NO₃⁻ : sous ${REEF_ANEMONES_MAX_NITRATE} mg/L.`,
      why: `Au-dessus de ${REEF_ANEMONES_MAX_NITRATE} mg/L, la jauge des nitrates est « à surveiller ». Le filtre ne les retire pas ; un changement d’eau remplace ${REEF_ANEMONES_CHANGE_PERCENT} % de l’eau et en retire autant. Seuil d’observation : approximation de jeu.`,
      hint: 'Un seul changement d’eau suffit ici ; suivez la jauge des nitrates.',
      condition: {
        kind: 'compound-at-most',
        compound: 'nitrate',
        mgPerLiter: REEF_ANEMONES_MAX_NITRATE,
      },
    },
    {
      id: 'guests',
      title: 'Installer un couple de poissons-clowns',
      action: `Réglages, Population : ajoutez ${REEF_ANEMONES_GUESTS} poissons-clowns, puis regardez où ils vont.`,
      why: `Le poisson-clown vit dans une anémone : il reste près de ses tentacules et s’y cache au moindre danger. Les autres poissons du récif ne s’y attachent pas. Dans ce jeu, les poissons-clowns se répartissent par quatre entre les anémones ; ils sont bien entre ${CLOWN_PREFERRED.min} et ${CLOWN_PREFERRED.max} °C (approximation de jeu).`,
      hint: 'Dans Population, augmentez « Poisson-clown » de deux crans. Un chirurgien ou une crevette nettoyeuse de plus ne s’installe pas dans une anémone.',
      condition: { kind: 'anemone-guests-at-least', count: REEF_ANEMONES_GUESTS },
    },
    {
      id: 'feed',
      title: 'Nourrir sans excès',
      action: 'Bouton « Nourrir » ou touche G, un seul clic.',
      why: 'Deux poissons de plus, c’est plus de déchets : ce qui n’est pas mangé pourrit et devient de l’ammoniaque, puis des nitrates. Une petite ration, presque toute mangée, garde l’eau propre (approximation de jeu).',
      hint: 'Un seul clic sur « Nourrir » ; après une poignée, attendez le lendemain de jeu.',
      condition: { kind: 'ration-at-most', pellets: REEF_ANEMONES_RATION },
    },
  ],
  conclusion:
    'Les anémones sont l’abri des poissons-clowns, qui ne s’en éloignent guère. On n’ajoute des animaux à un récif qu’avec une eau mesurée et dans la plage, et on les nourrit avec mesure pour qu’elle le reste. Dans ce jeu, les anémones font partie du décor : on ne peut pas en ajouter.',
};
