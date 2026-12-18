import {
  BACTERIA_STARTER_DOSE,
  doseBacteriaStarterInPlace,
  type BacteriaStarterOutcome,
} from './bacteria-starter';
import { type ScraperRay, setLightingInPlace } from './algae';
import { environmentWater } from './environment';
import { rinseFilterInPlace, type FilterRinseWater } from './filter-rinse';
import { setLampOnInPlace } from './lamp';
import {
  dosePhRegulatorInPlace,
  type PhRegulatorDirection,
  type PhRegulatorOutcome,
} from './ph-regulator';
import { siphonedFood, siphonFloorPoint, type FloorPoint } from './siphon';
import { applyTreatmentInPlace, type TreatmentKind, type TreatmentOutcome } from './treatment';
import { treatmentContextOf } from './treatment-context';
import { changeWaterInPlace, setHeaterInPlace, type MutableWaterState } from './water';
import { setCarbonInPlace, type CarbonOutcome } from './water-carbon';
import {
  doseConditionerInPlace,
  type ConditionerKind,
  type ConditionerOutcome,
} from './water-conditioner';
import { cloneWorld } from './world-clone';
import type { MutableWorld, SiphonPass, World } from './world-types';

/** Gestes de soin sur l'eau du bac (#1247 : sortis de `sim/world.ts`). */

/**
 * Geste de soin contre les points blancs, le velours et les champignons
 * (`applyTreatmentInPlace`, issues #361, #532, #548), **en modifiant** l'eau de `world` s'il
 * est accepté : quantité `amount` (°C, g/L ou dose) du traitement `kind`, avec les espèces et
 * les malades du bac (`treatmentContextOf`). Réservé au propriétaire unique du monde (`ui/aquarium-host`).
 */
export function treatWorldInPlace(
  world: MutableWorld,
  kind: TreatmentKind,
  amount: number,
): TreatmentOutcome {
  const context = treatmentContextOf(world.environment, world.entities);
  return applyTreatmentInPlace(world.water as MutableWaterState, kind, amount, context);
}

/**
 * Dose d'amorce de bactéries (issue #529, `doseBacteriaStarterInPlace`), **en modifiant**
 * `world`. Réservé au propriétaire unique du monde (`ui/aquarium-host`).
 */
export function doseWorldBacteriaStarterInPlace(world: MutableWorld): BacteriaStarterOutcome {
  return doseBacteriaStarterInPlace(world.water as MutableWaterState, BACTERIA_STARTER_DOSE);
}

/**
 * Dose de conditionneur (issue #530, `doseConditionerInPlace`), **en modifiant** `world`.
 * Réservé au propriétaire unique du monde (`ui/aquarium-host`).
 */
export function doseWorldConditionerInPlace(
  world: MutableWorld,
  kind: ConditionerKind,
): ConditionerOutcome {
  return doseConditionerInPlace(world.water as MutableWaterState, kind, 1);
}

/** Place ou retire le charbon actif (issue #531), **en modifiant** `world`. */
export function setWorldCarbonInPlace(world: MutableWorld, present: boolean): CarbonOutcome {
  return setCarbonInPlace(world.water as MutableWaterState, present);
}

/** Dose de régulateur de pH (issue #531), **en modifiant** `world`. */
export function doseWorldPhRegulatorInPlace(
  world: MutableWorld,
  direction: PhRegulatorDirection,
): PhRegulatorOutcome {
  return dosePhRegulatorInPlace(world.water as MutableWaterState, direction);
}

/** Active ou non les changements d'eau à l'eau non traitée (issue #530), **en modifiant**. */
export function setWorldUntreatedTapInPlace(world: MutableWorld, untreated: boolean): void {
  const water = world.water as MutableWaterState;
  if (untreated) {
    water.untreatedTap = true;
  } else {
    delete water.untreatedTap;
  }
}

/**
 * Changement d'eau (`changeWaterInPlace`, issue #206) : renvoie un nouvel état, `world`
 * n'est jamais modifié.
 */
export function changeWorldWater(world: World): World {
  const next = cloneWorld(world);
  changeWorldWaterInPlace(next);
  return next;
}

