import { algaeLevel, isFreshwaterTank } from './algae';
import {
  alertText,
  animalCountText,
  composeAlertText,
  joinAlertTexts,
  type AlertText,
  type AlertTextKey,
  type AlertTexts,
  type AlertTextValue,
} from './alert-text';
import type { GuidePage } from './care-guide';
import type { MixWarning } from './compatibility';
import type { EnvironmentId } from './environment';
import { HUNGRY_AVERAGE, type HealthSummary } from './health-summary';
import { MIX_REASON_TEXT, SPECIES_LABELS } from './species-catalog';
import { spongeDirtPercent } from './filter-rinse';
import { isSpongeClogged } from './sponge-clogging';
import { tenthText } from './treatment';
import type { TreatmentReadout } from './treatment-text';
import { MAX_HEATER_TEMPERATURE, MIN_HEATER_TEMPERATURE, WATER_CHANGE_SHARE } from './water';
import { CHLORINE_HARMFUL } from './water-conditioner';
import {
  compoundLevel,
  formatTenth,
  sampleReference,
  temperatureLevel,
  type GaugeLevel,
  type WaterSample,
} from './water-dashboard';
import { phZone, type PhBands } from './water-ph';
import type { WaterCompound } from './water-quality';

/**
 * Alertes du tableau de bord (issue #260, addendum de l'ADR 0059) : à partir du relevé de
 * l'eau et de la synthèse de santé, une liste d'alertes ordonnée par gravité, chacune avec un
 * message court, une cause probable et une action conseillée. Fonctions pures, sans hasard
 * ni horloge ; rien ici n'écrit dans le monde.
 *
 * Règles :
 * - **une alerte par sujet** (identifiant unique) : un composé, la température, le pH, la
 *   faim, la santé ou le mélange d'espèces déconseillé (issue #271) ; jamais de doublon ;
 * - **seuils** : ceux des jauges (`levelOf` et seuils de `sim/water-quality.ts`, zones du pH
 *   de `sim/water-ph.ts`, seuils de `sim/health-summary.ts`) : une jauge orange donne une
 *   alerte « attention », une jauge rouge une alerte « critique », une jauge verte aucune ;
 * - **ordre** : critiques d'abord, puis à gravité égale l'ordre fixe `ALERT_ORDER` (causes
 *   dans l'eau, puis faim, puis santé, conséquence des autres) : stable d'un relevé à l'autre ;
 * - une valeur non finie donne une alerte critique « mesure invalide » (jamais rassurante) ;
 * - **points blancs** (issue #366, ADR 0089) : une alerte dès qu'un animal en montre les
 *   signes (`HealthSummary.ich`), critique au stade aggravé, avec un lien vers la page
 *   « Maladies » du wiki (`wiki`) ; ces animaux ne sont plus comptés dans l'alerte de santé,
 *   qui ne parle que des autres malades ;
 * - **pourriture des nageoires** (issue #485, ADR 0114) : de même, une alerte dès qu'un animal
 *   a les nageoires effilochées (`HealthSummary.finRot`), critique au stade avancé, avec sa
 *   cause (eau trop chargée) et l'action (changer l'eau), et le lien « Maladies » ;
 * - **velours** (issue #532, ADR 0124) : de même, une alerte dès qu'un animal porte le voile
 *   doré (`HealthSummary.velvet`), critique au stade avancé, avec le bon remède (le
 *   médicament, pas le sel) et le lien « Maladies » ;
 * - **champignons** (issue #548, ADR 0128) : de même, une alerte dès qu'un animal porte le coton
 *   blanc (`HealthSummary.fungus`), critique au stade avancé, avec la cause (blessure ou
 *   faiblesse), le remède (médicament et eau propre) et le lien « Maladies » ;
 * - **hydropisie** (issue #565, ADR 0132) : de même, une alerte dès qu'un animal a le ventre
 *   gonflé (`HealthSummary.dropsy`), critique au stade avancé (écailles hérissées), avec la
 *   cause (eau dégradée longtemps), les gestes (quarantaine, eau propre) et, au stade avancé,
 *   le conseil d'euthanasie sans souffrance ; lien « Maladies » ;
 * - **chlore** (issue #530) : absent tant que le chlore est à 0 ; critique dès qu'il nuit ;
 * - **traitement en cours** (issue #361, ADR 0091) : une alerte « attention » tant que la cure
 *   avance, avec les jours restants et, pour le médicament, le délai avant de redoser ;
 * - **distributeur vide** (issue #583) : une alerte « attention » tant que la réserve du
 *   distributeur automatique est vide ;
 * - **filtre encrassé** (issue #1164) : une alerte « attention » dès que l'éponge atteint
 *   `SPONGE_CLOGGED_ALERT`, avec le geste (rincer l'éponge dans l'eau du bac).
 *
 * Les causes et actions sont des **textes de jeu** : elles décrivent le modèle de la
 * simulation (`sim/water.ts`, `sim/wellbeing.ts`), simplifié, pas une règle d'aquariophilie.
 */

