import type { Locale } from '../../core/i18n/i18n';
import type { ScenarioCompound, ScenarioCondition } from '../../sim/classroom-scenario';
import { speciesLabelsIn } from '../catalog-texts/catalog-texts';
import { maintenanceTaskLabel } from '../dashboard-texts/dashboard-texts';
import { currentLevelKey } from '../equipment-texts/equipment-texts';
import type { NestGoal } from '../../sim/bubble-nest';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';
import { formatReportNumber } from './scenario-report-format';

/** Libellé de chaque état visé du nid de bulles (#1229). */
const NEST_GOAL_KEYS: Readonly<Record<NestGoal, MessageKey>> = {
  construction: 'scenario.nestPhase.construction',
  acheve: 'scenario.nestPhase.acheve',
};

/** Chiffres après la virgule au plus : concentrations et pH au centième, le reste au dixième. */
const MG_DIGITS = 2;
const PH_DIGITS = 2;
/** Réserve de tanins des feuilles de catappa (#1246) : au centième, comme `catappaStrength`. */
const TANNINS_DIGITS = 2;
const CELSIUS_DIGITS = 1;
const HOURS_DIGITS = 1;
const HARDNESS_DIGITS = 1;
const PERCENT_DIGITS = 1;

/** Tolérance de l'arrondi : 0,05 × 100 vaut 5,000000000000001 en virgule flottante. */
const ROUNDING_TOLERANCE = 1e-9;

/**
 * `value` écrit avec au plus `maxDigits` chiffres après la virgule, sans zéro inutile
 * (« 0,05 », « 27 », « 6,5 »), selon la langue ; non fini : 0.
 */
export function formatExpectedNumber(value: number, maxDigits: number, locale: Locale): string {
  const finite = Number.isFinite(value) ? value : 0;
  let digits = 0;
  while (digits < maxDigits) {
    const scaled = finite * 10 ** digits;
    if (Math.abs(Math.round(scaled) - scaled) < ROUNDING_TOLERANCE) {
      break;
    }
    digits += 1;
  }
  return formatReportNumber(finite, digits, locale);
}

/** Outils d'écriture d'une valeur attendue : traduction et nombres dans la langue choisie. */
interface ExpectedWriter {
  readonly t: Translate;
  number(value: number, maxDigits: number): string;
  compound(compound: ScenarioCompound): string;
}

/** Condition d'un genre donné. */
type ConditionOf<K extends ScenarioCondition['kind']> = Extract<ScenarioCondition, { kind: K }>;

/** Écriture de la valeur attendue d'un genre de condition. */
type ConditionWriter<K extends ScenarioCondition['kind']> = (
  condition: ConditionOf<K>,
  writer: ExpectedWriter,
) => string;

/**
 * Valeur attendue de chaque genre de condition (#1146) : un genre ajouté à `ScenarioCondition`
 * sans son écriture ici ne compile pas. Les seuils viennent de la condition elle-même.
 */
