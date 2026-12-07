import { mixWarnings, type MixWarning } from './compatibility';
import { FOOD_PER_DROP } from './food';
import {
  averageHungerLevel,
  healthSummary,
  HUNGRY_AVERAGE,
  percent,
  readHunger,
} from './health-summary';
import type { AlertSeverity } from './dashboard-alerts';
import { environmentById, environmentWater } from './environment';
import { FRY_FULL_COVER_M2, FRY_HIDE_RADIUS, fryShelterCount, type FryShelterCount } from './fry';
import { populationCounts } from './population';
import { type SpeciesId } from './species';
import { MIX_REASON_TEXT, SPECIES_LABELS } from './species-catalog';
import { comparisonRowOf, tankComparison, type TankComparisonRow } from './species-care';
import { frenchNumber } from './species-sheet';
import {
  AMMONIA_PER_LOAD_LITER,
  NITRITE_CONVERSION,
  WATER_CHANGE_SHARE,
  waterLiters,
  waterLoad,
} from './water';
import { NITRITE_PER_AMMONIA } from './water-units';
import {
  compoundLevel,
  formatGaugeValue,
  formatTenth,
  QUALITY_LEVELS,
  sampleReference,
  temperatureLevel,
  waterSample,
  type GaugeLevel,
  type WaterSample,
} from './water-dashboard';
import { waterHardness, type Hardness } from './water-hardness';
import {
  COMPOUND_THRESHOLDS,
  levelOf,
  type QualityThresholds,
  type WaterCompound,
} from './water-quality';
import {
  composeReviewText,
  joinReviewTexts,
  reviewText,
  type ReviewText,
  type ReviewTexts,
} from './review-text';
import type { World } from './world-types';

/**
 * Bilan du bac (issue #514, ADR 0117) : les trois points les plus utiles à améliorer, chacun
 * avec une valeur mesurée et une action. Fonctions pures, sans hasard ni horloge ; rien ici
 * n'écrit dans le monde.
 *
 * - **seuils** : ceux des alertes (`COMPOUND_THRESHOLDS`, `temperatureLevel`,
 *   `averageHungerLevel`) et des fiches d'espèces (dureté) ; seuls la densité (dérivée du
 *   modèle de l'eau) et le surnourrissage (`OVERFEEDING_PELLETS`) leur sont propres ;
 * - **ordre** : critiques d'abord, puis l'ordre fixe `REVIEW_ORDER` ;
 * - une valeur non finie donne un point critique « mesure invalide » (jamais rassurant) ;
 * - un bac sain, ou vide à l'eau saine, ne donne aucun point.
 */

/** Sujets du bilan, dans l'ordre retenu à gravité égale. */
export type ReviewPointId =
  'density' | 'nitrogen' | 'feeding' | 'compatibility' | 'hardness' | 'temperature' | 'fry';

/** Ordre des points de même gravité. */
export const REVIEW_ORDER: readonly ReviewPointId[] = [
  'density',
  'nitrogen',
  'feeding',
  'compatibility',
  'hardness',
  'temperature',
  'fry',
];

/** Nombre de points affichés au plus. */
export const MAX_REVIEW_POINTS = 3;

/**
 * Charge par litre (`waterLoad / waterLiters`) à partir de laquelle un filtre neuf ne garde
 * plus les nitrites sous leurs seuils : à l'équilibre, nitrites = `AMMONIA_PER_LOAD_LITER` ×
 * `NITRITE_PER_AMMONIA` × charge par litre / `NITRITE_CONVERSION`, pour un bac nourri à sa
 * faim (repas et repos, #798 ; à jeun, un tiers). Les populations par défaut restent en dessous.
 */
export const DENSITY_THRESHOLDS: QualityThresholds = {
  watch: densityFor(COMPOUND_THRESHOLDS.nitrite.watch),
  bad: densityFor(COMPOUND_THRESHOLDS.nitrite.bad),
};

/** Charge par litre dont l'équilibre des nitrites atteint `nitrite` (mg/L). */
function densityFor(nitrite: number): number {
  return (nitrite * NITRITE_CONVERSION) / (AMMONIA_PER_LOAD_LITER * NITRITE_PER_AMMONIA);
}

