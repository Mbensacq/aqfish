import type { GAUGES_FR } from './catalog-gauges-fr';

/**
 * Catalogue anglais des jauges de l'eau et du résumé de santé du tableau de bord (#1091, #1105) :
 * mêmes clés que `catalog-gauges-fr.ts`. Les formules chimiques et les unités courtes (°C, mg/L)
 * ne se traduisent pas ; le pourcentage s'écrit sans espace en anglais.
 */
export const GAUGES_EN: Readonly<Record<keyof typeof GAUGES_FR, string>> = {
  'gaugeText.quality.bonne': 'Good',
  'gaugeText.quality.aSurveiller': 'To watch',
  'gaugeText.quality.mauvaise': 'Poor',
  'gaugeText.level.vert': 'Good',
  'gaugeText.level.orange': 'To watch',
  'gaugeText.level.rouge': 'Critical',
  'gaugeText.phLevel.vert': 'Ideal',
  'gaugeText.phLevel.orange': 'Tolerated',
  'gaugeText.phLevel.rouge': 'Out of range',
  'gaugeText.short.temperature': 'Temp.',
  'gaugeText.short.ammonia': 'NH₃/NH₄⁺',
  'gaugeText.short.nitrite': 'NO₂⁻',
  'gaugeText.short.nitrate': 'NO₃⁻',
  'gaugeText.short.ph': 'pH',
  'gaugeText.name.temperature': 'Temperature',
  'gaugeText.name.ammonia': 'Ammonia (NH₃/NH₄⁺)',
  'gaugeText.name.nitrite': 'Nitrite (NO₂⁻)',
  'gaugeText.name.nitrate': 'Nitrate (NO₃⁻)',
  'gaugeText.name.ph': 'pH',
  'gaugeText.unit.degrees': 'degrees',
  'gaugeText.unit.milligrams': 'milligrams per litre',
  'gaugeText.trend.hausse': 'rising',
  'gaugeText.trend.stable': 'steady',
  'gaugeText.trend.baisse': 'falling',
  'gaugeText.spoken': '{name}: {reading}, {level}, {trend}',

  'healthText.label.health': 'Health',
  'healthText.label.hunger': 'Hunger',
  'healthText.label.sick': 'Sick',
  'healthText.label.distressed': 'Distress',
  'healthText.percent': '{value}%',
  'healthText.level.vert': 'good',
  'healthText.level.orange': 'to watch',
  'healthText.level.rouge': 'critical',
  'healthText.noAnimal': 'no animals',
  'healthText.noFedAnimal': 'no pellet-fed animals',
  'healthText.ich': ', {count} with white spot',
  'healthText.spoken.health': 'Average health: {share}, {level}',
  'healthText.spoken.hunger': 'Average hunger: {share}, {level}',
  'healthText.spoken.sick': 'Sick animals: {count} of {total}{ich}, {level}',
  'healthText.spoken.distressed': 'Animals in distress or starving: {count} of {total}, {level}',
};
