import type { CONTROL_FR } from './catalog-control-fr';

/**
 * Catalogue anglais des sections du panneau « Réglages » (#1032, ADR 0212) : mêmes clés que
 * `catalog-control-fr.ts` (imposées par le type), fusionné dans `catalog-en.ts`.
 */
export const CONTROL_EN: Readonly<Record<keyof typeof CONTROL_FR, string>> = {
  // "Tanks" section (#306): mode of the shown tank and its confirmation (#278).
  'tanks.title': 'Tanks',
  'tanks.modeLabel': 'Mode of the shown tank: {mode}. Change mode',
  'tanks.mode': 'Mode: {mode}',
  'tanks.confirm.toDecor': 'Switch to decor mode?',
  'tanks.confirm.toCare': 'Back to care mode?',
  'tanks.confirm.decorText':
    '"{name}" becomes a purely visual aquarium: water, hunger and health are paused, not erased, and resume when you go back to care mode. Any species can be added, without alerts.',
  'tanks.confirm.careText':
    '"{name}" becomes a simulation again: water, hunger and health resume where they left off.',
  'tanks.confirm.unsuitableText':
    '"{name}" becomes a simulation again: water, hunger and health resume where they left off. These animals do not suit this tank: remove them, or keep them with the usual warnings.',
  'tanks.confirm.unsuitableLabel': 'Animals unsuited to this tank',
  'tanks.confirm.removeAll': 'Remove all',
  'tanks.confirm.yesDecor': 'Switch to decor mode',
  'tanks.confirm.keepAll': 'Keep all',
  'tanks.confirm.yesCare': 'Back to care mode',
  'tanks.confirm.cancel': 'Cancel',
  'tanks.confirm.thisTank': 'this tank',
  // Room tank list (#306): accessible name and subtitle of each row.
  'tanks.list': 'Tank list',
  'tanks.row.selected': 'selected tank',
  'tanks.row.noAlert': 'no alert',
  'tanks.row.alert': 'alert {level}',
  'tanks.row.decorMode': 'decor mode',
  'tanks.row.notSelectable': 'placed, not selectable yet',
  'tanks.row.decor': 'decor',
  'tanks.row.placed': 'placed',
  // Net transfer (#306), quarantine (#547), renaming (#316).
  'tanks.transfer.group': 'Transfer an animal',
  'tanks.transfer.animal': 'Animal',
  'tanks.transfer.to': 'To',
  'tanks.transfer.button': 'Move with the net',
  'tanks.quarantine.installLabel': 'Set up a quarantine tank',
  'tanks.quarantine.install': 'Quarantine',
  'tanks.quarantine.group': 'Quarantine',
  'tanks.rename.group': 'Rename a tank',
  'tanks.rename.tank': 'Tank',
  'tanks.rename.name': 'New name',
  'tanks.rename.button': 'Rename',

  // "Products" section (#762): bacteria starter (#529).
  'products.title': 'Products',
  'products.filter': 'Filter',
  'products.bacteria': 'Bacteria',
  'products.bacteria.label': 'Add a dose of nitrifying bacteria starter',
  'products.bacteria.title':
    'Source: docs/SOINS.md section 1.1 (Stability label, secondary); filter gain: game approximation.',
  // Tap water and conditioners (#530).
  'products.tapGroup': 'Tap water and conditioners',
  'products.tap': 'Tap',
  'products.tap.label': 'Untreated tap water',
  'products.tap.title':
    'Untreated: every water change adds chlorine (docs/SOINS.md section 2; level: game approximation).',
  'products.dechlorinate': 'Dechlorinate',
  'products.dechlorinate.label': 'Add thiosulfate conditioner (chlorine)',
  'products.dechlorinate.title': 'Source: docs/SOINS.md section 2 (Merck).',
  'products.binder': 'Binder',
  'products.binder.label': 'Add ammonia-binding conditioner',
  'products.binder.title':
    'Source: docs/SOINS.md section 2 (label via retailers, secondary); 48 h claimed, not verified.',
  // Activated carbon and pH regulator (#531).
  'products.carbonGroup': 'Activated carbon and pH regulator',
  'products.carbon': 'Carbon',
  'products.carbon.label': 'Activated carbon in the filter',
  'products.carbon.title':
    'Removes medication and tannin colour; take it out during a treatment (docs/SOINS.md, Merck).',
  'products.phDown': 'pH −',
  'products.phDown.label': 'Lower the pH by one step',
  'products.phUp': 'pH +',
  'products.phUp.label': 'Raise the pH by one step',
  'products.ph.title':
    'At most 0.3 pH per day: sudden changes stress the animals (game approximation).',
  // Catappa leaves (#239, ADR 0071).
  'products.catappa': 'Catappa leaves',
  'products.catappa.note': 'Simplified effect: does not replace a pH test.',
  'products.catappa.remove': 'Remove a catappa leaf',
  'products.catappa.add': 'Add a catappa leaf',
};
