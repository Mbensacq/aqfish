import type { ClassroomScenario } from './classroom-scenario';
import { FOOD_PER_DROP } from './food';
import { frenchNumber } from './species-sheet';
import { TAP_RINSE_LOSS } from './filter-rinse';

/**
 * Scénario « Le bac qui se bouche, le siphon qui sauve » (#1263, ADR 0214, épopée v1.58
 * « Classe : produits et gestes ») : les deux gestes d'entretien du fond et du filtre, et leur
 * ordre. Le siphon retire les dépôts du sol (`sim/siphon.ts`) et l'eau qu'il retire sert à rincer
 * l'éponge encrassée (`sim/sponge-clogging.ts`, `sim/filter-rinse.ts`) : on siphonne d'abord, on
 * rince ensuite, dans le seau. Rincer d'abord, c'est rincer au robinet, faute d'eau du bac
 * retirée : le chlore tue une part des bactéries du filtre. « Trop à manger » (#1178) porte sur la
 * ration, « Le filtre encrassé » (#1165) sur l'éponge seule : ce scénario relie les deux gestes.
 * À part de `sim/classroom-scenarios.ts`, qui approche de la limite de taille des fichiers ; la
 * liste des scénarios l'y reprend.
 */

/** Animaux de départ : huit néons, un bac tropical peuplé raisonnablement. */
export const SLUDGE_POPULATION = [{ species: 'neon', count: 8 }] as const;

/** Dépôts posés au fond au départ, en granulés (huit dépôts de `FOOD_PER_DROP`). */
export const SLUDGE_START_DEPOSITS = 8 * FOOD_PER_DROP;

/**
 * Encrassement de l'éponge au départ, dans [0, 1] : au-delà de l'alerte « Filtre encrassé »
 * (`SPONGE_CLOGGED_ALERT`, 0,5). Approximation de jeu.
 */
export const SLUDGE_START_SPONGE = 0.8;

/**
 * Ammoniaque au départ, en mg/L : le seuil « à surveiller » de la jauge (1 mg/L,
 * `COMPOUND_THRESHOLDS`), celle laissée par les jours de dépôts et d'éponge bouchée.
 * Approximation de jeu.
 */
export const SLUDGE_START_AMMONIA = 1;

/** Encrassement à atteindre, consigne « éponge rincée » : 10 % au plus. */
export const SLUDGE_CLEAN_SPONGE = 0.1;

/**
 * Ammoniaque à atteindre, en mg/L. Approximation de jeu : dépôts siphonnés et éponge rincée dans
 * l'eau du bac, le filtre l'y ramène en moins de trois jours de jeu ; éponge rincée au robinet,
 * il n'y arrive pas dans le temps de la séance (testé à gros pas).
 */
export const SLUDGE_TARGET_AMMONIA = 0.1;

/** Part des bactéries tuée par un rinçage au robinet, en pour cent (affichée). */
export const SLUDGE_TAP_LOSS_PERCENT = Math.round(TAP_RINSE_LOSS * 100);

/**
 * « Le bac qui se bouche, le siphon qui sauve » (`docs/SOINS.md` § 2, « Éponge du filtre » ;
 * `docs/ECOSYSTEME.md`, nourriture non mangée). Bac tropical mûr, huit néons, le fond couvert de
 * dépôts et l'éponge encrassée. On mesure l'eau, on siphonne le fond, on rince l'éponge dans l'eau
 * retirée, puis on regarde l'ammoniaque retomber. Rincer l'éponge au robinet (le mauvais ordre :
 * pas encore d'eau du bac dans le seau) laisse la vérification fausse pendant toute la séance
 * (testé) ; laisser pourrir les dépôts la retarde (testé).
 */