/** Gravité d'une alerte, de la plus forte à la plus faible. */
export type AlertSeverity = 'critique' | 'attention';

/** Libellé affiché de chaque gravité. */
export const ALERT_SEVERITY_LABELS: Readonly<Record<AlertSeverity, string>> = {
  critique: 'Critique',
  attention: 'Attention',
};

/** Sujet d'une alerte (identifiant unique). */
export type AlertId =
  | WaterCompound
  | 'chlorine'
  | 'temperature'
  | 'ph'
  | 'ich'
  | 'finRot'
  | 'velvet'
  | 'fungus'
  | 'dropsy'
  | 'treatment'
  | 'carbon'
  | 'hunger'
  | 'health'
  | 'mix'
  | 'algae'
  | 'feeder'
  | 'sponge';

/** Ordre des alertes de même gravité. */
export const ALERT_ORDER: readonly AlertId[] = [
  'chlorine',
  'ammonia',
  'nitrite',
  'temperature',
  'ph',
  'ich',
  'finRot',
  'velvet',
  'fungus',
  'dropsy',
  'treatment',
  'carbon',
  'hunger',
  'feeder',
  'sponge',
  'nitrate',
  'algae',
  'mix',
  'health',
];

/** Nombre d'alertes affichées au plus ; les autres sont comptées (« +N »). */
export const MAX_SHOWN_ALERTS = 3;

/** Une alerte. Objet de données pur. */
export interface DashboardAlert {
  readonly id: AlertId;
  readonly severity: AlertSeverity;
  /** Message court (« Nitrites trop hauts »). */
  readonly message: string;
  /** Cause probable (« filtre jeune ou trop de poissons »). */
  readonly cause: string;
  /** Action conseillée (« Changer l'eau »). */
  readonly action: string;
  /** Page du wiki à ouvrir depuis l'alerte (`sim/care-guide.ts`) ; absente : aucune. */
  readonly wiki?: GuidePage;
  /** Message, cause et action décrits (`sim/alert-text.ts`) : l'interface les traduit (#1051). */
  readonly texts: AlertTexts;
}

/** Ce que les alertes lisent : eau exacte, zones du pH, santé, mélanges déconseillés. */
export interface AlertInput {
  readonly sample: WaterSample;
  readonly phBands: PhBands;
  readonly health: HealthSummary;
  /**
   * Mélanges déconseillés de la population affichée (`mixWarnings`, `sim/compatibility.ts`),
   * absent ou vide : aucun (issue #271).
   */
  readonly mixes?: readonly MixWarning[];
  /** Traitement des points blancs en cours (`treatmentReadout`, issue #361) ; absent : aucun. */
  readonly treatment?: TreatmentReadout | null;
  /** Vrai si le distributeur automatique du bac est vide (issue #583) ; absent : aucun. */
  readonly feederEmpty?: boolean;
}

const SEVERITY_OF: Readonly<Record<GaugeLevel, AlertSeverity | null>> = {
  vert: null,
  orange: 'attention',
  rouge: 'critique',
};

const INVALID_CAUSE = alertText('invalid.cause');
const CHANGE_WATER = alertText('changeWater', { percent: Math.round(WATER_CHANGE_SHARE * 100) });

/** Alerte décrite par ses textes (#1051) : la simulation en compose le français. */
function alertOf(
  id: AlertId,
  severity: AlertSeverity,
  texts: AlertTexts,
  wiki?: GuidePage,
): DashboardAlert {
  const alert = {
    id,
    severity,
    message: composeAlertText(texts.message),
    cause: composeAlertText(texts.cause),
    action: composeAlertText(texts.action),
    texts,
  };
  return wiki === undefined ? alert : { ...alert, wiki };
}