const CONDITION_WRITERS: { readonly [K in ScenarioCondition['kind']]: ConditionWriter<K> } = {
  'animals-at-least': (c, w) => w.t('scenario.condition.animalsAtLeast', { count: c.count }),
  'animals-at-most': (c, w) => w.t('scenario.condition.animalsAtMost', { count: c.count }),
  fed: (_c, w) => w.t('scenario.condition.fed'),
  'compound-at-least': (c, w) =>
    w.t('scenario.condition.compoundAtLeast', {
      compound: w.compound(c.compound),
      value: w.number(c.mgPerLiter, MG_DIGITS),
    }),
  'compound-at-most': (c, w) =>
    w.t('scenario.condition.compoundAtMost', {
      compound: w.compound(c.compound),
      value: w.number(c.mgPerLiter, MG_DIGITS),
    }),
  'maintenance-done': (c, w) =>
    w.t('scenario.condition.maintenance', { task: maintenanceTaskLabel(w.t, c.task) }),
  'temperature-at-most': (c, w) =>
    w.t('scenario.condition.temperatureAtMost', { value: w.number(c.celsius, CELSIUS_DIGITS) }),
  'temperature-at-least': (c, w) =>
    w.t('scenario.condition.temperatureAtLeast', { value: w.number(c.celsius, CELSIUS_DIGITS) }),
  'heater-at-least': (c, w) =>
    w.t('scenario.condition.heaterAtLeast', { value: w.number(c.celsius, CELSIUS_DIGITS) }),
  'ich-visible-at-least': (c, w) => w.t('scenario.condition.ichVisibleAtLeast', { count: c.count }),
  'ich-treatment-active': (_c, w) => w.t('scenario.condition.ichTreatment'),
  'ich-infected-at-most': (c, w) => w.t('scenario.condition.ichInfectedAtMost', { count: c.count }),
  'plants-at-least': (c, w) => w.t('scenario.condition.plantsAtLeast', { count: c.count }),
  'ph-at-least': (c, w) =>
    w.t('scenario.condition.phAtLeast', { value: w.number(c.ph, PH_DIGITS) }),
  'ph-at-most': (c, w) => w.t('scenario.condition.phAtMost', { value: w.number(c.ph, PH_DIGITS) }),
  'kh-at-least': (c, w) =>
    w.t('scenario.condition.khAtLeast', { value: w.number(c.kh, HARDNESS_DIGITS) }),
  'lighting-at-most': (c, w) =>
    w.t('scenario.condition.lightingAtMost', { value: w.number(c.hours, HOURS_DIGITS) }),
  'algae-visible-at-most': (c, w) =>
    w.t('scenario.condition.algaeVisibleAtMost', { count: c.count }),
  'algae-coverage-at-most': (c, w) =>
    w.t('scenario.condition.algaeCoverageAtMost', {
      value: w.number(c.coverage * 100, PERCENT_DIGITS),
    }),
  'sponge-dirt-at-most': (c, w) =>
    w.t('scenario.condition.spongeDirtAtMost', {
      value: w.number(c.dirt * 100, PERCENT_DIGITS),
    }),
  'filter-maturity-at-least': (c, w) =>
    w.t('scenario.condition.filterMaturityAtLeast', {
      value: w.number(c.maturity * 100, PERCENT_DIGITS),
    }),
  'bacteria-starter-active': (_c, w) => w.t('scenario.condition.bacteriaStarter'),
  'feeder-installed-and-filled': (_c, w) => w.t('scenario.condition.feederFilled'),
  'days-elapsed-at-least': (c, w) =>
    w.t('scenario.condition.daysElapsedAtLeast', { count: c.days }),
  'eggs-at-least': (c, w) => w.t('scenario.condition.eggsAtLeast', { count: c.count }),
  'egg-hatched': (_c, w) => w.t('scenario.condition.eggHatched'),
  'animal-in-quarantine': (c, w) =>
    w.t('scenario.condition.animalInQuarantine', {
      species: speciesLabelsIn(w.t, c.species).singular,
    }),
  'quarantine-treatment-active': (_c, w) => w.t('scenario.condition.quarantineTreatment'),
  'leftover-food-at-most': (c, w) =>
    w.t('scenario.condition.leftoverFoodAtMost', { count: c.count }),
  'ration-at-most': (c, w) => w.t('scenario.condition.rationAtMost', { count: c.pellets }),
  'ration-kept-days': (c, w) =>
    w.t('scenario.condition.rationKeptDays', { count: c.pellets, days: c.days }),
  'current-at-least': (c, w) =>
    w.t('scenario.condition.currentAtLeast', { level: w.t(currentLevelKey(c.level)) }),
  'fin-rot-visible-at-most': (c, w) =>
    w.t('scenario.condition.finRotVisibleAtMost', { count: c.count }),
  'velvet-visible-at-most': (c, w) =>
    w.t('scenario.condition.velvetVisibleAtMost', { count: c.count }),
  'fungus-visible-at-most': (c, w) =>
    w.t('scenario.condition.fungusVisibleAtMost', { count: c.count }),
  'exuviae-at-least': (c, w) => w.t('scenario.condition.exuviaeAtLeast', { count: c.count }),
  'bubble-nest-at-least': (c, w) =>
    w.t('scenario.condition.bubbleNestAtLeast', { phase: w.t(NEST_GOAL_KEYS[c.phase]) }),
  'chlorine-at-most': (c, w) =>
    w.t('scenario.condition.chlorineAtMost', { value: w.number(c.mgPerLiter, MG_DIGITS) }),
  'dropsy-visible-at-most': (c, w) =>
    w.t('scenario.condition.dropsyVisibleAtMost', { count: c.count }),
  'fry-alive-at-least': (c, w) => w.t('scenario.condition.fryAliveAtLeast', { count: c.count }),
  'carbon-absent': (_c, w) => w.t('scenario.condition.carbonAbsent'),
  'ph-regulator-doses-at-most': (c, w) =>
    w.t('scenario.condition.phRegulatorDosesAtMost', { count: c.doses }),
  'glass-tap-stress-at-most': (c, w) =>
    w.t('scenario.condition.glassTapStressAtMost', { count: c.count }),
  'shrimp-count-at-least': (c, w) =>
    w.t('scenario.condition.shrimpCountAtLeast', { count: c.count }),
  'sludge-at-most': (c, w) => w.t('scenario.condition.sludgeAtMost', { count: c.count }),
  'scavengers-at-least': (c, w) => w.t('scenario.condition.scavengersAtLeast', { count: c.count }),
  'anemone-guests-at-least': (c, w) =>
    w.t('scenario.condition.anemoneGuestsAtLeast', { count: c.count }),
  'night-rest-observed': (c, w) =>
    w.t('scenario.condition.nightRestObserved', {
      rest: w.number(c.rest * 100, 0),
      health: w.number(c.health * 100, 0),
    }),
  'transfer-acclimated': (c, w) =>
    w.t('scenario.condition.transferAcclimated', {
      species: speciesLabelsIn(w.t, c.species).singular,
      temperature: w.number(c.temperature, CELSIUS_DIGITS),
      ph: w.number(c.ph, PH_DIGITS),
    }),
  'grazer-balance': (c, w) =>
    w.t('scenario.condition.grazerBalance', {
      grazers: c.grazers,
      coverage: w.number(c.coverage * 100, PERCENT_DIGITS),
      growth: w.number(c.growth, 0),
    }),
  'sponge-clean-bacteria-kept': (c, w) =>
    w.t('scenario.condition.spongeRinsedGently', {
      dirt: w.number(c.dirt * 100, PERCENT_DIGITS),
      maturity: w.number(c.maturity * 100, PERCENT_DIGITS),
    }),
  'lighting-balance': (c, w) =>
    w.t('scenario.condition.lightingBalance', {
      min: w.number(c.min, HOURS_DIGITS),
      max: w.number(c.max, HOURS_DIGITS),
      coverage: w.number(c.coverage * 100, PERCENT_DIGITS),
      growth: w.number(c.growth, 0),
    }),
  'feeder-rations-at-most': (c, w) =>
    w.t('scenario.condition.feederRationsAtMost', {
      rations: w.number(c.rations, 0),
      stock: w.number(c.stock, 0),
    }),
  'hardness-compatible-species': (c, w) =>
    w.t('scenario.condition.hardnessCompatibleSpecies', { count: w.number(c.count, 0) }),
  'nitrate-algae-at-most': (c, w) =>
    w.t('scenario.condition.nitrateAlgaeAtMost', {
      nitrate: w.number(c.nitrate, MG_DIGITS),
      coverage: w.number(c.coverage * 100, PERCENT_DIGITS),
    }),
  'school-complete': (c, w) =>
    w.t('scenario.condition.schoolComplete', { count: w.number(c.count, 0) }),
  'neighbours-compatible': (c, w) =>
    w.t('scenario.condition.neighboursCompatible', { count: w.number(c.count, 0) }),
  'deficiency-at-most': (c, w) =>
    w.t('scenario.condition.deficiencyAtMost', {
      value: w.number(c.deficiency * 100, PERCENT_DIGITS),
    }),
  'tannins-at-least': (c, w) =>
    w.t('scenario.condition.tanninsAtLeast', { value: w.number(c.strength, TANNINS_DIGITS) }),
  'quarantine-days-at-least': (c, w) =>
    w.t('scenario.condition.quarantineDaysAtLeast', {
      species: speciesLabelsIn(w.t, c.species).singular,
      count: c.days,
    }),
  'capacity-respected-with-animals': (c, w) =>
    w.t('scenario.condition.capacityRespected', {
      count: w.number(c.count, 0),
      species: speciesLabelsIn(w.t, c.species).plural,
    }),
};

/**
 * Valeur attendue d'une consigne, pour la fiche de l'enseignant (#1146) : la condition de
 * réussite écrite dans la langue choisie (« Ammoniaque : au moins 0,05 mg/L »). Aucune valeur
 * n'est recopiée : tout vient de la condition du scénario.
 */
export function expectedValueText(
  t: Translate,
  condition: ScenarioCondition,
  locale: Locale,
): string {
  const writer: ExpectedWriter = {
    t,
    number: (value, maxDigits) => formatExpectedNumber(value, maxDigits, locale),
    compound: (compound) => t(`review.${compound}.name`),
  };
  const write = CONDITION_WRITERS[condition.kind] as (
    condition: ScenarioCondition,
    writer: ExpectedWriter,
  ) => string;
  return write(condition, writer);
}