export const SLUDGE_SCENARIO: ClassroomScenario = {
  id: 'bac-bouche',
  title: 'Le bac qui se bouche, le siphon qui sauve',
  level: 'intermediaire',
  durationMinutes: 15,
  goal: 'Apprendre l’ordre des deux gestes d’entretien : siphonner le fond d’abord, puis rincer l’éponge du filtre dans l’eau retirée.',
  start: {
    environment: 'tropical',
    newFilter: false,
    population: SLUDGE_POPULATION,
    ammonia: SLUDGE_START_AMMONIA,
    spongeDirt: SLUDGE_START_SPONGE,
    leftoverFood: SLUDGE_START_DEPOSITS,
  },
  steps: [
    {
      id: 'test',
      title: 'Mesurer l’eau',
      action:
        'Lisez la jauge NH₃/NH₄⁺, puis « Entretien » en bas : « Fait » sur « Test de l’eau ».',
      why: `Des granulés se sont déposés au fond et l’éponge du filtre est encrassée à ${Math.round(SLUDGE_START_SPONGE * 100)} % (alerte « Filtre encrassé ») : l’ammoniaque approche ${frenchNumber(SLUDGE_START_AMMONIA)} mg/L, le seuil « à surveiller » de la jauge. On mesure avant d’agir, pour voir ensuite l’effet des gestes.`,
      hint: 'Dans le panneau Entretien, cliquez sur « Fait » à la ligne « Test de l’eau ».',
      condition: { kind: 'maintenance-done', task: 'waterTest' },
    },
    {
      id: 'siphon',
      title: 'Siphonner le fond d’abord',
      action:
        '« Entretien » en bas, puis « Entretenir le bac » ; à l’étape « Le siphon », promenez le tuyau sur les granulés du fond jusqu’au dernier.',
      why: 'Un granulé posé au fond pourrit en une demi-minute de jeu : tout son azote passe dans l’eau en ammoniaque (approximation de jeu). Le siphon l’aspire avant, et l’eau qu’il retire remplit le seau où l’on rincera l’éponge : c’est pour cela qu’il passe en premier.',
      hint: 'Passez le tuyau au-dessus de chaque tas de granulés ; la consigne se coche quand il n’en reste plus au fond.',
      condition: { kind: 'sludge-at-most', count: 0 },
    },
    {
      id: 'rinse',
      title: 'Rincer l’éponge dans l’eau siphonnée',
      action:
        'Toujours dans « Entretenir le bac » : à l’étape « Le filtre », rincez l’éponge « Dans l’eau du bac ».',
      why: `L’éponge rincée laisse de nouveau passer l’eau vers ses bactéries. On la rince dans l’eau retirée par le siphon, jamais au robinet : le chlore est un désinfectant qui tue aussi les bactéries du filtre. Dans le jeu, un rinçage au robinet en tue ${SLUDGE_TAP_LOSS_PERCENT} % (approximation de jeu).`,
      hint: 'À l’étape « Le filtre », choisissez l’eau du bac, pas le robinet.',
      condition: { kind: 'sponge-dirt-at-most', dirt: SLUDGE_CLEAN_SPONGE },
    },
    {
      id: 'check',
      title: 'Vérifier : l’ammoniaque retombe',
      action: `Laissez tourner le bac (vitesse ×4), une petite ration par jour de jeu ; suivez la courbe NH₃/NH₄⁺ jusqu’à ${frenchNumber(SLUDGE_TARGET_AMMONIA)} mg/L au plus.`,
      why: 'Plus de dépôts qui pourrissent, une éponge propre aux bactéries intactes : le filtre élimine l’ammoniaque plus vite qu’elle n’arrive. Éponge rincée au robinet, le filtre affaibli n’y arrive pas dans le temps de la séance. Seuil d’observation : approximation de jeu.',
      hint: 'Accélérez le temps et ne donnez qu’une petite ration par jour : l’ammoniaque baisse peu à peu.',
      condition: {
        kind: 'compound-at-most',
        compound: 'ammonia',
        mgPerLiter: SLUDGE_TARGET_AMMONIA,
      },
    },
  ],
  conclusion:
    'Le siphon d’abord, l’éponge ensuite : le siphon retire les dépôts avant qu’ils pourrissent et fournit l’eau du bac où rincer l’éponge sans tuer ses bactéries. Dans cet ordre, le filtre fait vite retomber l’ammoniaque.',
};
