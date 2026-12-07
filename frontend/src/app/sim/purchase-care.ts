import type { EnvironmentId } from './environment';
import { frenchNumber, publicReference } from './species-sheet';
import { MAINTENANCE_PERIOD_DAYS } from './maintenance';
import {
  GAME_APPROXIMATION_LABEL,
  purchaseLine,
  type PurchaseLevel,
  type PurchaseLine,
} from './purchase-line';
import {
  joinPurchaseTexts,
  purchaseText,
  sourceText,
  type PurchaseText,
  type PurchaseTextKey,
} from './purchase-text';
import { WATER_CHANGE_SHARE } from './water';

/**
 * Difficulté, entretien et matériel du verdict « avant d'acheter » (issue #996, ADR 0209,
 * `docs/EDITION-GRAND-PUBLIC.md` § 3) : trois lignes par bac envisagé, tirées des données du
 * milieu ci-dessous et du calendrier d'entretien du jeu (`sim/maintenance.ts`). Données pures ;
 * ce qui n'est pas dans `docs/SOINS.md` est dit « approximation de jeu ».
 */

/** Difficulté d'un milieu pour un débutant. */
export type CareDifficulty = 'facile' | 'moyenne' | 'exigeante';

/** Clé d'un texte du verdict (`sim/purchase-text.ts`). */
type Key = PurchaseTextKey;

interface EnvironmentCare {
  readonly difficulty: CareDifficulty;
  /** Pourquoi, en une phrase chiffrée (clé de `PURCHASE_TEXTS`). */
  readonly why: Key;
  readonly source: string;
  /** Matériel propre au milieu, en plus du matériel commun (clés de `PURCHASE_TEXTS`). */
  readonly equipment: readonly Key[];
  readonly equipmentSource: string;
}

const CYCLING_SOURCE = 'docs/SOINS.md § 2 (UF/IFAS FA16)';

/** Données d'entretien de chaque milieu. */
export const ENVIRONMENT_CARE: Readonly<Record<EnvironmentId, EnvironmentCare>> = {
  tropical: {
    difficulty: 'facile',
    why: 'care.why.tropical',
    source: CYCLING_SOURCE,
    equipment: ['equipment.heater', 'equipment.thermometer', 'equipment.lighting'],
    equipmentSource: 'docs/SOINS.md § 1.5 (Merck)',
  },
  eaufroide: {
    difficulty: 'facile',
    why: 'care.why.eaufroide',
    source: CYCLING_SOURCE,
    equipment: ['equipment.thermometer', 'equipment.lighting'],
    equipmentSource: GAME_APPROXIMATION_LABEL,
  },
  bassin: {
    difficulty: 'moyenne',
    why: 'care.why.bassin',
    source: 'docs/SOINS.md § 9 (VIN/WSAVA 2019)',
    equipment: ['equipment.pondPump', 'equipment.longNet'],
    equipmentSource: GAME_APPROXIMATION_LABEL,
  },
  paludarium: {
    difficulty: 'moyenne',
    why: 'care.why.paludarium',
    source: 'docs/SOINS.md § 8 (Loh 2015, WSAVA/VIN ; Merck)',
    equipment: ['equipment.thermometer', 'equipment.landArea'],
    equipmentSource: GAME_APPROXIMATION_LABEL,
  },
  recif: {
    difficulty: 'exigeante',
    why: 'care.why.recif',
    source: 'docs/SOINS.md § 10 (Holmes-Farley, Reefkeeping)',
    equipment: ['equipment.seaSalt', 'equipment.hydrometer', 'equipment.heater'],
    equipmentSource: 'docs/SOINS.md § 10 (Holmes-Farley, Reefkeeping)',
  },
};

/** Matériel commun à tous les bacs (clés de `PURCHASE_TEXTS`). */
export const COMMON_EQUIPMENT: readonly Key[] = [
  'equipment.filter',
  'equipment.conditioner',
  'equipment.testKits',
  'equipment.bucket',
  'equipment.net',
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

function everyText(days: number): PurchaseText {
  if (days === 7) {
    return purchaseText('every.week');
  }
  if (days % 7 === 0) {
    return purchaseText('every.weeks', { count: days / 7 });
  }
  return days === 30 ? purchaseText('every.month') : purchaseText('every.days', { count: days });
}

/** Gestes réguliers, aux périodes du calendrier d'entretien du jeu. */
function gestures(hasPlants: boolean): PurchaseText {
  const period = MAINTENANCE_PERIOD_DAYS;
  const share = Math.round(WATER_CHANGE_SHARE * 100);
  const list = [
    purchaseText('care.waterChange', { share, every: everyText(period.waterChange) }),
    purchaseText('care.waterTest', { every: everyText(period.waterTest) }),
    purchaseText('care.filter', { every: everyText(period.filter) }),
    ...(hasPlants ? [purchaseText('care.prune', { every: everyText(period.prune) })] : []),
  ];
  return joinPurchaseTexts(list, 'join.comma');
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
  const why = purchaseText(care.why);
  const difficulty = purchaseText(`difficulty.${care.difficulty}`);
  const equipment = [...COMMON_EQUIPMENT, ...care.equipment].map((key) => purchaseText(key));
  return [
    purchaseLine(
      'difficulte',
      DIFFICULTY_LEVEL[care.difficulty],
      purchaseText('subject.tank'),
      purchaseText('difficulty.line', { difficulty, why }),
      sourceText(publicReference(care.source)),
    ),
    purchaseLine(
      'entretien',
      'information',
      purchaseText('subject.care'),
      purchaseText('care.weekly', {
        minutes: frenchNumber(minutes),
        gestures: gestures(plan.hasPlants),
      }),
      purchaseText('source.care', { reference: publicReference('docs/SOINS.md § 2') }),
    ),
    purchaseLine(
      'materiel',
      'information',
      purchaseText('subject.equipment'),
      joinPurchaseTexts(equipment, 'join.comma'),
      sourceText(publicReference(care.equipmentSource)),
    ),
  ];
}