/** Textes de chaque composé : message, cause probable, action. */
const COMPOUND_TEXTS: Readonly<Record<WaterCompound, AlertTexts>> = {
  ammonia: {
    message: alertText('ammonia.message'),
    cause: alertText('ammonia.cause'),
    action: alertText('ammonia.action', { changeWater: CHANGE_WATER }),
  },
  nitrite: {
    message: alertText('nitrite.message'),
    cause: alertText('nitrite.cause'),
    action: alertText('nitrite.action', { changeWater: CHANGE_WATER }),
  },
  nitrate: {
    message: alertText('nitrate.message'),
    cause: alertText('nitrate.cause'),
    action: CHANGE_WATER,
  },
};

function compoundAlert(compound: WaterCompound, value: number): DashboardAlert | null {
  const severity = SEVERITY_OF[compoundLevel(compound, value)];
  if (severity === null) {
    return null;
  }
  const texts = COMPOUND_TEXTS[compound];
  return alertOf(compound, severity, {
    ...texts,
    cause: Number.isFinite(value) ? texts.cause : INVALID_CAUSE,
  });
}

/**
 * Chlore (issue #530) : aucune alerte sans chlore, « attention » sous le seuil de nocivité,
 * « critique » au-delà. Renvoie à la page « Produits et traitements » du wiki.
 */
export function chlorineAlert(chlorine: number | undefined): DashboardAlert | null {
  if (chlorine === undefined || chlorine === 0) {
    return null;
  }
  const finite = Number.isFinite(chlorine);
  return alertOf(
    'chlorine',
    finite && chlorine < CHLORINE_HARMFUL ? 'attention' : 'critique',
    {
      message: alertText('chlorine.message'),
      cause: finite ? alertText('chlorine.cause') : INVALID_CAUSE,
      action: alertText('chlorine.action'),
    },
    'produits',
  );
}

function temperatureAlert(sample: WaterSample): DashboardAlert | null {
  const reference = sampleReference(sample);
  const severity = SEVERITY_OF[temperatureLevel(sample.temperature, sample.environment, reference)];
  if (severity === null) {
    return null;
  }
  if (!Number.isFinite(sample.temperature)) {
    return alertOf('temperature', severity, {
      message: alertText('temperature.abnormal'),
      cause: INVALID_CAUSE,
      action: temperatureAdvice(true, reference).action,
    });
  }
  const hot = sample.temperature > reference;
  return alertOf('temperature', severity, {
    message: alertText(hot ? 'temperature.hot' : 'temperature.cold'),
    ...temperatureAdvice(hot, reference),
  });
}

/**
 * Cause et action d'une eau trop chaude (`hot`) ou trop froide pour la référence `reference`
 * (issue #866), arrondie au dixième. Référence hors des bornes du chauffage (bassin en hiver) :
 * aucune consigne ne l'atteint ; si le chauffage pousse l'eau du mauvais côté, le régler au
 * plus près, sinon laisser l'eau rejoindre la saison.
 */
function temperatureAdvice(hot: boolean, reference: number): Pick<AlertTexts, 'cause' | 'action'> {
  const bound = Math.min(Math.max(reference, MIN_HEATER_TEMPERATURE), MAX_HEATER_TEMPERATURE);
  const temperature = formatTenth(reference);
  if (bound === reference || !Number.isFinite(reference)) {
    return {
      cause: alertText(hot ? 'temperature.heaterHigh' : 'temperature.heaterLow'),
      action: alertText('temperature.setHeater', { temperature }),
    };
  }
  const cause = alertText(hot ? 'temperature.warmerThanSeason' : 'temperature.colderThanSeason', {
    temperature,
  });
  // Chauffage du mauvais côté (assez chaud pour un hiver sous sa borne basse) : au plus près.
  const heaterPushes = hot === reference < MIN_HEATER_TEMPERATURE;
  const action = heaterPushes
    ? alertText(hot ? 'temperature.heaterLowest' : 'temperature.heaterHighest', {
        temperature: formatTenth(bound),
      })
    : alertText('temperature.waitSeason');
  return { cause, action };
}

/** Message, cause et action décrits par leurs seules clés. */
function keyTexts(message: AlertTextKey, cause: AlertTextKey, action: AlertTextKey): AlertTexts {
  return { message: alertText(message), cause: alertText(cause), action: alertText(action) };
}

