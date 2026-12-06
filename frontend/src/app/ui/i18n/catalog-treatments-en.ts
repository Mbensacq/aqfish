import type { TREATMENTS_FR } from './catalog-treatments-fr';

/**
 * Catalogue anglais des traitements des points blancs (#1048) : mêmes clés que
 * `catalog-treatments-fr.ts`. Les noms de produits et les références (Merck, Sera costapur,
 * `docs/SOINS.md`) ne se traduisent pas.
 */
export const TREATMENTS_EN: Readonly<Record<keyof typeof TREATMENTS_FR, string>> = {
  'treatments.chaleur.button': 'Heat',
  'treatments.chaleur.aria': 'Raise the heater by 1 °C',
  'treatments.chaleur.name': 'heat',
  'treatments.chaleur.source':
    'game approximation (shorter cycle when warm: § 5.1, secondary source)',
  'treatments.chaleur.shortSource': 'game approximation',
  'treatments.sel.button': 'Salt',
  'treatments.sel.aria': 'Add 1 g/L of salt',
  'treatments.sel.name': 'salt',
  'treatments.sel.source': 'docs/SOINS.md § 5.1 (Merck: 5 g/L for a week at 24 °C or more)',
  'treatments.sel.shortSource': 'Merck',
  'treatments.medicament.button': 'Medication',
  'treatments.medicament.aria': 'Add 1 dose of medication',
  'treatments.medicament.name': 'medication',
  'treatments.medicament.source':
    'docs/SOINS.md § 1.4 (Sera costapur leaflet: 1 mL per 40 L, days 1 and 3)',
  'treatments.medicament.shortSource': 'Sera leaflet',

  'treatments.evidence.efficace': 'effective',
  'treatments.evidence.soutien': 'supportive, does not cure on its own',
  'treatments.evidence.efficace.one': 'effective',
  'treatments.evidence.efficace.many': 'effective',
  'treatments.evidence.soutien.one': 'supportive',
  'treatments.evidence.soutien.many': 'supportive',
  'treatments.sourceTitle': 'Source: {source}; level of evidence: {evidence}.',
  'treatments.sources.line': 'Sources: {groups}.',
  'treatments.sources.item': '{name}, {source}',
  'treatments.sources.group': '{items} ({level})',
  'treatments.sources.join': '{first}; {second}',

  'treatments.status.none': 'No treatment in progress.',
  'treatments.status.running': 'In progress: {products}, {days} d left.',
  'treatments.status.redose':
    'In progress: {products}, {days} d left; dose the medication again within {medication} d.',
  'treatments.product.salt': 'salt {dose} g/L',
  'treatments.product.medication': 'medication {dose} dose',
  'treatments.product.both': '{salt} and {medication}',

  'treatments.treatedWater.what.salt': 'with salt',
  'treatments.treatedWater.what.medication': 'with medication',
  'treatments.treatedWater.what.both': 'with salt and medication',
  'treatments.treatedWater.text':
    'Water treated {what}: toxic to {animals}. Change the water to dilute the product; see the “Products and treatments” page of the wiki',
  'treatments.treatedWater.amphibian':
    'Water treated {what}: toxic to {animals} (their skin absorbs the products). Change the water to dilute the product; see the “Products and treatments” page of the wiki',
};
