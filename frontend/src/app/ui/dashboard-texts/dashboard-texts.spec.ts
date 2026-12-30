import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { ALERT_TEXTS, type AlertText, type AlertTextKey } from '../../sim/alert-text';
import { mixWarnings } from '../../sim/compatibility';
import {
  ALERT_SEVERITY_LABELS,
  alertsAnnouncement,
  animalCount,
  dashboardAlerts,
  type AlertInput,
  type DashboardAlert,
} from '../../sim/dashboard-alerts';
import { EMPTY_HEALTH_SUMMARY, type HealthSummary } from '../../sim/health-summary';
import {
  ALL_MAINTENANCE_TASKS,
  initialMaintenance,
  MAINTENANCE_DAY_SECONDS,
  MAINTENANCE_LABELS,
  maintenanceDone,
  maintenanceReadout,
  maintenanceSummary,
  type MaintenanceState,
} from '../../sim/maintenance';
import { treatmentReadout } from '../../sim/treatment-text';
import { freshWater, type WaterState } from '../../sim/water';
import { waterSample, type WaterSample } from '../../sim/water-dashboard';
import { phBands } from '../../sim/water-ph';
import { ALERTS_EN } from '../i18n/catalog-alerts-en';
import { ALERTS_FR } from '../i18n/catalog-alerts-fr';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import {
  alertKey,
  alertsAnnouncementText,
  alertTextIn,
  animalCountLabel,
  maintenanceItemText,
  maintenanceSummaryText,
  maintenanceTaskLabel,
  severityLabel,
} from './dashboard-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/** Textes français du catalogue des alertes qui changent en anglais. */
const FRENCH = Object.entries(ALERTS_FR)
  .filter(([key, text]) => text !== ALERTS_EN[key as keyof typeof ALERTS_EN])
  .map(([, text]) => text);

/** Parties fixes (hors valeurs insérées) d'un texte français du catalogue présentes dans `text`. */
function frenchIn(text: string): string[] {
  return FRENCH.flatMap((french) => french.split(/\{\w+\}/))
    .map((part) => part.trim())
    .filter((part) => part.length > 4 && text.includes(part));
}

const health = (counts: Partial<HealthSummary>): HealthSummary => ({
  ...EMPTY_HEALTH_SUMMARY,
  animals: 10,
  ...counts,
});

/** Synthèses de santé : chaque maladie à chaque stade, faim, malades et détresse. */
const HEALTHS: readonly HealthSummary[] = [
  EMPTY_HEALTH_SUMMARY,
  health({ ich: 1, diseased: 1, sick: 1 }),
  health({ ich: 3, ichAggravated: 2, diseased: 3, sick: 4, weakWithoutDisease: 1 }),
  health({ finRot: 1, finRotAdvanced: 1, diseased: 1, sick: 1 }),
  health({ finRot: 2, diseased: 2, sick: 3 }),
  health({ velvet: 1, diseased: 1, sick: 1 }),
  health({ velvet: 4, velvetAdvanced: 1, diseased: 4, sick: 4 }),
  health({ fungus: 1, fungusAdvanced: 1, diseased: 1, sick: 1 }),
  health({ fungus: 2, diseased: 2, sick: 2 }),
  health({ dropsy: 1, diseased: 1, sick: 1 }),
  health({ dropsy: 2, dropsyAdvanced: 1, diseased: 2, sick: 2 }),
  health({ starving: 1, sick: 2, weakWithoutDisease: 1 }),
  health({ starving: 5, averageHunger: 0.9 }),
  health({ averageHunger: 0.95, sick: 1 }),
];

