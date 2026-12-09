import {
  healthItems,
  percent,
  type HealthItem,
  type HealthSummary,
} from '../../sim/health-summary';
import {
  formatGaugeValue,
  GAUGE_UNITS,
  type DashboardGauge,
  type DashboardGaugeId,
  type GaugeLevel,
} from '../../sim/water-dashboard';
import type { WaterQuality } from '../../sim/water-quality';
import type { MessageKey } from '../i18n/catalog-fr';
import type { Translate } from '../i18n/i18n';

/**
 * Textes des jauges de l'eau et du résumé de santé du tableau de bord dans la langue de
 * l'interface (#1091, #1105, ADR 0212). La simulation (`sim/water-dashboard.ts`,
 * `sim/water-quality.ts`, `sim/health-summary.ts`) garde ses textes français (tests, empreintes) ;
 * ces fonctions pures recomposent les mêmes objets dans la langue de `t`, mot pour mot en
 * français (`gauge-texts.spec.ts`). Module sans Angular.
 */

/** Clé du libellé de chaque qualité de l'eau (`WATER_QUALITY_LABELS`). */
export const WATER_QUALITY_KEYS: Readonly<Record<WaterQuality, MessageKey>> = {
  bonne: 'gaugeText.quality.bonne',
  'a-surveiller': 'gaugeText.quality.aSurveiller',
  mauvaise: 'gaugeText.quality.mauvaise',
};

/** Libellé de la qualité de l'eau `quality` (« Bonne », « Good »). */
export function waterQualityLabelIn(t: Translate, quality: WaterQuality): string {
  return t(WATER_QUALITY_KEYS[quality]);
}

/** Nom complet de la jauge `id` (lecteurs d'écran, info-bulle, courbe). */
export function gaugeNameIn(t: Translate, id: DashboardGaugeId): string {
  return t(`gaugeText.name.${id}`);
}

/** Libellé du niveau `level` d'une jauge (pH : zones « Idéal », « Toléré », « Hors plage »). */
export function gaugeLevelLabelIn(t: Translate, id: DashboardGaugeId, level: GaugeLevel): string {
  return t(id === 'ph' ? `gaugeText.phLevel.${level}` : `gaugeText.level.${level}`);
}

/** Valeur affichée (`formatGaugeValue`) avec le séparateur décimal de la langue de `t`. */
export function gaugeValueIn(t: Translate, id: DashboardGaugeId, value: number): string {
  return formatGaugeValue(id, value).replace(',', t('sheetText.decimal'));
}

/** Unité lue de la jauge `id` (« degrés », « milligrammes par litre ») ; vide pour le pH. */
function spokenUnitIn(t: Translate, id: DashboardGaugeId): string {
  const unit = GAUGE_UNITS[id].spoken;
  if (unit === '') {
    return '';
  }
  return t(id === 'temperature' ? 'gaugeText.unit.degrees' : 'gaugeText.unit.milligrams');
}

/** Valeur lue avec son unité parlée (« 12,5 milligrammes par litre »). */
export function spokenGaugeValueIn(t: Translate, id: DashboardGaugeId, value: number): string {
  const shown = gaugeValueIn(t, id, value);
  const unit = spokenUnitIn(t, id);
  return unit === '' ? shown : `${shown} ${unit}`;
}

/** Valeur affichée avec son unité courte (« 12,5 mg/L ») : les unités ne se traduisent pas. */
export function shownGaugeValueIn(t: Translate, id: DashboardGaugeId, value: number): string {
  const unit = GAUGE_UNITS[id].short;
  const shown = gaugeValueIn(t, id, value);
  return unit === '' ? shown : `${shown} ${unit}`;
}

/**
 * Jauge `gauge` (`dashboardGauges`) recomposée dans la langue de `t` : nom court et complet,
 * valeur, libellé du niveau et texte lu. Niveau, remplissage et tendance sont repris tels quels.
 * `raw` est la valeur exacte de la jauge (celle du relevé), pour le séparateur décimal.
 */
export function gaugeIn(t: Translate, gauge: DashboardGauge, raw: number): DashboardGauge {
  const name = gaugeNameIn(t, gauge.id);
  const levelLabel = gaugeLevelLabelIn(t, gauge.id, gauge.level);
  return {
    ...gauge,
    label: t(`gaugeText.short.${gauge.id}`),
    name,
    value: gaugeValueIn(t, gauge.id, raw),
    levelLabel,
    spoken: t('gaugeText.spoken', {
      name,
      reading: spokenGaugeValueIn(t, gauge.id, raw),
      level: levelLabel.toLowerCase(),
      trend: t(`gaugeText.trend.${gauge.trend}`),
    }),
  };
}

/** Part affichée ou lue (« 92 % », « 92% ») ; `null` : `absent`. */
function shareIn(t: Translate, value: number | null, absent: string): string {
  return value === null ? absent : t('healthText.percent', { value });
}

/** Texte lu d'une ligne de santé, sans son niveau. */
function healthSpokenIn(t: Translate, item: HealthItem, summary: HealthSummary): string {
  const level = t(`healthText.level.${item.level}`);
  const total = summary.animals;
  switch (item.id) {
    case 'health':
      return t('healthText.spoken.health', {
        share: shareIn(t, percent(summary.averageHealth), t('healthText.noAnimal')),
        level,
      });
    case 'hunger':
      return t('healthText.spoken.hunger', {
        share: shareIn(t, percent(summary.averageHunger), t('healthText.noFedAnimal')),
        level,
      });
    case 'sick': {
      const ich = summary.ich > 0 ? t('healthText.ich', { count: summary.ich }) : '';
      return t('healthText.spoken.sick', { count: summary.sick, total, ich, level });
    }
    case 'distressed':
      return t('healthText.spoken.distressed', { count: summary.distressed, total, level });
  }
}

/** Valeur affichée d'une ligne de santé : part (« 92 % », « – ») ou nombre. */
function healthValueIn(t: Translate, item: HealthItem, summary: HealthSummary): string {
  if (item.id === 'health') {
    return shareIn(t, percent(summary.averageHealth), '–');
  }
  if (item.id === 'hunger') {
    return shareIn(t, percent(summary.averageHunger), '–');
  }
  return item.value;
}

/**
 * Lignes du résumé de santé (`healthItems`) dans la langue de `t` : mêmes lignes, mêmes niveaux,
 * libellés, valeurs et textes lus traduits.
 */
export function healthItemsIn(t: Translate, summary: HealthSummary): readonly HealthItem[] {
  return healthItems(summary).map((item) => ({
    ...item,
    label: t(`healthText.label.${item.id}`),
    value: healthValueIn(t, item, summary),
    spoken: healthSpokenIn(t, item, summary),
  }));
}
