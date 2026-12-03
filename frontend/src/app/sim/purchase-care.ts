import type { EnvironmentId } from './environment';
import { frenchNumber, publicReference } from './species-sheet';
import { MAINTENANCE_PERIOD_DAYS } from './maintenance';
import {
  GAME_APPROXIMATION_LABEL,
  purchaseLine,
  type PurchaseLevel,
  type PurchaseLine,
} from './purchase-line';
import { WATER_CHANGE_SHARE } from './water';

/**
 * Difficulté, entretien et matériel du verdict « avant d'acheter » (issue #996, ADR 0209,
 * `docs/EDITION-GRAND-PUBLIC.md` § 3) : trois lignes par bac envisagé, tirées des données du
 * milieu ci-dessous et du calendrier d'entretien du jeu (`sim/maintenance.ts`). Données pures ;
 * ce qui n'est pas dans `docs/SOINS.md` est dit « approximation de jeu ».
 */

/** Difficulté d'un milieu pour un débutant. */
export type CareDifficulty = 'facile' | 'moyenne' | 'exigeante';

interface EnvironmentCare {
  readonly difficulty: CareDifficulty;
  /** Pourquoi, en une phrase chiffrée. */
  readonly why: string;
  readonly source: string;
  /** Matériel propre au milieu, en plus du matériel commun. */
  readonly equipment: readonly string[];
  readonly equipmentSource: string;
}

const CYCLING_SOURCE = 'docs/SOINS.md § 2 (UF/IFAS FA16)';

/** Données d'entretien de chaque milieu. */
export const ENVIRONMENT_CARE: Readonly<Record<EnvironmentId, EnvironmentCare>> = {
  tropical: {
    difficulty: 'facile',
    why: 'eau douce chauffée aux paramètres tolérants ; le plus délicat est le cyclage du filtre neuf, 6 à 8 semaines',
    source: CYCLING_SOURCE,
    equipment: ['chauffage à thermostat', 'thermomètre', 'éclairage'],
    equipmentSource: 'docs/SOINS.md § 1.5 (Merck)',
  },
  eaufroide: {
    difficulty: 'facile',
    why: 'eau douce sans chauffage ; le plus délicat est le cyclage du filtre neuf, 6 à 8 semaines',
    source: CYCLING_SOURCE,
    equipment: ['thermomètre', 'éclairage'],
    equipmentSource: GAME_APPROXIMATION_LABEL,
  },
  bassin: {
    difficulty: 'moyenne',
    why: 'bassin extérieur dont la température suit les saisons (optimum des koïs : 18 à 25 °C, au plus 3 °C d’écart par jour)',
    source: 'docs/SOINS.md § 9 (VIN/WSAVA 2019)',
    equipment: ['pompe et filtre de bassin', 'épuisette à long manche'],
    equipmentSource: GAME_APPROXIMATION_LABEL,
  },
  paludarium: {
    difficulty: 'moyenne',
    why: 'amphibiens à la peau qui absorbe les toxiques ; axolotl : eau fraîche, 15 à 18 °C, toujours sous 24 °C',
    source: 'docs/SOINS.md § 8 (Loh 2015, WSAVA/VIN ; Merck)',
    equipment: ['thermomètre', 'partie terrestre émergée'],
    equipmentSource: GAME_APPROXIMATION_LABEL,
  },
  recif: {
    difficulty: 'exigeante',
    why: 'eau de mer à suivre chaque semaine : salinité 35 ‰, calcium 380 à 450 ppm, alcalinité 7 à 11 dKH',
    source: 'docs/SOINS.md § 10 (Holmes-Farley, Reefkeeping)',
    equipment: ['sel marin', 'densimètre ou réfractomètre', 'chauffage à thermostat'],
    equipmentSource: 'docs/SOINS.md § 10 (Holmes-Farley, Reefkeeping)',
  },
};