function phAlert(ph: number, bands: PhBands): DashboardAlert | null {
  const zone = phZone(ph, bands);
  if (zone === 'ideal') {
    return null;
  }
  if (bands.tolerated === null) {
    return alertOf(
      'ph',
      'critique',
      keyTexts('ph.impossible', 'ph.impossibleCause', 'ph.removeSpecies'),
    );
  }
  if (!Number.isFinite(ph)) {
    return alertOf('ph', 'critique', {
      message: alertText('ph.abnormal'),
      cause: INVALID_CAUSE,
      action: CHANGE_WATER,
    });
  }
  if (zone === 'tolere' && bands.ideal === null) {
    // Zone tolérée sans plage idéale commune : rien à corriger dans l'eau, à surveiller.
    return alertOf('ph', 'attention', keyTexts('ph.noIdeal', 'ph.noIdealCause', 'ph.watch'));
  }
  const acid = ph < (bands.ideal ?? bands.tolerated).min;
  if (zone === 'tolere') {
    return alertOf(
      'ph',
      'attention',
      acid
        ? keyTexts('ph.slightlyAcid', 'ph.acidifying', 'ph.planWaterChange')
        : keyTexts('ph.slightlyBasic', 'ph.newWaterBasic', 'ph.watch'),
    );
  }
  return alertOf('ph', 'critique', {
    message: alertText(acid ? 'ph.tooAcid' : 'ph.tooBasic'),
    cause: alertText(acid ? 'ph.agedWater' : 'ph.tooBasicForSpecies'),
    action: acid ? CHANGE_WATER : alertText('ph.checkSpecies'),
  });
}

/** « 1 animal », « 3 animaux ». */
export function animalCount(count: number): string {
  return composeAlertText(animalCountText(count));
}

function hungerAlert(health: HealthSummary): DashboardAlert | null {
  if (health.starving > 0) {
    return alertOf('hunger', 'critique', {
      message: alertText('hunger.starving'),
      cause: alertText('hunger.starvingCause', { animals: animalCountText(health.starving) }),
      action: alertText('hunger.feed'),
    });
  }
  if (health.averageHunger !== null && health.averageHunger >= HUNGRY_AVERAGE) {
    return alertOf(
      'hunger',
      'attention',
      keyTexts('hunger.hungry', 'hunger.hungryCause', 'hunger.feedSoon'),
    );
  }
  return null;
}

/**
 * Cause d'une maladie : `cause`, puis les animaux touchés (`count`) et, s'il y en a, ceux au
 * stade grave (`severe`, « aggravé » ou « avancé » selon `stage`).
 */
function diseaseCause(
  cause: AlertTextKey,
  count: number,
  severe: number,
  stage: 'disease.aggravated' | 'disease.advanced' = 'disease.advanced',
): AlertText {
  const touched = alertText(count > 1 ? 'disease.touched.many' : 'disease.touched.one', {
    cause: alertText(cause),
    count,
  });
  return severe > 0 ? alertText(stage, { cause: touched, count: severe }) : touched;
}

/**
 * Points blancs (issue #366) : animaux qui en montrent les signes, critique dès qu'un est au
 * stade aggravé. Renvoie à la page « Maladies » du wiki ; l'action renvoie aux soins (#361).
 */
export function ichAlert(health: HealthSummary): DashboardAlert | null {
  if (health.ich <= 0) {
    return null;
  }
  return alertOf(
    'ich',
    health.ichAggravated > 0 ? 'critique' : 'attention',
    {
      message: alertText('ich.message'),
      cause: diseaseCause('ich.cause', health.ich, health.ichAggravated, 'disease.aggravated'),
      action: alertText('ich.action'),
    },
    'maladies',
  );
}

/**
 * Pourriture des nageoires (issue #485) : animaux aux nageoires effilochées, critique dès qu'un
 * est au stade avancé. Cause : l'eau ; action : la corriger (changer l'eau), la guérison suit
 * seule. Renvoie à la page « Maladies » du wiki.
 */
export function finRotAlert(health: HealthSummary): DashboardAlert | null {
  if (health.finRot <= 0) {
    return null;
  }
  return alertOf(
    'finRot',
    health.finRotAdvanced > 0 ? 'critique' : 'attention',
    {
      message: alertText('finRot.message'),
      cause: diseaseCause('finRot.cause', health.finRot, health.finRotAdvanced),
      action: alertText('finRot.action', { changeWater: CHANGE_WATER }),
    },
    'maladies',
  );
}