/** Eaux : composés, chlore, température (bac et bassin), pH, charbon, algues. */
function samples(): WaterSample[] {
  const base = waterSample(freshWater('tropical'), 'tropical', 0);
  const list: WaterSample[] = [base];
  for (const value of [0.3, 1, 6, Number.NaN]) {
    list.push({ ...base, ammonia: value }, { ...base, nitrite: value });
    list.push({ ...base, nitrate: value * 30 }, { ...base, chlorine: value });
  }
  for (const temperature of [14, 22, 29, 35, Number.NaN]) {
    list.push({ ...base, temperature });
  }
  for (const ambient of [-6, 0, 4.2, 15, 30, 38]) {
    for (const temperature of [-3, 4, 10, 16, 20, 30, 45]) {
      list.push({ ...base, environment: 'bassin', ambient, temperature });
    }
  }
  // pH de 3 à 10 par dixièmes : chaque zone (idéale, tolérée, hors plage) des deux côtés.
  for (let tenth = 30; tenth <= 100; tenth += 1) {
    list.push({ ...base, ph: tenth / 10 });
  }
  list.push({ ...base, ph: Number.NaN });
  for (const algae of [0.3, 0.6, 0.9, Number.NaN]) {
    list.push({ ...base, algae }, { ...base, algae, environment: 'recif' });
  }
  list.push({ ...base, carbonAgainstMedication: true });
  // Éponge du filtre (#1164) : sous le seuil, au seuil, bouchée, non finie.
  for (const spongeDirt of [0.3, 0.5, 1, Number.NaN]) {
    list.push({ ...base, spongeDirt });
  }
  return list;
}

/** Traitements : sel seul, médicament seul (rappel de dose), les deux, aucun produit actif. */
const WATERS: readonly WaterState[] = [
  { ...freshWater('tropical'), salt: 5, ichCure: 0.5 },
  { ...freshWater('tropical'), medication: 0.8, ichCure: 0.2 },
  { ...freshWater('tropical'), salt: 5, medication: 1, ichCure: 0.5 },
  { ...freshWater('tropical'), ichCure: 0.5 },
];

/** Toutes les alertes que les scénarios ci-dessus font naître. */
function allAlerts(): DashboardAlert[] {
  const bands = [
    phBands(['neon', 'guppy', 'corydora']),
    phBands(['clown', 'chirurgien']),
    { tolerated: null, ideal: null },
    { tolerated: { min: 6, max: 8 }, ideal: null },
  ];
  const mixes = mixWarnings(['axolotl', 'grenouille', 'triton'], {
    axolotl: 2,
    grenouille: 3,
    triton: 2,
  });
  const inputs: AlertInput[] = [];
  for (const sample of samples()) {
    for (const phBand of bands) {
      inputs.push({ sample, phBands: phBand, health: HEALTHS[0]! });
    }
  }
  for (const summary of HEALTHS) {
    const sample = samples()[0]!;
    inputs.push({ sample, phBands: bands[0]!, health: summary });
    inputs.push({ sample: { ...sample, ammonia: 6, ph: 3 }, phBands: bands[0]!, health: summary });
  }
  const sample = samples()[0]!;
  inputs.push({ sample, phBands: bands[0]!, health: HEALTHS[0]!, mixes, feederEmpty: true });
  inputs.push({ sample, phBands: bands[0]!, health: HEALTHS[0]!, mixes: mixes.slice(0, 1) });
  for (const water of WATERS) {
    const treatment = treatmentReadout(water);
    inputs.push({ sample, phBands: bands[0]!, health: HEALTHS[0]!, treatment });
  }
  return inputs.flatMap((input) => dashboardAlerts(input));
}

const ALERTS = allAlerts();

/** Clés de textes décrits atteintes par `text` et ses valeurs. */
function keysOf(text: AlertText): AlertTextKey[] {
  const nested = Object.values(text.params ?? {}).filter(
    (value): value is AlertText => typeof value === 'object',
  );
  return [text.key, ...nested.flatMap(keysOf)];
}

/** Calendriers : neuf, tâches faites, séance suivie, à plusieurs dates. */
function readouts() {
  const day = MAINTENANCE_DAY_SECONDS;
  let state: MaintenanceState = initialMaintenance(0);
  state = maintenanceDone(state, 'glass', 2 * day);
  state = maintenanceDone(state, 'waterChange', 3 * day);
  const states = [initialMaintenance(0), state, maintenanceDone(state, 'siphon', 4 * day)];
  return states.flatMap((s) =>
    [0, 5, 7, 8, 9.5, 14, 15, 31, 45, Number.NaN].map((days) => maintenanceReadout(s, days * day)),
  );
}

