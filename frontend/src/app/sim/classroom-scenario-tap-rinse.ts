import type { ClassroomScenario } from './classroom-scenario';
import { TAP_RINSE_LOSS } from './filter-rinse';
import { SPONGE_CLOGGED_ALERT } from './sponge-clogging';

/**
 * Scénario « Le filtre qu'on ne rince pas au robinet » (#1287, ADR 0214, épopée v1.60 « Classe :
 * les machines et le rythme du bac ») : rincer une éponge encrassée sans perdre le filtre
 * biologique. L'éponge se rince dans l'eau retirée du bac (`sim/filter-rinse.ts`, #606) : au
 * robinet, le chlore tue une part de ses bactéries. « Le filtre encrassé » (#1149) suit l'eau qui
 * s'épure une fois l'éponge rincée, et se coche aussi après un rinçage au robinet ; ici, c'est le
 * choix de l'eau de rinçage qui compte, vérifié par la condition `sponge-clean-bacteria-kept`
 * (`sim/scenario-sponge-rinse.ts`). À part de `sim/classroom-scenarios.ts`, qui approche de la
 * limite de taille des fichiers ; la liste des scénarios l'y reprend.
 *
 * Adaptation à la simulation (#1287) : le jeu ne modélise ni le frottage de l'éponge ni un
 * changement de toute l'eau. Les mauvais gestes jouables sont le rinçage au robinet (bactéries
 * réduites de moitié, des semaines de jeu pour se repeupler) et l'absence de rinçage (éponge
 * encrassée) ; un changement d'eau ne touche pas l'éponge. Aucun ne termine le scénario (testé).
 */

/** Animaux de départ : huit néons, comme les autres bacs tropicaux de la classe. */
export const TAP_RINSE_POPULATION = [{ species: 'neon', count: 8 }] as const;

/**
 * Encrassement de l'éponge au départ, dans [0, 1] : 80 %, au-dessus de l'alerte « Filtre
 * encrassé » (`SPONGE_CLOGGED_ALERT`, 50 %) ; des semaines sans rinçage, résumées au départ.
 */
export const TAP_RINSE_START_SPONGE = 0.8;

/**
 * Encrassement à atteindre puis à garder, au plus : 10 %. Un rinçage, dans l'une ou l'autre eau,
 * ramène l'éponge à 0 ; le bac de départ la réencrasse de bien moins en un jour de jeu (testé).
 */
export const TAP_RINSE_CLEAN_SPONGE = 0.1;

/**
 * Maturité du filtre à garder, au moins : 90 %. Le filtre part mûr (100 %) ; un rinçage au robinet
 * le ramène à 50 % (`TAP_RINSE_LOSS`), et il lui faut plus de deux semaines de jeu pour revenir à
 * 90 % (`sim/filter-maturation.ts`, testé), bien au-delà de la séance.
 */
export const TAP_RINSE_KEPT_MATURITY = 0.9;

/** Jours de jeu à laisser passer avant de vérifier. */
export const TAP_RINSE_WAIT_DAYS = 1;

/** Grandeurs affichées, en pour cent entiers. */
export const TAP_RINSE_START_PERCENT = Math.round(TAP_RINSE_START_SPONGE * 100);
export const TAP_RINSE_CLEAN_PERCENT = Math.round(TAP_RINSE_CLEAN_SPONGE * 100);
export const TAP_RINSE_KEPT_PERCENT = Math.round(TAP_RINSE_KEPT_MATURITY * 100);
export const TAP_RINSE_ALERT_PERCENT = Math.round(SPONGE_CLOGGED_ALERT * 100);
export const TAP_RINSE_LOSS_PERCENT = Math.round(TAP_RINSE_LOSS * 100);

/** Condition des consignes « rincer » et « vérifier ». */
const RINSED_GENTLY = {
  kind: 'sponge-clean-bacteria-kept',
  dirt: TAP_RINSE_CLEAN_SPONGE,
  maturity: TAP_RINSE_KEPT_MATURITY,
} as const;