/**
 * Velours (issue #532) : animaux au voile doré, critique dès qu'un est au stade avancé. L'action
 * nomme le seul remède du jeu (le médicament) pour ne pas le confondre avec les points blancs.
 * Renvoie à la page « Maladies » du wiki.
 */
export function velvetAlert(health: HealthSummary): DashboardAlert | null {
  if (health.velvet <= 0) {
    return null;
  }
  return alertOf(
    'velvet',
    health.velvetAdvanced > 0 ? 'critique' : 'attention',
    {
      message: alertText('velvet.message'),
      cause: diseaseCause('velvet.cause', health.velvet, health.velvetAdvanced),
      action: alertText('velvet.action'),
    },
    'maladies',
  );
}

/**
 * Champignons (issue #548) : animaux au coton blanc, critique dès qu'un est au stade avancé.
 * L'action nomme le remède du jeu (médicament, eau propre) et la cause à soigner aussi.
 * Renvoie à la page « Maladies » du wiki.
 */
export function fungusAlert(health: HealthSummary): DashboardAlert | null {
  if (health.fungus <= 0) {
    return null;
  }
  return alertOf(
    'fungus',
    health.fungusAdvanced > 0 ? 'critique' : 'attention',
    {
      message: alertText('fungus.message'),
      cause: diseaseCause('fungus.cause', health.fungus, health.fungusAdvanced),
      action: alertText('fungus.action'),
    },
    'maladies',
  );
}

/**
 * Hydropisie (issue #565) : animaux au ventre gonflé, critique dès qu'un a les écailles
 * hérissées (stade avancé, pronostic réservé). L'action nomme les gestes du jeu (quarantaine,
 * eau propre, tôt) et, au stade avancé, le conseil d'euthanasie sans souffrance (aucun geste
 * du jeu). Renvoie à la page « Maladies » du wiki.
 */
export function dropsyAlert(health: HealthSummary): DashboardAlert | null {
  if (health.dropsy <= 0) {
    return null;
  }
  const advanced = health.dropsyAdvanced > 0;
  return alertOf(
    'dropsy',
    advanced ? 'critique' : 'attention',
    {
      message: alertText(advanced ? 'dropsy.advancedMessage' : 'dropsy.message'),
      cause: diseaseCause('dropsy.cause', health.dropsy, health.dropsyAdvanced),
      action: alertText(advanced ? 'dropsy.advancedAction' : 'dropsy.action'),
    },
    'maladies',
  );
}

/** Produits qui agissent (`TreatmentReadout.products`), décrits : sel, médicament ou les deux. */
function treatmentProducts(treatment: TreatmentReadout): AlertTextValue {
  const salt =
    treatment.salt === null
      ? null
      : alertText('treatment.salt', { dose: tenthText(treatment.salt) });
  const medication =
    treatment.medication === null
      ? null
      : alertText('treatment.medication', { dose: tenthText(treatment.medication) });
  if (salt !== null && medication !== null) {
    return alertText('treatment.both', { salt, medication });
  }
  return salt ?? medication ?? '';
}

/**
 * Traitement des points blancs en cours (issue #361) : jours restants à la température
 * actuelle et, pour le médicament, le délai avant de redoser. Renvoie à la page « Produits et
 * traitements » du wiki.
 */
export function treatmentAlert(treatment: TreatmentReadout | null): DashboardAlert | null {
  if (treatment === null) {
    return null;
  }
  const days = tenthText(treatment.remainingDays);
  return alertOf(
    'treatment',
    'attention',
    {
      message: alertText('treatment.message'),
      cause: alertText('treatment.cause', { products: treatmentProducts(treatment) }),
      action:
        treatment.medicationDays === null
          ? alertText('treatment.action', { days })
          : alertText('treatment.redoseAction', {
              days,
              medication: tenthText(treatment.medicationDays),
            }),
    },
    'produits',
  );
}

/** Charbon actif avec un médicament dans l'eau (issue #531) : le soin est retiré. */
export function carbonAlert(active: true | undefined): DashboardAlert | null {
  if (active !== true) {
    return null;
  }
  return alertOf(
    'carbon',
    'attention',
    keyTexts('carbon.message', 'carbon.cause', 'carbon.action'),
    'produits',
  );
}