describe('textes du tableau de bord traduits (#1051)', () => {
  it('le français du catalogue est celui de sim/alert-text.ts, clé par clé', () => {
    for (const key of Object.keys(ALERT_TEXTS) as AlertTextKey[]) {
      expect(FR[alertKey(key)], key).toBe(ALERT_TEXTS[key]);
    }
  });

  it('les scénarios atteignent chaque texte décrit', () => {
    const reached = new Set(
      ALERTS.flatMap((alert) => Object.values(alert.texts).flatMap((text) => keysOf(text))),
    );
    expect(Object.keys(ALERT_TEXTS).filter((key) => !reached.has(key as AlertTextKey))).toEqual([]);
  });

  it('en français, chaque alerte est composée mot pour mot comme par sim/', () => {
    expect(ALERTS.length).toBeGreaterThan(100);
    for (const alert of ALERTS) {
      expect(alertTextIn(fr, alert.texts.message)).toBe(alert.message);
      expect(alertTextIn(fr, alert.texts.cause)).toBe(alert.cause);
      expect(alertTextIn(fr, alert.texts.action)).toBe(alert.action);
    }
  });

  it('gravités, nombre d’animaux et annonce : mot pour mot comme sim/', () => {
    for (const severity of ['critique', 'attention'] as const) {
      expect(severityLabel(fr, severity)).toBe(ALERT_SEVERITY_LABELS[severity]);
    }
    for (const count of [0, 1, 2, 17]) {
      expect(animalCountLabel(fr, count)).toBe(animalCount(count));
    }
    for (const size of [0, 1, 2, 5]) {
      const alerts = ALERTS.slice(size * 7, size * 8);
      expect(alertsAnnouncementText(fr, alerts)).toBe(alertsAnnouncement(alerts));
    }
  });

  it('calendrier d’entretien : tâches, échéances et résumé mot pour mot comme sim/', () => {
    for (const task of ALL_MAINTENANCE_TASKS) {
      expect(maintenanceTaskLabel(fr, task)).toBe(MAINTENANCE_LABELS[task]);
    }
    const all = readouts();
    expect(new Set(all.map((r) => r.due.length)).size).toBeGreaterThan(2);
    for (const readout of all) {
      expect(maintenanceSummaryText(fr, readout)).toBe(maintenanceSummary(readout));
      for (const item of readout.items) {
        expect(maintenanceItemText(fr, item)).toBe(item.text);
      }
    }
  });

  it('mêmes clés et mêmes valeurs insérées en anglais', () => {
    expect(catalogIssues(ALERTS_FR, ALERTS_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
    expect(catalogIssues(FR, EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
  });

  it('algues au récif : aucun éclairage à régler, en français et en anglais (#1405)', () => {
    const [alert] = dashboardAlerts({
      sample: { ...samples()[0]!, algae: 0.3, environment: 'recif' },
      phBands: { tolerated: null, ideal: null },
      health: EMPTY_HEALTH_SUMMARY,
    }).filter(({ id }) => id === 'algae');
    expect(alertTextIn(fr, alert.texts.cause)).toBe('nitrates élevés ; vitres couvertes à 30 %');
    expect(alertTextIn(fr, alert.texts.action)).toBe(
      'Passer la raclette (barre du bas) et changer l’eau',
    );
    expect(alertTextIn(en, alert.texts.cause)).toBe('high nitrate; glass 30% covered');
    expect(alertTextIn(en, alert.texts.action)).toBe(
      'Use the scraper (bottom bar) and change the water',
    );
  });

  it('en anglais, aucun libellé français du catalogue dans les alertes ni l’entretien', () => {
    const texts: string[] = [];
    for (const alert of ALERTS) {
      texts.push(...Object.values(alert.texts).map((text) => alertTextIn(en, text)));
    }
    texts.push(alertsAnnouncementText(en, ALERTS.slice(0, 4)), alertsAnnouncementText(en, []));
    texts.push(severityLabel(en, 'critique'), severityLabel(en, 'attention'));
    for (const readout of readouts()) {
      texts.push(maintenanceSummaryText(en, readout));
      texts.push(...readout.items.map((item) => maintenanceItemText(en, item)));
      texts.push(...readout.items.map((item) => maintenanceTaskLabel(en, item.task)));
    }
    const found = texts.flatMap((text) => frenchIn(text).map((part) => `${part} ← ${text}`));
    expect(found).toEqual([]);
    expect(alertTextIn(en, ALERTS[0]!.texts.message)).not.toBe(ALERTS[0]!.message);
  });
});
