import type { ClassroomScenario } from './classroom-scenario';
import { DEFICIENCY_STEP, DEFICIENCY_THRESHOLD } from './food-deficiency';
import { DEFICIENCY_RELIEVED } from './scenario-deficiency';
import type { SpeciesId } from './species';
import { speciesSheet } from './species-sheet';

/**
 * Scénario « Chacun son régime » (#1304, ADR 0214, épopée v1.61 « Classe : qui vit avec qui ») :
 * des otocinclus, herbivores, ont été nourris de proies congelées et souffrent d'une carence. On
 * lit le régime sur la fiche, on choisit une nourriture végétale et on nourrit quelques jours,
 * jusqu'à ce que la carence redescende. À part de `sim/classroom-scenarios.ts`, qui approche de
 * la limite de taille des fichiers ; la liste des scénarios l'y reprend.
 *
 * Règles de la simulation, inchangées (`sim/food-deficiency.ts`, ADR 0196) : seule la nourriture
 * **animale** (proies, artémias, daphnies) donne une carence à un herbivore ; les aliments mixtes
 * (paillettes, granulés) n'en donnent pas et la résorbent comme les végétaux. Les textes ne
 * présentent donc jamais les paillettes comme une cause de carence.
 *
 * Adaptation à la simulation (#1304) : un poisson ne mange que s'il a faim, et un granulé
 * non mangé finit par se décomposer. Un seul repas par
 * jour, même de trois ou quatre dépôts, laissait au moins un otocinclus au-dessus du seuil visé
 * après trois jours ; deux repas par jour de jeu, de deux dépôts
 * chacun, les nourrissent tous en trois jours de jeu au pas fin (testé). Les otocinclus sont
 * seuls dans le bac : aucun nageur rapide ne leur prend les pastilles (#1308).
 */

/** Herbivores du bac de départ : l'otocinclus, herbivore d'après sa fiche. */
export const DIET_SPECIES: SpeciesId = 'otocinclus';

/** Otocinclus au départ : le groupe minimal de leur fiche. */
export const DIET_START_COUNT = speciesSheet(DIET_SPECIES).minGroup.value;

/** Granulés de proies congelées déjà mangés par chaque otocinclus avant la séance. */
export const DIET_PREY_MEALS = 3;

/**
 * Carence de chaque otocinclus au départ : celle de `DIET_PREY_MEALS` granulés inadaptés
 * (`DEFICIENCY_STEP` chacun), au-dessus du seuil de souffrance `DEFICIENCY_THRESHOLD`.
 */
export const DIET_START_DEFICIENCY = DIET_PREY_MEALS * DEFICIENCY_STEP;

/**
 * Carence sous laquelle plus aucun otocinclus ne souffre : un quart de pas sous le seuil de
 * souffrance. La carence avance par pas entiers depuis le départ (0,6 puis 0,4) : 0,45 se lit
 * « sous 50 % » sans dépendre de l'arrondi de 0,6 − 0,2 en virgule flottante.
 */
export const DIET_RELIEF = DEFICIENCY_THRESHOLD - DEFICIENCY_STEP / 4;

/** Carence visée : un pas sous le seuil de souffrance (`DEFICIENCY_RELIEVED`). */
export const DIET_TARGET = DEFICIENCY_RELIEVED;

/** Seuil de souffrance, en pour cent (textes). */
export const DIET_THRESHOLD_PERCENT = Math.round(DEFICIENCY_THRESHOLD * 100);

/** Carence sous laquelle plus aucun ne souffre, en pour cent (textes). */
export const DIET_RELIEF_PERCENT = Math.round(DIET_RELIEF * 100);

/** Carence visée, en pour cent (textes). */
export const DIET_TARGET_PERCENT = Math.round(DIET_TARGET * 100);

/** Jours de jeu de repas végétaux, depuis le début, avant le relevé. */
export const DIET_DAYS = 2;

/**
 * « Chacun son régime » (`sim/food-deficiency.ts`, ADR 0196). Bac tropical mûr, six otocinclus
 * déjà carencés. On lit le régime sur la fiche et on nourrit d'une nourriture végétale jusqu'à ce
 * qu'aucun ne souffre, on continue jusqu'au deuxième jour de jeu, puis on relève la carence la
 * plus forte. Des proies la laissent
 * fausse ; retirer les otocinclus ou en ajouter un sain aussi (testé).
 */