function healthAlert(health: HealthSummary, causes: readonly AlertText[]): DashboardAlert | null {
  // Les animaux aux points blancs ou aux nageoires effilochées ont leurs propres alertes
  // (`ichAlert`, `finRotAlert`, `velvetAlert`, `fungusAlert`, `dropsyAlert`) : seuls les autres malades
  // comptent ici, effectif comme gravité (issues #370, #485, #532, #548).
  const others = health.sick - health.diseased;
  if (others <= 0) {
    return null;
  }
  const weak = health.weakWithoutDisease > 0;
  const list = joinAlertTexts(causes, 'join.comma');
  return alertOf('health', weak ? 'critique' : 'attention', {
    message: alertText(weak ? 'health.distress' : 'health.sick'),
    cause:
      list !== null
        ? alertText('health.causes', { causes: list, count: others })
        : alertText('health.pastCause', { count: others }),
    action: alertText(list !== null ? 'health.fixOthers' : 'health.nothing'),
  });
}

/**
 * Mélange déconseillé (issue #271) : une alerte « attention » qui nomme chaque couple présent
 * et sa raison (« axolotls et sonneurs orientaux (prédateur) »). Le modèle de santé ne s'en
 * sert pas : c'est un conseil de maintenance, pas une cause de souffrance simulée.
 */
export function mixAlert(mixes: readonly MixWarning[]): DashboardAlert | null {
  const pairs = mixes.map((m) =>
    alertText('mix.pair', {
      first: SPECIES_LABELS[m.first].plural,
      second: SPECIES_LABELS[m.second].plural,
      reason: MIX_REASON_TEXT[m.reason],
    }),
  );
  const cause = joinAlertTexts(pairs, 'join.semicolon');
  if (cause === null) {
    return null;
  }
  return alertOf('mix', 'attention', {
    message: alertText('mix.message'),
    cause,
    action: alertText('mix.action'),
  });
}

/**
 * Distributeur automatique vide (issue #583) : une alerte « attention » tant qu'il n'est pas
 * rempli ; plus aucune ration ne tombe.
 */
export function feederAlert(empty: boolean): DashboardAlert | null {
  if (!empty) {
    return null;
  }
  return alertOf(
    'feeder',
    'attention',
    keyTexts('feeder.message', 'feeder.cause', 'feeder.action'),
    'entretien',
  );
}

/**
 * Filtre encrassé (issue #1164) : aucune alerte sous `SPONGE_CLOGGED_ALERT` (éponge absente ou
 * propre comprise), « attention » au-delà, avec l'encrassement en pour cent et le geste (rincer
 * l'éponge dans l'eau du bac, séance d'entretien). Une valeur non finie est critique. Renvoie à
 * la page « Entretien » du wiki.
 */
export function spongeAlert(dirt: number | undefined): DashboardAlert | null {
  if (dirt === undefined || !isSpongeClogged(dirt)) {
    return null;
  }
  const finite = Number.isFinite(dirt);
  return alertOf(
    'sponge',
    finite ? 'attention' : 'critique',
    {
      message: alertText('sponge.message'),
      cause: finite
        ? alertText('sponge.cause', { percent: spongeDirtPercent(dirt) })
        : INVALID_CAUSE,
      action: alertText('sponge.action'),
    },
    'entretien',
  );
}

/**
 * Prolifération d'algues (issue #476) : « attention » dès que la couverture moyenne atteint
 * `ALGAE_WATCH_COVERAGE`, « critique » à `ALGAE_BAD_COVERAGE` ; une couverture non finie est
 * critique. Renvoie à la page « Entretien » du wiki. Les algues ne font pas souffrir les
 * animaux dans le jeu : elles signalent un éclairage trop long ou des nitrates élevés. Le récif
 * n'a pas de lampe à régler : ses textes ne parlent que des nitrates (#1405).
 */
