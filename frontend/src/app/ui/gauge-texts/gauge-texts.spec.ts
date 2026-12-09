import { describe, expect, it } from 'vitest';

import { formatMessage, type MessageParams } from '../../core/i18n/i18n';
import { EMPTY_HEALTH_SUMMARY, healthItems, type HealthSummary } from '../../sim/health-summary';
import {
  DASHBOARD_GAUGES,
  DEFAULT_WATER_SAMPLE,
  GAUGE_LEVEL_LABELS,
  GAUGE_NAMES,
  PH_LEVEL_LABELS,
  TREND_LABELS,
  dashboardGauges,
  type DashboardGaugeId,
  type GaugeLevel,
  type Trend,
  type WaterSample,
} from '../../sim/water-dashboard';
import type { PhZone } from '../../sim/water-ph';
import { WATER_QUALITY_LABELS, type WaterQuality } from '../../sim/water-quality';
import { EN } from '../i18n/catalog-en';
import { FR, type MessageKey } from '../i18n/catalog-fr';
import { GAUGES_EN } from '../i18n/catalog-gauges-en';
import { GAUGES_FR } from '../i18n/catalog-gauges-fr';
import {
  gaugeIn,
  gaugeLevelLabelIn,
  gaugeNameIn,
  healthItemsIn,
  shownGaugeValueIn,
  spokenGaugeValueIn,
  waterQualityLabelIn,
} from './gauge-texts';

const fr = (key: MessageKey, params?: MessageParams): string => formatMessage(FR[key], params);
const en = (key: MessageKey, params?: MessageParams): string => formatMessage(EN[key], params);

/**
 * Lettres accentuées, mots outils du français et libellés courts du bug #1105 (« Bon »,
 * « Bonne », « Faim », « Malades »…), absents d'un texte anglais.
 */
function looksFrench(text: string): boolean {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const french = [
    'le',
    'la',
    'les',
    'des',
    'une',
    'pour',
    'avec',
    'de',
    'du',
    'et',
    'sur',
    'dont',
    'bon',
    'bonne',
    'mauvaise',
    'faim',
    'malades',
    'aucun',
    'animaux',
    'critique',
    'hausse',
    'baisse',
  ];
  return /[éèêàùçâîôû]/iu.test(text) || words.some((word) => french.includes(word));
}

const QUALITIES: readonly WaterQuality[] = ['bonne', 'a-surveiller', 'mauvaise'];
const LEVELS: readonly GaugeLevel[] = ['vert', 'orange', 'rouge'];
const TRENDS: readonly Trend[] = ['hausse', 'stable', 'baisse'];
const PH_ZONES: readonly PhZone[] = ['ideal', 'tolere', 'hors-plage'];

/** Relevés qui couvrent les trois niveaux, une valeur non finie et des décimales. */
const SAMPLES: readonly WaterSample[] = [
  DEFAULT_WATER_SAMPLE,
  { ...DEFAULT_WATER_SAMPLE, temperature: 31.26, ammonia: 0.3, nitrite: 0.07, nitrate: 42.5 },
  { ...DEFAULT_WATER_SAMPLE, temperature: Number.NaN, ammonia: 2, nitrite: 1, nitrate: 120 },
  { ...DEFAULT_WATER_SAMPLE, environment: 'bassin', ambient: 12, temperature: 14.04, ph: 6.45 },
];

/** Jauges de `sample` sous chaque zone du pH et chaque tendance. */
function gaugesOf(sample: WaterSample) {
  return PH_ZONES.flatMap((phZone) =>
    TRENDS.map((trend) => {
      const trends = Object.fromEntries(DASHBOARD_GAUGES.map((id) => [id, trend])) as Record<
        DashboardGaugeId,
        Trend
      >; // une tendance par jauge, construite depuis DASHBOARD_GAUGES
      return dashboardGauges(sample, { phZone }, trends);
    }),
  );
}

/** Synthèses de santé : vide, saine, malades avec et sans points blancs, sans animal nourri. */
const SUMMARIES: readonly HealthSummary[] = [
  EMPTY_HEALTH_SUMMARY,
  { ...EMPTY_HEALTH_SUMMARY, animals: 6, averageHealth: 0.92, averageHunger: 0.3 },
  {
    ...EMPTY_HEALTH_SUMMARY,
    animals: 9,
    averageHealth: 0.55,
    averageHunger: 0.8,
    sick: 4,
    ich: 2,
    distressed: 1,
  },
  {
    ...EMPTY_HEALTH_SUMMARY,
    animals: 3,
    averageHealth: 0.3,
    averageHunger: null,
    sick: 3,
    distressed: 3,
  },
  { ...EMPTY_HEALTH_SUMMARY, animals: 2, averageHealth: 1, averageHunger: 1, distressed: 2 },
];

describe('catalogues des jauges et de la santé (#1091)', () => {
  it('mêmes clés en français et en anglais, aucun texte vide', () => {
    expect(Object.keys(GAUGES_EN).sort()).toEqual(Object.keys(GAUGES_FR).sort());
    expect(Object.values(GAUGES_EN).filter((text) => text.trim() === '')).toEqual([]);
  });

  it('aucun texte anglais ne ressemble à du français', () => {
    expect(Object.values(GAUGES_EN).filter(looksFrench)).toEqual([]);
  });
});

