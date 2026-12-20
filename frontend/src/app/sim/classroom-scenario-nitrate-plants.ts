import { ALGAE_NITRATE_LIMIT, ALGAE_WATCH_COVERAGE } from './algae';
import type { ClassroomScenario } from './classroom-scenario';
import { PLANT_UPTAKE_MG_N_PER_M2_DAY } from './plant-uptake';
import { frenchNumber } from './species-sheet';

/**
 * Scénario « Les plantes qui boivent les nitrates » (#1291, ADR 0214, épopée v1.60 « Classe : les
 * machines et le rythme du bac ») : des plantes à forte absorption retirent les nitrates
 * (`sim/plant-uptake.ts`) et disputent l'azote aux algues (`sim/algae-competition.ts`, ADR 0197).
 * « Les plantes et les nitrates » (#1118) montre que des plantes font baisser les nitrates ; ici,
 * le type de plante est le geste, et les algues le témoin : au-dessus de
 * `ALGAE_NITRATE_LIMIT` (20 mg/L), elles poussent. À part de `sim/classroom-scenarios.ts`, qui
 * approche de la limite de taille des fichiers ; la liste des scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1291) : les algues posées ne reculent pas d'elles-mêmes, elles
 * cessent seulement de pousser (seuls la raclette et les brouteurs les retirent). La vérification
 * lit donc des nitrates passés sous le seuil des algues **et** des vitres restées sous une
 * couverture modeste (`nitrate-algae-at-most`), pas des algues qui disparaissent. Les plantes
 * flottantes absorbent le plus (Reddy et De Busk 1985) : dix radeaux de salvinia terminent le
 * scénario en cinq jours de jeu ; douze touffes, plantes lentes, ne le terminent pas en sept
 * (testé), les nitrates continuant de monter.
 */

/** Animaux de départ : six néons, qui produisent l'azote du bac. */
export const NITRATE_PLANTS_POPULATION = [{ species: 'neon', count: 6 }] as const;

/**
 * Nitrates au départ, en mg/L : au-dessus du seuil de pousse des algues (`ALGAE_NITRATE_LIMIT`),
 * un bac sans plantes qu'on n'a pas changé depuis un moment (approximation de jeu).
 */
export const NITRATE_PLANTS_START_NITRATE = 24;

/**
 * Couverture des vitres au départ : chaque plaque à 10 %, des algues naissantes, visibles
 * (au-dessus de `ALGAE_VISIBLE_COVERAGE`, 5 %) mais sous l'alerte « prolifération ».
 */
export const NITRATE_PLANTS_START_COVER = 0.1;

/** Plantes à poser. */
export const NITRATE_PLANTS_TO_ADD = 10;

/** Nitrates à atteindre, en mg/L : le seuil sous lequel les nitrates ne nourrissent plus les algues. */
export const NITRATE_PLANTS_TARGET_NITRATE = ALGAE_NITRATE_LIMIT;

/**
 * Couverture à ne pas dépasser : 20 %, sous l'alerte « prolifération » (`ALGAE_WATCH_COVERAGE`) ;
 * sans plante forte, les algues la dépassent en trois jours de jeu (testé).
 */
export const NITRATE_PLANTS_TARGET_COVER = 0.2;

/** Jours de jeu, depuis le départ, avant la vérification. */
export const NITRATE_PLANTS_WAIT_DAYS = 3;

/** Absorption d'azote par type de plante, en mg par m² et par jour (affichée). */
export const NITRATE_PLANTS_UPTAKE = PLANT_UPTAKE_MG_N_PER_M2_DAY;

/** Couvertures en pour cent (affichées). */
export const NITRATE_PLANTS_START_PERCENT = Math.round(NITRATE_PLANTS_START_COVER * 100);
export const NITRATE_PLANTS_TARGET_PERCENT = Math.round(NITRATE_PLANTS_TARGET_COVER * 100);
export const NITRATE_PLANTS_WATCH_PERCENT = Math.round(ALGAE_WATCH_COVERAGE * 100);

/**
 * « Les plantes qui boivent les nitrates » (`docs/ECOSYSTEME.md` § 2 et § 3.3 ; ADR 0175,
 * ADR 0197). Bac tropical mûr sans plantes, six néons, nitrates à 24 mg/L, algues naissantes. On
 * mesure l'eau, on pose au moins dix plantes, flottantes de préférence, on laisse passer trois
 * jours de jeu en nourrissant, puis on vérifie que les nitrates sont passés sous 20 mg/L et que
 * les algues sont restées sous 20 %. Des plantes lentes seules ne terminent pas le scénario
 * (testé).
 */
