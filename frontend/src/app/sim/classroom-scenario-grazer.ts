import { ALGAE_WATCH_COVERAGE } from './algae';
import type { ClassroomScenario } from './classroom-scenario';
import { LAMP_MIN_HOURS } from './lamp';

/**
 * Scénario « Le brouteur et la plante fragile » (#1278, ADR 0214, épopée v1.59 « Classe : observer
 * avant d'agir ») : régler une prolifération d'algues sans abîmer une plante exigeante. Un
 * brouteur d'algues (`sim/grazing.ts` : néritine, otocinclus, ancistrus, crevette cerise) râpe les
 * plaques des vitres ; une plante à fort besoin de lumière, la ludwigia (`sim/plant-light.ts`),
 * continue de pousser à côté. « Trop de lumière, trop d'algues » (#1145) porte sur la lampe et la
 * raclette, « Les nettoyeurs du fond » (#1274) sur les restes : ici, le geste est l'ajout d'un
 * brouteur, et la lampe est le piège. À part de `sim/classroom-scenarios.ts`, qui approche de la
 * limite de taille des fichiers ; la liste des scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1278) : les brouteurs d'algues du jeu ne mangent aucune plante
 * (seuls le poisson rouge et le koï en grignotent, absents du bac tropical). La plante fragile ne
 * souffre donc que du mauvais geste : baisser l'éclairage pour « affamer » les algues. Les nitrates
 * sont bas, les algues ne repoussent déjà plus ; à `LAMP_MIN_HOURS`, celles qui sont posées restent
 * et la ludwigia ne pousse plus (testé).
 */

/** Animaux de départ : huit néons, aucun brouteur d'algues. */
export const GRAZER_POPULATION = [{ species: 'neon', count: 8 }] as const;

/** Plante fragile de départ : la ludwigia rampante, plante à tige à fort besoin de lumière. */
export const GRAZER_FRAGILE_PLANT = 'ludwigia';

/**
 * Couverture des vitres au départ : chaque plaque à 40 %, au-dessus de l'alerte « prolifération »
 * (`ALGAE_WATCH_COVERAGE`, 25 %) ; quelques jours d'algues, résumés au départ.
 */
export const GRAZER_START_COVER = 0.4;

/**
 * Nitrates au départ, en mg/L : sous le seuil de pousse des algues (`ALGAE_NITRATE_LIMIT`,
 * 20 mg/L). À l'éclairage par défaut, les algues ne repoussent pas : seul le broutage les retire.
 */
export const GRAZER_START_NITRATE = 10;

/** Brouteurs à ajouter : un seul suffit à voir le geste. */
export const GRAZER_WANTED = 1;

/**
 * Couverture à atteindre : 15 %, sous l'alerte « prolifération ». Les deux plaques d'algues dures
 * (`HARD_ALGAE_PATCHES`) restent à la crevette cerise et à l'otocinclus, qui n'en viennent pas à
 * bout : 10 % au plus, sous le seuil ; chaque brouteur du bac y arrive dans la séance (testé).
 */
export const GRAZER_TARGET_COVER = 0.15;

/**
 * Pousse de la ludwigia à atteindre, en voxels : un peu plus d'un jour de jeu de pousse à
 * l'éclairage par défaut (approximation de jeu, testé) ; à l'éclairage minimal, jamais.
 */
export const GRAZER_FRAGILE_GROWTH = 5;

/** Jours de jeu à laisser passer avant de vérifier. */
export const GRAZER_WAIT_DAYS = 1;

/** Éclairage minimal de la lampe, en heures par jour (affiché : le mauvais geste). */
export const GRAZER_LAMP_MIN_HOURS = LAMP_MIN_HOURS;

/** Couvertures de départ et à atteindre, en pour cent (affichées). */
export const GRAZER_START_PERCENT = Math.round(GRAZER_START_COVER * 100);
export const GRAZER_TARGET_PERCENT = Math.round(GRAZER_TARGET_COVER * 100);

/** Seuil de l'alerte « prolifération », en pour cent (affiché). */
export const GRAZER_WATCH_PERCENT = Math.round(ALGAE_WATCH_COVERAGE * 100);

