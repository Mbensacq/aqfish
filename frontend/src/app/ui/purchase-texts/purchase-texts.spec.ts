import { describe, expect, it } from 'vitest';

import { catalogIssues, formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { ENVIRONMENTS, type EnvironmentId } from '../../sim/environment';
import { PLANT_SPECIES_IDS } from '../../sim/plant-species';
import type { PurchaseForecast } from '../../sim/purchase-forecast';
import { forecastSummary } from '../../sim/purchase-forecast-lines';
import type { PurchaseLine } from '../../sim/purchase-line';
import { PURCHASE_TEXTS, type PurchaseText, type PurchaseTextKey } from '../../sim/purchase-text';
import { PURCHASE_LEVEL_LABELS, purchaseVerdict } from '../../sim/purchase-verdict';
import { SPECIES, type SpeciesId } from '../../sim/species';
import { WATER_QUALITY_LABELS } from '../../sim/water-quality';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { PURCHASE_EN } from '../i18n/catalog-purchase-en';
import { PURCHASE_FR } from '../i18n/catalog-purchase-fr';
import {
  purchaseKey,
  purchaseLevelLabel,
  purchaseLineView,
  purchaseTextIn,
} from './purchase-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/** Textes français du catalogue du verdict qui changent en anglais. */
const FRENCH = Object.entries(PURCHASE_FR)
  .filter(([key, text]) => text !== PURCHASE_EN[key as keyof typeof PURCHASE_EN])
  .map(([, text]) => text);

/** Parties fixes (hors valeurs insérées) d'un texte français du catalogue présentes dans `text`. */
function frenchIn(text: string): string[] {
  return FRENCH.flatMap((french) => french.split(/\{\w+\}/))
    .map((part) => part.trim())
    .filter((part) => part.length > 4 && text.includes(part));
}

const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[]; // clés de `SPECIES` = `SpeciesId`
const ENVIRONMENT_IDS = Object.keys(ENVIRONMENTS) as EnvironmentId[]; // idem

/** Verdicts variés : chaque espèce dans chaque milieu, seule ou en paire, avec ou sans plante. */
const VERDICT_LINES: readonly PurchaseLine[] = ENVIRONMENT_IDS.flatMap((environment, e) =>
  [0, 30, 400].flatMap((liters) =>
    SPECIES_IDS.flatMap((species, i) => {
      const other = SPECIES_IDS[(i * 7 + e + liters) % SPECIES_IDS.length];
      const plants = liters === 30 ? [] : [PLANT_SPECIES_IDS[i % PLANT_SPECIES_IDS.length]];
      return purchaseVerdict({
        liters,
        environment,
        animals: [
          { species, count: 1 + ((i + liters) % 8) },
          { species: other, count: 1 + (i % 3) },
        ],
        plants,
      }).lines;
    }),
  ),
);

const FORECAST: PurchaseForecast = {
  animalsDay: 30,
  filterMatureDay: 42,
  animalsIn: 6,
  animalsLeft: 6,
  ammonia: { value: 0.25, day: 31 },
  nitrite: { value: 0, day: 0 },
  nitrate: { value: 12.5, day: 88 },
  worstQuality: 'bonne',
  firstWatchDay: null,
  minHealth: 1,
  maxAlgae: 0.2,
  finalQuality: 'bonne',
};

/** Trois mois qui atteignent chaque ligne, chaque variante et chaque accord. */
const FORECASTS: readonly PurchaseForecast[] = [
  FORECAST,
  { ...FORECAST, animalsDay: null, filterMatureDay: null, animalsIn: 0, animalsLeft: 0 },
  { ...FORECAST, filterMatureDay: null, maxAlgae: 0.8 },
  { ...FORECAST, animalsLeft: 5, worstQuality: 'mauvaise', firstWatchDay: 40 },
  { ...FORECAST, animalsLeft: 2, worstQuality: 'a-surveiller', finalQuality: 'a-surveiller' },
  { ...FORECAST, minHealth: 0.7, finalQuality: 'mauvaise', firstWatchDay: 35 },
  { ...FORECAST, minHealth: 0.3 },
];

const FORECAST_LINES: readonly PurchaseLine[] = FORECASTS.flatMap((f) => forecastSummary(f).lines);

const LINES = [...VERDICT_LINES, ...FORECAST_LINES];

/** Clés d'un texte décrit et de ses valeurs décrites. */
function keysOf(text: PurchaseText): PurchaseTextKey[] {
  const nested = Object.values(text.params ?? {}).flatMap((value) =>
    typeof value === 'object' ? keysOf(value) : [],
  );
  return [text.key, ...nested];
}

/**
 * Textes que les données actuelles n'atteignent pas : aucune période d'entretien n'est un
 * nombre de jours hors semaines et mois (`sim/maintenance.ts`), aucune fiche n'a une durée de
 * vie d'une seule valeur, aucune paire n'est déconseillée pour la vitesse ou les nageoires (`sim/verdict.ts`).
 * Leur français est tout de même vérifié clé par clé.
 */
const UNREACHED: readonly PurchaseTextKey[] = [
  'every.days',
  'life.years.one',
  'cause.vitesse',
  'cause.nageoires',
];

describe('verdict « avant d’acheter » : catalogue français identique à sim/ (#1053)', () => {
  it('chaque texte décrit a sa clé, mot pour mot, et aucune clé de trop', () => {
    for (const [key, text] of Object.entries(PURCHASE_TEXTS)) {
      expect(FR[purchaseKey(key as PurchaseTextKey)]).toBe(text);
    }
    for (const [level, label] of Object.entries(PURCHASE_LEVEL_LABELS)) {
      expect(FR[`purchase.level.${level}` as MessageKey]).toBe(label);
    }
    const expected = [
      ...Object.keys(PURCHASE_TEXTS).map((key) => `purchase.${key}`),
      ...Object.keys(PURCHASE_LEVEL_LABELS).map((level) => `purchase.level.${level}`),
    ].sort();
    expect(Object.keys(PURCHASE_FR).sort()).toEqual(expected);
  });

  it('noms des milieux et états de l’eau : ceux de sim/, en minuscules', () => {
    for (const id of ENVIRONMENT_IDS) {
      expect(fr(`purchase.milieu.${id}` as MessageKey)).toBe(ENVIRONMENTS[id].name.toLowerCase());
    }
    expect(fr('purchase.quality.bonne')).toBe(WATER_QUALITY_LABELS.bonne.toLowerCase());
    expect(fr('purchase.quality.aSurveiller')).toBe(
      WATER_QUALITY_LABELS['a-surveiller'].toLowerCase(),
    );
    expect(fr('purchase.quality.mauvaise')).toBe(WATER_QUALITY_LABELS.mauvaise.toLowerCase());
  });

  it('les scénarios atteignent chaque texte décrit', () => {
    const reached = new Set(
      LINES.flatMap(({ texts }) => [texts.subject, texts.text, texts.source].flatMap(keysOf)),
    );
    const expected = Object.keys(PURCHASE_TEXTS).filter(
      (key) => !UNREACHED.includes(key as PurchaseTextKey),
    );
    expect([...reached].sort()).toEqual(expected.sort());
  });

  it('lignes composées en français : celles de sim/, mot pour mot', () => {
    for (const line of LINES) {
      const view = purchaseLineView(fr, line);
      expect(view.subject).toBe(line.subject.charAt(0).toUpperCase() + line.subject.slice(1));
      expect(view.text).toBe(line.text);
      expect(view.source).toBe(
        line.source === 'approximation de jeu' ? 'Approximation de jeu' : `Source : ${line.source}`,
      );
    }
  });

  it('niveaux : libellés de sim/', () => {
    for (const [level, label] of Object.entries(PURCHASE_LEVEL_LABELS)) {
      expect(purchaseLevelLabel(fr, level as keyof typeof PURCHASE_LEVEL_LABELS)).toBe(label);
    }
  });
});

describe('verdict « avant d’acheter » en anglais (#1053)', () => {
  it('catalogue anglais : mêmes clés et mêmes valeurs insérées', () => {
    expect(catalogIssues(PURCHASE_FR, PURCHASE_EN)).toEqual({
      missing: [],
      unknown: [],
      placeholders: [],
    });
    expect(catalogIssues(FR, EN)).toEqual({ missing: [], unknown: [], placeholders: [] });
  });

  it('aucune partie fixe d’un libellé français du catalogue', () => {
    for (const line of LINES) {
      const view = purchaseLineView(en, line);
      // Les références des sources (`purchase.reference`) restent telles quelles.
      const quoted = keysOf(line.texts.source).includes('reference');
      const shown = [view.subject, view.text, ...(quoted ? [] : [view.source])].join(' ');
      expect(frenchIn(shown), shown).toEqual([]);
    }
    for (const level of Object.keys(PURCHASE_LEVEL_LABELS)) {
      const label = purchaseLevelLabel(en, level as keyof typeof PURCHASE_LEVEL_LABELS);
      expect(FRENCH).not.toContain(label);
    }
  });

  it('mention de la documentation du projet traduite, référence gardée', () => {
    const [line] = forecastSummary(FORECAST).lines;
    expect(purchaseLineView(en, line).source).toBe('Source: project documentation (UF/IFAS FA16)');
    expect(purchaseTextIn(en, line.texts.text)).toBe(
      'day 1: tank filled with a new filter, no animals; day 30: water ready (low ammonia and nitrite, filter at least 50% effective), animals arrive; filter mature on day 42',
    );
  });
});