/**
 * Comme `changeWorldWater`, **en modifiant** `world`. Réservé au propriétaire unique du
 * monde (`ui/aquarium-host`), comme `advanceInPlace`.
 */
export function changeWorldWaterInPlace(world: MutableWorld): void {
  changeWaterInPlace(world.water as MutableWaterState, world.environment);
}

/**
 * Rinçage de l'éponge du filtre (#606), **en modifiant** `world` : dans l'eau du bac, rien ne
 * change ; au robinet, le chlore tue une part des bactéries (`rinseFilterInPlace`). Réservé au
 * propriétaire unique du monde, comme `changeWorldWaterInPlace`.
 */
export function rinseWorldFilterInPlace(world: MutableWorld, rinse: FilterRinseWater): void {
  rinseFilterInPlace(world.water as MutableWaterState, rinse);
}

/**
 * Passage du siphon (#605), **en modifiant** `world` : chaque rayon `rays` vise un point du
 * sol (`siphonFloorPoint`) ; les granulés posés autour sont retirés (`siphonedFood`). L'eau
 * retirée n'est pas appliquée ici : la séance la compte et l'eau neuve dilue
 * (`refillWorldWaterInPlace`).
 */
export function siphonWorldInPlace(world: MutableWorld, rays: readonly ScraperRay[]): SiphonPass {
  const water = environmentWater(world);
  const points: FloorPoint[] = [];
  for (const ray of rays) {
    const point = siphonFloorPoint(ray, water);
    if (point !== null) {
      points.push(point);
    }
  }
  const touched = siphonedFood(world.food, points);
  if (touched.length > 0) {
    const gone = new Set(touched);
    world.food = world.food.filter((_, index) => !gone.has(index));
  }
  return { points: points.length, food: touched.length };
}

/**
 * Eau neuve versée au seau (#605), **en modifiant** `world` : la part `share` est remplacée
 * (`changeWaterInPlace`) par de l'eau à `temperature` °C, avec le chlore du robinet si le
 * conditionneur a été oublié (`conditioner` faux).
 */
export function refillWorldWaterInPlace(
  world: MutableWorld,
  share: number,
  conditioner: boolean,
  temperature: number,
): void {
  changeWaterInPlace(world.water as MutableWaterState, world.environment, share, {
    untreated: !conditioner,
    temperature,
  });
}

/**
 * Consigne du chauffage (`setHeaterInPlace`, issue #207) : renvoie un nouvel état, `world`
 * n'est jamais modifié.
 * @throws RangeError comme `setHeaterInPlace`.
 */
export function setWorldHeater(world: World, temperature: number): World {
  const next = cloneWorld(world);
  setWorldHeaterInPlace(next, temperature);
  return next;
}

/**
 * Comme `setWorldHeater`, **en modifiant** `world` ; renvoie la consigne retenue (arrondie
 * au dixième). Réservé au propriétaire unique du monde (`ui/aquarium-host`).
 * @throws RangeError comme `setHeaterInPlace` (monde inchangé).
 */
export function setWorldHeaterInPlace(world: MutableWorld, temperature: number): number {
  return setHeaterInPlace(world.water as MutableWaterState, temperature);
}

/**
 * Durée d'éclairage du bac (issue #476, `setLightingInPlace`), **en modifiant** `world` :
 * heures entières par jour, valeur par défaut non écrite. Renvoie faux, sans rien changer,
 * hors de [`MIN_LIGHTING_HOURS`, `MAX_LIGHTING_HOURS`].
 */
export function setWorldLightingInPlace(world: MutableWorld, hours: number): boolean {
  return setLightingInPlace(world.water as MutableWaterState, hours);
}

/**
 * Heure d'allumage de la lampe du bac (issue #584, `setLampOnInPlace`), **en modifiant**
 * `world` : heure entière de 0 à 23, valeur par défaut non écrite. Renvoie faux, sans rien
 * changer, hors de ces heures.
 */
export function setWorldLampOnInPlace(world: MutableWorld, hour: number): boolean {
  return setLampOnInPlace(world.water as MutableWaterState, hour);
}