/**
 * Part des alevins à l'abri des plantes (`fryShelterCount`) sous laquelle le refuge est jugé
 * insuffisant (issue #823, **approximation de jeu**) : moins d'un alevin sur deux.
 */
export const FRY_REFUGE_SUFFICIENT = 0.5;

/** Granulés encore dans l'eau au-delà desquels des animaux rassasiés signalent un excès (3 dépôts). */
export const OVERFEEDING_PELLETS = 3 * FOOD_PER_DROP;

/** Un point du bilan. Objet de données pur. */
export interface ReviewPoint {
  readonly id: ReviewPointId;
  readonly severity: AlertSeverity;
  /** Titre court (« Trop d'animaux pour ce bac »). */
  readonly title: string;
  /** Valeur mesurée et cause, lues sur la simulation. */
  readonly measure: string;
  /** Action concrète. */
  readonly action: string;
}

/**
 * Point du bilan avec ses textes décrits (#1052, `sim/review-text.ts`) : l'interface les
 * compose dans sa langue ; `title`, `measure` et `action` en sont la composition française.
 */
export interface DescribedReviewPoint extends ReviewPoint {
  readonly texts: ReviewTexts;
}

/** Ce que le bilan lit de la simulation. */
export interface ReviewInput {
  readonly sample: WaterSample;
  readonly animals: number;
  /** Charge des habitants (`waterLoad`). */
  readonly load: number;
  readonly liters: number;
  /** Faim moyenne des animaux nourris aux granulés ; `null` : aucun. */
  readonly averageHunger: number | null;
  /** Granulés présents dans l'eau. */
  readonly pellets: number;
  readonly mixes: readonly MixWarning[];
  /** Espèces présentes, sans doublon. */
  readonly species: readonly SpeciesId[];
  /** Dureté du bac ; absente : ce point est ignoré. */
  readonly hardness?: Hardness;
  /** Alevins et alevins à l'abri des plantes (#823) ; absent : ce point est ignoré. */
  readonly fry?: FryShelterCount;
}

const INVALID = reviewText('invalid');
const CHANGE_WATER = reviewText('changeWater', { percent: Math.round(WATER_CHANGE_SHARE * 100) });

/** Point décrit : ses textes et leur composition française. */
function point(
  id: ReviewPointId,
  severity: AlertSeverity,
  texts: ReviewTexts,
): DescribedReviewPoint {
  return {
    id,
    severity,
    title: composeReviewText(texts.title),
    measure: composeReviewText(texts.measure),
    action: composeReviewText(texts.action),
    texts,
  };
}

const COMPOUND_ORDER: readonly WaterCompound[] = ['ammonia', 'nitrite', 'nitrate'];

function severityOf(level: GaugeLevel): AlertSeverity | null {
  if (level === 'vert') {
    return null;
  }
  return level === 'rouge' ? 'critique' : 'attention';
}

function densityPoint(animals: number, load: number, liters: number): DescribedReviewPoint | null {
  if (animals === 0) {
    return null;
  }
  const density = load / liters;
  const title = reviewText('density.title');
  const action = reviewText('density.action');
  if (!Number.isFinite(animals) || !(liters > 0) || !Number.isFinite(density)) {
    return point('density', 'critique', { title, measure: INVALID, action });
  }
  const severity = severityOf(QUALITY_LEVELS[levelOf(density, DENSITY_THRESHOLDS)]);
  if (severity === null) {
    return null;
  }
  const share = Math.round((density / DENSITY_THRESHOLDS.watch) * 100);
  const measure = reviewText('density.measure', {
    animals,
    liters: Math.round(liters),
    share,
  });
  return point('density', severity, { title, measure, action });
}

function nitrogenPoint(sample: WaterSample): DescribedReviewPoint | null {
  const ranked = COMPOUND_ORDER.map((compound) => ({
    compound,
    severity: severityOf(compoundLevel(compound, sample[compound])),
  })).filter((entry) => entry.severity !== null);
  const worst = ranked.find((entry) => entry.severity === 'critique') ?? ranked[0];
  if (worst === undefined || worst.severity === null) {
    return null;
  }
  const value = sample[worst.compound];
  const { compound } = worst;
  return point('nitrogen', worst.severity, {
    title: reviewText(`${compound}.title`),
    measure: Number.isFinite(value)
      ? reviewText('nitrogen.measure', {
          name: reviewText(`${compound}.name`),
          value: formatGaugeValue(compound, value),
          limit: frenchNumber(COMPOUND_THRESHOLDS[compound].watch),
          why: reviewText(`${compound}.why`),
        })
      : INVALID,
    action: reviewText('nitrogen.action', { changeWater: CHANGE_WATER }),
  });
}