export function algaeAlert(
  coverage: number | undefined,
  environment: EnvironmentId,
): DashboardAlert | null {
  if (coverage === undefined) {
    return null;
  }
  const level = algaeLevel(coverage);
  if (level === 'aucune') {
    return null;
  }
  const hasLamp = isFreshwaterTank(environment);
  return alertOf(
    'algae',
    level === 'grave' ? 'critique' : 'attention',
    {
      message: alertText(level === 'grave' ? 'algae.invasive' : 'algae.growing'),
      cause: Number.isFinite(coverage)
        ? alertText(hasLamp ? 'algae.cause' : 'algae.reefCause', {
            percent: Math.round(coverage * 100),
          })
        : INVALID_CAUSE,
      action: alertText(hasLamp ? 'algae.action' : 'algae.reefAction'),
    },
    'entretien',
  );
}

/** Causes de souffrance actives, d'après les autres alertes (`sim/wellbeing.ts`). */
function activeCauses(alerts: readonly DashboardAlert[]): AlertText[] {
  const causes: AlertText[] = [];
  const has = (id: AlertId, severity?: AlertSeverity) =>
    alerts.some((a) => a.id === id && (severity === undefined || a.severity === severity));
  // Eau « mauvaise » (`waterQuality`) : un composé ou la température au rouge.
  if (
    (['chlorine', 'ammonia', 'nitrite', 'nitrate', 'temperature'] as const).some((id) =>
      has(id, 'critique'),
    )
  ) {
    causes.push(alertText('health.badWater'));
  }
  if (has('hunger', 'critique')) {
    causes.push(alertText('health.hunger'));
  }
  if (has('ph', 'critique')) {
    causes.push(alertText('health.ph'));
  }
  return causes;
}

/** Rang de tri : gravité, puis ordre fixe. */
function rank(alert: DashboardAlert): number {
  return (alert.severity === 'critique' ? 0 : ALERT_ORDER.length) + ALERT_ORDER.indexOf(alert.id);
}

/**
 * Alertes du bac, ordonnées par gravité puis selon `ALERT_ORDER`. Eau saine et animaux en
 * bonne santé : aucune alerte.
 */
export function dashboardAlerts(input: AlertInput): readonly DashboardAlert[] {
  const { sample, phBands, health, mixes = [], treatment = null, feederEmpty = false } = input;
  const found: DashboardAlert[] = [];
  const push = (alert: DashboardAlert | null) => {
    if (alert !== null && !found.some((a) => a.id === alert.id)) {
      found.push(alert);
    }
  };
  push(chlorineAlert(sample.chlorine));
  push(compoundAlert('ammonia', sample.ammonia));
  push(compoundAlert('nitrite', sample.nitrite));
  push(temperatureAlert(sample));
  push(phAlert(sample.ph, phBands));
  push(ichAlert(health));
  push(finRotAlert(health));
  push(velvetAlert(health));
  push(fungusAlert(health));
  push(dropsyAlert(health));
  push(treatmentAlert(treatment));
  push(carbonAlert(sample.carbonAgainstMedication));
  push(hungerAlert(health));
  push(feederAlert(feederEmpty));
  push(spongeAlert(sample.spongeDirt));
  push(compoundAlert('nitrate', sample.nitrate));
  push(algaeAlert(sample.algae, sample.environment));
  push(mixAlert(mixes));
  push(healthAlert(health, activeCauses(found)));
  return found.sort((a, b) => rank(a) - rank(b));
}

/** Alertes affichées (au plus `max`) et nombre d'alertes masquées (« +N »). */
export function shownAlerts(
  alerts: readonly DashboardAlert[],
  max: number = MAX_SHOWN_ALERTS,
): { readonly shown: readonly DashboardAlert[]; readonly hidden: number } {
  const limit = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : MAX_SHOWN_ALERTS;
  return { shown: alerts.slice(0, limit), hidden: Math.max(0, alerts.length - limit) };
}

/**
 * Texte annoncé aux lecteurs d'écran (région `role="status"`) : sujets et gravités de toutes
 * les alertes, sans valeur ni effectif, pour qu'il ne change (et ne soit relu) que lorsqu'une
 * alerte apparaît, disparaît ou change de gravité.
 */
export function alertsAnnouncement(alerts: readonly DashboardAlert[]): string {
  if (alerts.length === 0) {
    return 'Aucune alerte.';
  }
  const list = alerts
    .map((a) => `${a.message} (${ALERT_SEVERITY_LABELS[a.severity].toLowerCase()})`)
    .join(', ');
  return `${alerts.length} ${alerts.length > 1 ? 'alertes' : 'alerte'} : ${list}.`;
}