export const NITRATE_PLANTS_SCENARIO: ClassroomScenario = {
  id: 'plantes-boivent-nitrates',
  title: 'Les plantes qui boivent les nitrates',
  level: 'intermediaire',
  durationMinutes: 30,
  goal: 'Choisir des plantes qui prennent l’azote de l’eau avant les algues, et voir baisser les nitrates sans que les algues s’étendent.',
  start: {
    environment: 'tropical',
    newFilter: false,
    withoutPlants: true,
    population: NITRATE_PLANTS_POPULATION,
    nitrate: NITRATE_PLANTS_START_NITRATE,
    algae: NITRATE_PLANTS_START_COVER,
  },
  steps: [
    {
      id: 'measure',
      title: 'Mesurer les nitrates',
      action:
        'Notez les nitrates (jauge NO₃⁻) et repérez les taches vertes sur les vitres ; puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Les nitrates sont à ${NITRATE_PLANTS_START_NITRATE} mg/L : au-dessus de ${NITRATE_PLANTS_TARGET_NITRATE} mg/L, ils nourrissent les algues, déjà posées à ${NITRATE_PLANTS_START_PERCENT} % sur les vitres (approximation de jeu). Le filtre ne retire pas les nitrates ; les plantes et les changements d’eau, si.`,
      hint: 'Lisez la jauge des nitrates, puis dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'plant',
      title: 'Planter des plantes gourmandes',
      action: `Réglages, Décor : « Éditer le décor », puis posez au moins ${NITRATE_PLANTS_TO_ADD} plantes. Choisissez la « Salvinia flottante » : c’est elle qui boit le plus.`,
      why: `Toutes les plantes ne boivent pas autant : une couverture de salvinia flottante prend ${NITRATE_PLANTS_UPTAKE.flottante} mg d’azote par m² et par jour, une plante à tige rapide comme l’égéria ${NITRATE_PLANTS_UPTAKE.rapide} (Reddy et De Busk 1985), une touffe lente bien moins (${frenchNumber(NITRATE_PLANTS_UPTAKE.lente)}, approximation de jeu).`,
      hint: 'Dans l’éditeur de décor, choisissez « Salvinia flottante », puis cliquez dans le bac pour la poser ; recommencez jusqu’au compte demandé.',
      condition: { kind: 'plants-at-least', count: NITRATE_PLANTS_TO_ADD },
    },
    {
      id: 'wait',
      title: 'Laisser les plantes boire',
      action: `Laissez tourner le bac (vitesse ×4) pendant ${NITRATE_PLANTS_WAIT_DAYS} jours de jeu au moins, une petite ration par jour ; suivez la courbe NO₃⁻.`,
      why: 'Les plantes rapides et flottantes prennent l’azote au moment où il arrive, avant les algues : celles-ci poussent moins, même avant que les nitrates aient baissé (méthode Walstad).',
      hint: 'Accélérez le temps et nourrissez les néons une fois par jour de jeu ; ne changez pas l’eau, pour voir ce que font les plantes seules.',
      condition: { kind: 'days-elapsed-at-least', days: NITRATE_PLANTS_WAIT_DAYS },
    },
    {
      id: 'check',
      title: 'Vérifier les nitrates et les algues',
      action: `La consigne se coche quand les nitrates sont à ${NITRATE_PLANTS_TARGET_NITRATE} mg/L au plus et les vitres couvertes à ${NITRATE_PLANTS_TARGET_PERCENT} % au plus, en même temps.`,
      why: `Sous ${NITRATE_PLANTS_TARGET_NITRATE} mg/L, les nitrates ne nourrissent plus les algues : elles cessent de s’étendre. Avec des touffes lentes seulement, les nitrates continuent de monter et les algues dépassent l’alerte « prolifération » (${NITRATE_PLANTS_WATCH_PERCENT} %).`,
      hint: 'Si la consigne reste fausse, ajoutez des plantes flottantes et laissez encore tourner le bac ; les algues déjà posées ne partent qu’à la raclette.',
      condition: {
        kind: 'nitrate-algae-at-most',
        nitrate: NITRATE_PLANTS_TARGET_NITRATE,
        coverage: NITRATE_PLANTS_TARGET_COVER,
      },
    },
  ],
  conclusion:
    'Des plantes gourmandes, flottantes surtout, prennent l’azote avant les algues : les nitrates baissent et les algues cessent de s’étendre. Des plantes lentes ne suffisent pas, et aucune plante ne remplace tout à fait les changements d’eau.',
};