function feedingPoint(
  animals: number,
  averageHunger: number | null,
  pellets: number,
): DescribedReviewPoint | null {
  if (animals === 0) {
    return null;
  }
  const hungry = severityOf(averageHungerLevel(averageHunger));
  if (hungry !== null) {
    return point('feeding', hungry, {
      title: reviewText('feeding.hungry'),
      measure: reviewText('feeding.hungryMeasure', {
        percent: String(percent(readHunger(averageHunger as number))),
      }),
      action: reviewText('feeding.giveFood'),
    });
  }
  const title = reviewText('feeding.tooMuch');
  if (!Number.isFinite(pellets)) {
    return point('feeding', 'critique', {
      title,
      measure: INVALID,
      action: reviewText('feeding.wait'),
    });
  }
  if (pellets < OVERFEEDING_PELLETS) {
    return null;
  }
  return point('feeding', 'attention', {
    title,
    measure:
      averageHunger === null
        ? reviewText('feeding.pellets', { count: pellets })
        : reviewText('feeding.pelletsHunger', {
            count: pellets,
            percent: String(percent(averageHunger)),
          }),
    action: reviewText('feeding.waitExcess', { percent: Math.round(HUNGRY_AVERAGE * 100) }),
  });
}

function compatibilityPoint(mixes: readonly MixWarning[]): DescribedReviewPoint | null {
  const pairs = joinReviewTexts(
    mixes.map((m) =>
      reviewText('compatibility.pair', {
        first: SPECIES_LABELS[m.first].plural,
        second: SPECIES_LABELS[m.second].plural,
        reason: MIX_REASON_TEXT[m.reason],
      }),
    ),
  );
  if (pairs === null) {
    return null;
  }
  return point('compatibility', 'attention', {
    title: reviewText('compatibility.title'),
    measure: reviewText(
      mixes.length > 1 ? 'compatibility.measure.many' : 'compatibility.measure.one',
      { count: mixes.length, pairs },
    ),
    action: reviewText('compatibility.action'),
  });
}

/** Espèces du bac hors de leur plage de dureté, avec leur ligne de comparaison. */
function hardnessOutside(
  species: readonly SpeciesId[],
  hardness: Hardness,
  sample: WaterSample,
): { readonly id: SpeciesId; readonly row: TankComparisonRow }[] {
  const outside: { readonly id: SpeciesId; readonly row: TankComparisonRow }[] = [];
  for (const id of species) {
    const row = comparisonRowOf(
      tankComparison(id, sample.temperature, sample.ph, hardness),
      'hardness',
    );
    if (row !== undefined && row.fit === 'hors-plage') {
      outside.push({ id, row });
    }
  }
  return outside;
}

/**
 * Dureté (#484) : les espèces du bac hors de leur plage de dureté, toutes comptées (#522) ;
 * une seule est nommée avec sa plage, plusieurs sont comptées puis nommées avec la leur.
 */
function hardnessPoint(
  species: readonly SpeciesId[],
  hardness: Hardness | undefined,
  sample: WaterSample,
): DescribedReviewPoint | null {
  if (hardness === undefined) {
    return null;
  }
  const outside = hardnessOutside(species, hardness, sample);
  const first = outside[0];
  if (first === undefined) {
    return null;
  }
  const invalid = outside.some(({ row }) => row.tank === 'inconnue');
  const water = reviewText('hardness.water', { label: first.row.label, value: first.row.tank });
  const ranges = outside.map(({ id, row }) =>
    reviewText(outside.length === 1 ? 'hardness.range' : 'hardness.rangeShort', {
      species: SPECIES_LABELS[id].plural,
      range: row.preferred,
    }),
  );
  const measure =
    outside.length === 1
      ? reviewText('hardness.measure.one', { water, range: ranges[0] })
      : reviewText('hardness.measure.many', {
          water,
          count: outside.length,
          ranges: joinReviewTexts(ranges) as ReviewText,
        });
  return point('hardness', invalid ? 'critique' : 'attention', {
    title: reviewText('hardness.title'),
    measure: invalid ? INVALID : measure,
    action: reviewText('hardness.action'),
  });
}