/**
 * « Le filtre qu'on ne rince pas au robinet » (`docs/SOINS.md`, entretien du filtre ; ADR 0140).
 * Bac tropical mûr, huit néons, l'éponge du filtre encrassée. On lit l'encrassement, on rince
 * l'éponge dans l'eau du bac pendant la séance d'entretien, on laisse passer un jour de jeu, puis
 * on vérifie que l'éponge est propre et que le filtre garde ses bactéries. Rincer au robinet, ou
 * ne pas rincer, laisse la consigne fausse : le scénario ne se termine pas (testé).
 */
export const TAP_RINSE_SCENARIO: ClassroomScenario = {
  id: 'filtre-robinet',
  title: 'Le filtre qu’on ne rince pas au robinet',
  level: 'decouverte',
  durationMinutes: 15,
  goal: 'Rincer une éponge de filtre encrassée sans tuer ses bactéries : comprendre pourquoi on la rince dans l’eau du bac et jamais au robinet.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: TAP_RINSE_POPULATION,
    spongeDirt: TAP_RINSE_START_SPONGE,
  },
  steps: [
    {
      id: 'read',
      title: 'Lire l’encrassement',
      action:
        'Lisez l’alerte « Filtre encrassé » du tableau de bord. Puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `L’éponge du filtre est encrassée à ${TAP_RINSE_START_PERCENT} %, au-dessus de l’alerte (${TAP_RINSE_ALERT_PERCENT} %) : l’eau la traverse mal. Elle abrite aussi les bactéries qui transforment l’ammoniaque des poissons : c’est le filtre biologique (UF/IFAS).`,
      hint: 'Repérez l’alerte « Filtre encrassé » dans le tableau de bord, puis cliquez sur « Fait » à la ligne « Test de l’eau » du panneau Entretien.',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'rinse',
      title: 'Rincer l’éponge dans l’eau du bac',
      action:
        '« Entretien » en bas, puis « Entretenir le bac » : à l’étape « Le filtre », rincez l’éponge « Dans l’eau du bac ».',
      why: `L’eau retirée du bac au seau nettoie l’éponge sans toucher ses bactéries. Le chlore de l’eau du robinet en tue une partie : dans le jeu, la moitié (${TAP_RINSE_LOSS_PERCENT} %), et le filtre met des semaines à se repeupler (approximation de jeu).`,
      hint: 'Lancez « Entretenir le bac » et passez les étapes jusqu’au filtre : choisissez « Dans l’eau du bac », pas « À l’eau du robinet ».',
      condition: RINSED_GENTLY,
    },
    {
      id: 'wait',
      title: 'Laisser tourner',
      action: `Laissez tourner le bac (vitesse ×4) pendant ${TAP_RINSE_WAIT_DAYS} jour de jeu, une petite ration par jour.`,
      why: 'L’éponge propre laisse de nouveau passer l’eau vers ses bactéries : le filtre épure à plein. Elle se réencrasse peu à peu, avec la nourriture et les déchets des poissons.',
      hint: 'Accélérez le temps et nourrissez les néons une fois par jour de jeu.',
      condition: { kind: 'days-elapsed-at-least', days: TAP_RINSE_WAIT_DAYS },
    },
    {
      id: 'check',
      title: 'Vérifier l’éponge et les bactéries',
      action: `La consigne se coche quand l’éponge est encrassée à ${TAP_RINSE_CLEAN_PERCENT} % au plus et que les bactéries du filtre sont à ${TAP_RINSE_KEPT_PERCENT} % au moins (« Entretenir le bac », étape « Le filtre »).`,
      why: 'La saleté est partie et les bactéries sont restées : le filtre continue de transformer l’ammoniaque. Rincée au robinet, l’éponge serait aussi propre, mais le filtre affaibli laisserait monter l’ammoniaque les jours suivants.',
      hint: 'Si la consigne reste fausse, l’éponge a été rincée au robinet : ses bactéries mettront des semaines de jeu à revenir.',
      condition: RINSED_GENTLY,
    },
  ],
  conclusion:
    'L’éponge est propre et le filtre a gardé ses bactéries. On la rince régulièrement, dans de l’eau retirée du bac, jamais au robinet : une éponge propre sans bactéries ne filtre plus l’ammoniaque.',
};