describe('qualité de l’eau dans la langue (#1105)', () => {
  it('français mot pour mot celui de sim/water-quality.ts', () => {
    for (const quality of QUALITIES) {
      expect(waterQualityLabelIn(fr, quality)).toBe(WATER_QUALITY_LABELS[quality]);
    }
  });

  it('anglais : « Good », jamais « Bonne »', () => {
    const labels = QUALITIES.map((quality) => waterQualityLabelIn(en, quality));
    expect(labels).toEqual(['Good', 'To watch', 'Poor']);
    expect(labels.filter(looksFrench)).toEqual([]);
  });
});

describe('jauges de l’eau dans la langue (#1091, #1105)', () => {
  it('libellés des niveaux : français de sim/water-dashboard.ts, anglais sans français', () => {
    for (const level of LEVELS) {
      expect(gaugeLevelLabelIn(fr, 'nitrate', level)).toBe(GAUGE_LEVEL_LABELS[level]);
      expect(gaugeLevelLabelIn(fr, 'ph', level)).toBe(PH_LEVEL_LABELS[level]);
      expect(looksFrench(gaugeLevelLabelIn(en, 'nitrate', level))).toBe(false);
      expect(looksFrench(gaugeLevelLabelIn(en, 'ph', level))).toBe(false);
    }
    expect(gaugeLevelLabelIn(en, 'nitrate', 'vert')).toBe('Good');
    expect(gaugeLevelLabelIn(en, 'ph', 'vert')).toBe('Ideal');
  });

  it('noms complets : français de GAUGE_NAMES, anglais sans français', () => {
    for (const id of DASHBOARD_GAUGES) {
      expect(gaugeNameIn(fr, id)).toBe(GAUGE_NAMES[id].full);
      expect(fr(`gaugeText.short.${id}`)).toBe(GAUGE_NAMES[id].short);
      expect(looksFrench(gaugeNameIn(en, id))).toBe(false);
    }
  });

  it('tendances lues : français de TREND_LABELS', () => {
    for (const trend of TRENDS) {
      expect(fr(`gaugeText.trend.${trend}`)).toBe(TREND_LABELS[trend]);
    }
  });

  it('jauges recomposées en français identiques à celles de la simulation', () => {
    for (const sample of SAMPLES) {
      for (const gauges of gaugesOf(sample)) {
        expect(gauges.map((gauge) => gaugeIn(fr, gauge, sample[gauge.id]))).toEqual(gauges);
      }
    }
  });

  it('jauges en anglais : point décimal, aucun texte français', () => {
    for (const sample of SAMPLES) {
      for (const gauges of gaugesOf(sample)) {
        for (const gauge of gauges.map((g) => gaugeIn(en, g, sample[g.id]))) {
          const texts = [gauge.label, gauge.name, gauge.value, gauge.levelLabel, gauge.spoken];
          expect(texts.filter(looksFrench)).toEqual([]);
          expect(gauge.value).not.toContain(',');
        }
      }
    }
    const [nitrate] = dashboardGauges(
      { ...DEFAULT_WATER_SAMPLE, nitrate: 42.5 },
      { phZone: 'ideal' },
    ).filter((gauge) => gauge.id === 'nitrate');
    expect(gaugeIn(en, nitrate, 42.5).spoken).toBe(
      'Nitrate (NO₃⁻): 42.5 milligrams per litre, critical, steady',
    );
  });

  it('valeurs de la courbe : unité lue traduite, unité courte inchangée', () => {
    expect(spokenGaugeValueIn(fr, 'temperature', 25)).toBe('25,0 degrés');
    expect(spokenGaugeValueIn(en, 'temperature', 25)).toBe('25.0 degrees');
    expect(spokenGaugeValueIn(en, 'ph', 6.8)).toBe('6.8');
    expect(shownGaugeValueIn(fr, 'ammonia', 0.25)).toBe('0,25 mg/L');
    expect(shownGaugeValueIn(en, 'ammonia', 0.25)).toBe('0.25 mg/L');
    expect(shownGaugeValueIn(en, 'temperature', Number.NaN)).toBe('– °C');
  });
});

describe('résumé de santé dans la langue (#1091, #1105)', () => {
  it('lignes recomposées en français identiques à celles de la simulation', () => {
    for (const summary of SUMMARIES) {
      expect(healthItemsIn(fr, summary)).toEqual(healthItems(summary));
    }
  });

  it('anglais : libellés, valeurs et textes lus sans français', () => {
    for (const summary of SUMMARIES) {
      for (const item of healthItemsIn(en, summary)) {
        expect([item.label, item.value, item.spoken].filter(looksFrench)).toEqual([]);
      }
    }
  });

  it('anglais : « Health », « Hunger », « Sick », « Distress » (bug #1105)', () => {
    const items = healthItemsIn(en, SUMMARIES[2]);
    expect(items.map((item) => item.label)).toEqual(['Health', 'Hunger', 'Sick', 'Distress']);
    expect(items.map((item) => item.value)).toEqual(['55%', '80%', '4', '1']);
    expect(items[2].spoken).toBe('Sick animals: 4 of 9, 2 with white spot, to watch');
    expect(healthItemsIn(en, EMPTY_HEALTH_SUMMARY)[0].spoken).toBe(
      'Average health: no animals, good',
    );
  });

  it('niveaux et identifiants repris de la simulation', () => {
    for (const summary of SUMMARIES) {
      const strip = (items: readonly { id: string; level: GaugeLevel }[]) =>
        items.map(({ id, level }) => ({ id, level }));
      expect(strip(healthItemsIn(en, summary))).toEqual(strip(healthItems(summary)));
    }
  });
});