function temperaturePoint(sample: WaterSample): DescribedReviewPoint | null {
  const reference = sampleReference(sample);
  const severity = severityOf(temperatureLevel(sample.temperature, sample.environment, reference));
  if (severity === null) {
    return null;
  }
  return point('temperature', severity, {
    title: reviewText('temperature.title'),
    measure: Number.isFinite(sample.temperature)
      ? reviewText('temperature.measure', {
          value: formatTenth(sample.temperature),
          expected: formatTenth(reference),
        })
      : INVALID,
    action: reviewText('temperature.action'),
  });
}

/**
 * Refuge des alevins (#823) : moins de `FRY_REFUGE_SUFFICIENT` d'entre eux à l'abri des plantes.
 * Sans alevin, ou à l'abri en nombre suffisant, aucun point.
 */
function fryPoint(fry: FryShelterCount | undefined): DescribedReviewPoint | null {
  if (fry === undefined || !(fry.fry > 0) || fry.sheltered >= FRY_REFUGE_SUFFICIENT * fry.fry) {
    return null;
  }
  return point('fry', 'attention', {
    title: reviewText('fry.title'),
    measure: reviewText(fry.sheltered > 1 ? 'fry.measure.many' : 'fry.measure.one', {
      sheltered: fry.sheltered,
      fry: fry.fry,
      cover: frenchNumber(Math.round(FRY_FULL_COVER_M2 * 10000)),
      radius: frenchNumber(Math.round(FRY_HIDE_RADIUS * 100)),
    }),
    action: reviewText('fry.action'),
  });
}

function rank(point: ReviewPoint): number {
  return (point.severity === 'critique' ? 0 : REVIEW_ORDER.length) + REVIEW_ORDER.indexOf(point.id);
}

/**
 * Les points à améliorer, classés par gravité, au plus `MAX_REVIEW_POINTS`, avec leurs textes
 * décrits (#1052).
 */
export function describedTankReview(input: ReviewInput): readonly DescribedReviewPoint[] {
  const { sample, animals, load, liters, averageHunger, pellets, mixes, species, hardness, fry } =
    input;
  return [
    densityPoint(animals, load, liters),
    nitrogenPoint(sample),
    feedingPoint(animals, averageHunger, pellets),
    compatibilityPoint(mixes),
    hardnessPoint(species, hardness, sample),
    temperaturePoint(sample),
    fryPoint(fry),
  ]
    .filter((point): point is DescribedReviewPoint => point !== null)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, MAX_REVIEW_POINTS);
}

/** Point sans ses textes décrits. */
function plainPoint({ id, severity, title, measure, action }: DescribedReviewPoint): ReviewPoint {
  return { id, severity, title, measure, action };
}

/** Les points à améliorer, classés par gravité, au plus `MAX_REVIEW_POINTS`. */
export function tankReview(input: ReviewInput): readonly ReviewPoint[] {
  return describedTankReview(input).map(plainPoint);
}

/** Ce que le bilan lit du bac `world`, dans son état courant. */
function reviewInput(world: World): ReviewInput {
  return {
    sample: waterSample(world.water, world.environment, world.tick),
    animals: world.entities.length,
    load: waterLoad(world.entities),
    liters: waterLiters(environmentWater(world)),
    averageHunger: healthSummary(world.entities).averageHunger,
    pellets: world.food.length,
    mixes: mixWarnings(environmentById(world.environment).species, populationCounts(world)),
    species: [...new Set(world.entities.map((entity) => entity.species))],
    hardness: waterHardness(world.water, world.environment),
    fry: fryShelterCount(world.entities, world.decor, world),
  };
}

/** Bilan du bac `world`, avec ses textes décrits (interface, #1052). */
export function describedWorldReview(world: World): readonly DescribedReviewPoint[] {
  return describedTankReview(reviewInput(world));
}

/** Bilan du bac `world`, lu sur son état courant. */
export function worldReview(world: World): readonly ReviewPoint[] {
  return tankReview(reviewInput(world));
}
