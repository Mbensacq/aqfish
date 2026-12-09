import type { ADVICE_FR } from './catalog-advice-fr';

/**
 * Catalogue anglais de l'âge, du conseil de nourrissage et des effets secondaires des produits
 * (#1093) : mêmes clés que `catalog-advice-fr.ts`. « 1.5 years » est pluriel en anglais : la
 * durée de vie de moins de deux ans (`lifespan.underTwo`) l'est donc aussi.
 */
export const ADVICE_EN: Readonly<Record<keyof typeof ADVICE_FR, string>> = {
  'agingText.label.age': 'Age in the tank',
  'agingText.label.averageLifespan': 'Average lifespan',
  'agingText.status': 'Simulation: game days (ADR 0187)',
  'agingText.age.underOneDay': 'less than a day',
  'agingText.age.day': '{days} day',
  'agingText.age.days': '{days} days',
  'agingText.age.year': '{years} year',
  'agingText.age.years': '{years} years',
  'agingText.age.yearsAndDays': '{years} and {days}',
  'agingText.age.range': 'from {youngest} to {oldest}',
  'agingText.age.late': '{age} (the oldest is nearing the end of its life)',
  'agingText.lifespan.one': '{years} year',
  'agingText.lifespan.underTwo': '{years} years',
  'agingText.lifespan.many': '{years} years',
  'agingText.eldest': 'Oldest in the tank: {species}, {age}.',

  'feedingText.line': 'Feed: {first} or {second}, as much as is eaten in two minutes, {frequency}.',
  'feedingText.frequency.daily': 'once or twice a day',
  'feedingText.frequency.weekly': 'two to three times a week',

  'sideEffectText.target.plantes': 'Plants',
  'sideEffectText.target.invertebres': 'Invertebrates',
  'sideEffectText.target.filtre': 'Filter',
  'sideEffectText.effect.filterSlower': 'a young filter matures 25% slower',
  'sideEffectText.effect.plantSlower': 'growth slowed by 10% per g/L',
  'sideEffectText.effect.invertebratesRefused': 'toxic, refused if the tank has any',
  'sideEffectText.source.prudence': 'caution, not verified',
  'sideEffectText.source.approximation': 'game approximation',
  'sideEffectText.line': '{target}: {effect} ({source})',
  'sideEffectText.join': '{first}; {second}',
  'sideEffectText.warning': 'Side effects: {effects}.',
};