export const DIET_SCENARIO: ClassroomScenario = {
  id: 'chacun-son-regime',
  title: 'Chacun son régime',
  level: 'decouverte',
  durationMinutes: 20,
  goal: 'Lire le régime d’un animal sur sa fiche, choisir une nourriture qui lui convient, et voir une carence alimentaire se résorber.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: [{ species: DIET_SPECIES, count: DIET_START_COUNT }],
    herbivoreDeficiency: DIET_START_DEFICIENCY,
  },
  steps: [
    {
      id: 'read',
      title: 'Lire le régime et choisir la nourriture',
      action:
        'Bouton « Wiki » : sur la fiche de l’otocinclus, lisez la ligne « Régime ». Choisissez ensuite une nourriture végétale à côté de « Nourrir » (pastilles végétales, flocons de spiruline ou légumes blanchis), puis nourrissez une fois. La consigne se coche au premier repas, quelle que soit la nourriture : la suivante, elle, ne se coche que si la carence recule.',
      why: `L’otocinclus est herbivore (Seriously Fish). Nourri de proies congelées, ${DIET_PREY_MEALS} repas de suite, il souffre d’une carence : il nage moins vite et ses couleurs ternissent. Seule la nourriture animale donne cette carence à un herbivore.`,
      hint: 'Le type de nourriture se choisit avec le bouton placé à côté de « Nourrir » ; la famille végétale convient à un herbivore.',
      condition: { kind: 'fed' },
    },
    {
      id: 'relief',
      title: 'Voir la carence reculer',
      action: `Laissez tourner le bac (vitesse ×4) et donnez la même nourriture végétale matin et soir, deux fois à chaque repas, avec le bouton « Nourrir » ou la touche G. La consigne se coche quand plus aucun otocinclus ne souffre : carence la plus forte à ${DIET_RELIEF_PERCENT} % au plus, sous le seuil de ${DIET_THRESHOLD_PERCENT} %.`,
      why: 'Chaque granulé végétal mangé résorbe un peu de la carence. Un poisson ne mange que s’il a faim : des repas réguliers nourrissent tout le groupe, une grosse ration finit au fond (approximation de jeu).',
      hint: 'Pas de proies : chaque granulé animal fait remonter la carence. Les paillettes, mixtes, la résorbent aussi, mais plus lentement : la séance peut ne pas suffire.',
      condition: { kind: 'deficiency-at-most', deficiency: DIET_RELIEF },
    },
    {
      id: 'keep',
      title: 'Garder le régime végétal',
      action: `Continuez les repas végétaux, matin et soir : la consigne se coche après ${DIET_DAYS} jours de jeu depuis le début du scénario.`,
      why: 'Un animal qui ne souffre plus n’est pas encore remis : sa carence ne redescend que d’un cran à chaque granulé adapté (approximation de jeu).',
      hint: 'Rien de nouveau : gardez la même nourriture et le même rythme de repas.',
      condition: { kind: 'days-elapsed-at-least', days: DIET_DAYS },
    },
    {
      id: 'check',
      title: 'Relever la carence',
      action: `La consigne se coche quand la carence la plus forte des otocinclus est redescendue à ${DIET_TARGET_PERCENT} % au plus, sous le seuil de souffrance de ${DIET_THRESHOLD_PERCENT} %. Continuez les repas végétaux tant qu’elle ne l’est pas.`,
      why: 'Un seul otocinclus encore carencé suffit à laisser la consigne fausse : on soigne tout le groupe, pas seulement ceux qui mangent les premiers.',
      hint: 'Si la consigne reste fausse, continuez les repas avec le bouton « Nourrir » ou la touche G, qui déposent la nourriture au centre du bac. N’ajoutez pas d’autres poissons : ils prendraient les pastilles.',
      condition: { kind: 'deficiency-at-most', deficiency: DIET_TARGET },
    },
  ],
  conclusion:
    'La nourriture se choisit d’après le régime de la fiche : des proies affaiblissent un herbivore, alors que des végétaux le remettent d’aplomb. On lit la fiche de l’animal avant d’acheter sa nourriture.',
};