/** Matériel commun à tous les bacs. */
export const COMMON_EQUIPMENT: readonly string[] = [
  'filtre',
  'conditionneur d’eau (déchloreur)',
  'kits de tests (ammoniaque, nitrites, nitrates, pH)',
  'seau et tuyau de siphon',
  'épuisette',
];

const DIFFICULTY_LEVEL: Readonly<Record<CareDifficulty, PurchaseLevel>> = {
  facile: 'favorable',
  moyenne: 'information',
  exigeante: 'precautions',
};

/** Minutes de base par semaine (tests, repas, coup d'œil). Approximation de jeu. */
const BASE_MINUTES = 20;
/** Minutes de plus par tranche de `LITERS_PER_STEP` litres (changement d'eau). */
const MINUTES_PER_STEP = 10;
const LITERS_PER_STEP = 50;
/** Minutes de plus pour la taille des plantes. */
const PLANT_MINUTES = 10;

/**
 * Temps d'entretien par semaine, en minutes, arrondi à 5 : base, plus le changement d'eau qui
 * croît avec le volume, plus la taille s'il y a des plantes. Approximation de jeu.
 */
export function weeklyCareMinutes(liters: number, hasPlants: boolean): number {
  const volume = Number.isFinite(liters) && liters > 0 ? liters : 0;
  const water = Math.ceil(volume / LITERS_PER_STEP) * MINUTES_PER_STEP;
  const minutes = BASE_MINUTES + water + (hasPlants ? PLANT_MINUTES : 0);
  return Math.round(minutes / 5) * 5;
}

function everyText(days: number): string {
  if (days === 7) {
    return 'chaque semaine';
  }
  if (days % 7 === 0) {
    return `toutes les ${days / 7} semaines`;
  }
  return days === 30 ? 'chaque mois' : `tous les ${days} jours`;
}

/** Gestes réguliers, aux périodes du calendrier d'entretien du jeu. */
function gestures(hasPlants: boolean): string {
  const period = MAINTENANCE_PERIOD_DAYS;
  const share = Math.round(WATER_CHANGE_SHARE * 100);
  const list = [
    `changer ${share} % de l’eau ${everyText(period.waterChange)}`,
    `tester l’eau ${everyText(period.waterTest)}`,
    `rincer l’éponge du filtre dans l’eau retirée du bac ${everyText(period.filter)}`,
    ...(hasPlants ? [`tailler les plantes ${everyText(period.prune)}`] : []),
  ];
  return list.join(', ');
}

/** Bac envisagé, vu par l'entretien. */
export interface CarePlan {
  readonly liters: number;
  readonly environment: EnvironmentId;
  readonly hasPlants: boolean;
}

/**
 * Lignes difficulté, entretien (temps par semaine et gestes) et matériel du bac `plan`.
 * Difficulté facile : favorable ; moyenne : à savoir ; exigeante : avec précautions.
 */
export function careLines(plan: CarePlan): PurchaseLine[] {
  const care = ENVIRONMENT_CARE[plan.environment];
  const minutes = weeklyCareMinutes(plan.liters, plan.hasPlants);
  return [
    purchaseLine(
      'difficulte',
      DIFFICULTY_LEVEL[care.difficulty],
      'Bac',
      `difficulté ${care.difficulty} : ${care.why}`,
      publicReference(care.source),
    ),
    purchaseLine(
      'entretien',
      'information',
      'Entretien',
      `environ ${frenchNumber(minutes)} min par semaine : ${gestures(plan.hasPlants)}`,
      publicReference(
        `${GAME_APPROXIMATION_LABEL} (durées et périodes) ; docs/SOINS.md § 2 (rinçage de l’éponge)`,
      ),
    ),
    purchaseLine(
      'materiel',
      'information',
      'Matériel',
      [...COMMON_EQUIPMENT, ...care.equipment].join(', '),
      publicReference(care.equipmentSource),
    ),
  ];
}