/**
 * « Le brouteur et la plante fragile » (`docs/ECOSYSTEME.md` § 3.3, brouteurs ; ADR 0179, ADR
 * 0197). Bac tropical mûr, huit néons, les vitres couvertes d'algues, une ludwigia parmi les
 * plantes, aucun brouteur. On relève les algues, on ajoute un brouteur, on laisse passer un jour
 * de jeu, puis on vérifie que les algues ont reculé et que la ludwigia a poussé. Baisser la lampe
 * à la place, ou en plus, laisse la vérification fausse : le scénario ne se termine pas (testé).
 */
export const GRAZER_SCENARIO: ClassroomScenario = {
  id: 'brouteur-plante',
  title: 'Le brouteur et la plante fragile',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Régler des algues avec un brouteur, sans abîmer une plante qui a besoin de beaucoup de lumière : comparer ce geste à celui qui coupe la lumière.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: GRAZER_POPULATION,
    algae: GRAZER_START_COVER,
    nitrate: GRAZER_START_NITRATE,
    fragilePlant: GRAZER_FRAGILE_PLANT,
  },
  steps: [
    {
      id: 'measure',
      title: 'Relever les algues',
      action:
        'Tournez autour du bac : comptez les taches vertes sur les vitres et repérez la ludwigia parmi les plantes. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Les vitres sont couvertes d’algues à ${GRAZER_START_PERCENT} %, au-dessus de l’alerte « prolifération » (${GRAZER_WATCH_PERCENT} %). Les nitrates sont bas et la lampe à son réglage normal : les algues ne repoussent plus, mais celles qui sont là restent. On relève avant d’agir.`,
      hint: 'Faites tourner la vue pour voir toutes les vitres, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'add',
      title: 'Ajouter un brouteur d’algues',
      action:
        'Réglages, Population : ajoutez une néritine, un otocinclus, un ancistrus ou une crevette cerise. Ne touchez pas à l’éclairage.',
      why: `Ces animaux râpent les algues des vitres et du décor quand ils ont faim. Couper la lumière semble plus simple, mais la ludwigia a besoin de beaucoup de lumière : à ${GRAZER_LAMP_MIN_HOURS} h par jour, elle ne pousse plus, et les algues déjà posées ne partent pas pour autant (approximation de jeu).`,
      hint: 'Dans Population, augmentez d’un cran une espèce qui mange les algues. Un néon de plus ne broute pas.',
      condition: { kind: 'grazer-balance', grazers: GRAZER_WANTED, coverage: 1, growth: 0 },
    },
    {
      id: 'wait',
      title: 'Laisser brouter',
      action: `Laissez tourner le bac (vitesse ×4) pendant ${GRAZER_WAIT_DAYS} jour de jeu, une petite ration par jour ; regardez le brouteur sur les vitres.`,
      why: 'Un brouteur mange par petites bouchées, réparties sur les taches qu’il peut atteindre : les algues reculent peu à peu, pas d’un coup comme sous la raclette. Les plantes, elles, continuent de pousser à la lumière.',
      hint: 'Accélérez le temps et suivez le brouteur ; les taches pâlissent l’une après l’autre.',
      condition: { kind: 'days-elapsed-at-least', days: GRAZER_WAIT_DAYS },
    },
    {
      id: 'check',
      title: 'Vérifier les algues et la plante',
      action: `La consigne se coche quand les vitres ne sont plus couvertes qu’à ${GRAZER_TARGET_PERCENT} % au plus et que la ludwigia a gagné ${GRAZER_FRAGILE_GROWTH} voxels de pousse.`,
      why: 'Le brouteur a fait reculer les algues sans toucher la ludwigia : dans ce jeu, les brouteurs d’algues ne mangent aucune plante. La crevette cerise et l’otocinclus laissent les taches dures, assez peu pour lever l’alerte (approximation de jeu).',
      hint: 'Laissez encore tourner le bac sans changer l’éclairage ; regardez la ludwigia grandir vers la surface.',
      condition: {
        kind: 'grazer-balance',
        grazers: GRAZER_WANTED,
        coverage: GRAZER_TARGET_COVER,
        growth: GRAZER_FRAGILE_GROWTH,
      },
    },
  ],
  conclusion:
    'Le brouteur a réglé les algues et la plante fragile a continué de pousser. Couper la lumière aurait laissé les algues en place et arrêté la ludwigia : on choisit le geste qui traite le problème sans en créer un autre.',
};
