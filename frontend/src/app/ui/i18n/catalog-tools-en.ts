import type { TOOLS_FR } from './catalog-tools-fr';

/**
 * Catalogue anglais des outils du bac (#1030, ADR 0212) : mêmes clés que `catalog-tools-fr.ts`
 * (imposées par le type), fusionné dans `catalog-en.ts`.
 */
export const TOOLS_EN: Readonly<Record<keyof typeof TOOLS_FR, string>> = {
  // Tank pharmacy (#533) and water tests (#564).
  'pharmacy.toggle': 'Pharmacy',
  'pharmacy.toggleLabel': 'Tank pharmacy',
  'pharmacy.title': 'Tank pharmacy',
  'pharmacy.close': 'Close',
  'pharmacy.alert': 'Alert:',
  'pharmacy.advice': 'Advice:',
  'pharmacy.inProgress': '(in progress)',
  'pharmacy.noAlert': 'No alert: no product to add.',
  'pharmacy.tests': 'Water tests',
  'pharmacy.testsLabel': 'Run a water test',
  // Kit names (#1101).
  'pharmacy.kit.ph': 'pH',
  'pharmacy.kit.ammoniaque': 'Ammonia',
  'pharmacy.kit.nitrites': 'Nitrite',
  'pharmacy.kit.nitrates': 'Nitrate',
  'pharmacy.kit.durete': 'Hardness',
  'pharmacy.test.done': '{kit} test:',
  'pharmacy.test.running': '{kit} test in progress: result in {seconds} s.',
  'pharmacy.test.idle': 'Pick a kit: the result arrives after a few seconds of simulation.',
  'pharmacy.test.guide':
    'Wiki: {advice}. Reading rounded to the colour steps of the kit (game approximation).',
  'pharmacy.useWhere': '{use}; {where}',
  'pharmacy.products': 'Products',
  'pharmacy.wiki': 'Products and treatments (wiki)',
  // Photo album (#860).
  'album.title': 'Photo album',
  'album.close': 'Close',
  'album.back': 'Back to the album',
  'album.intro':
    'A photo keeps the current view of the tank, without the interface. Photos stay in this browser.',
  'album.add': 'Keep this view',
  'album.empty': 'No photos yet.',
  'album.remove': 'Delete',
  'album.enlargeLabel': 'Enlarge: {caption}',
  'album.removeLabel': 'Delete the photo: {caption}',
  'album.notice.full': 'Album full: {capacity} photos at most. Delete one to keep a new one.',
  'album.notice.failed': 'Photo failed: the browser could not read the view back.',
  'album.notice.notSaved':
    'The browser refuses to save the album: it will be lost when the page closes.',
  // Food picker (#892, #943): diets served, for the accessible name of each choice.
  'food.toggleLabel': 'Food type: {kind} (change)',
  'food.panelLabel': 'Food type',
  'food.choiceLabel': '{kind}, {hint}',
  'food.hint.flakes': 'for omnivores',
  'food.hint.floatingPellets': 'for surface omnivores',
  'food.hint.wafers': 'for herbivores and grazers',
  'food.hint.sinkingPellets': 'for bottom dwellers',
  'food.hint.spirulina': 'for herbivores',
  'food.hint.vegetables': 'for herbivores and grazers',
  'food.hint.brineShrimp': 'for carnivores',
  'food.hint.daphnia': 'for carnivores',
  'food.hint.prey': 'for carnivores',
  'food.hint.shrimp': 'for shrimp',
  'food.hint.calcium': 'for snails',
  // Species card and legend (#919).
  'cartel.sheet': 'Sheet',
  'cartel.sheetLabel': 'Sheet: {name}',
  'legend.label': 'Species legend',
  'legend.toggle': 'Legend',
  'legend.empty': 'No animals in the tank.',
  'legend.hint': 'Click a species to see where its animals are.',
  'legend.show.masculine': 'Show the {name}',
  'legend.show.feminine': 'Show the {name}',
  'legend.show.many': 'Show the {count} {name}',
  // Beginner's guide (#240).
  'guide.title': "Beginner's guide",
  'guide.close': 'Close',
  'guide.intro': 'Five steps to a healthy tank. "Why?" explains each idea.',
  'guide.inGame': 'In the game:',
  'guide.why': 'Why?',
  'guide.resumePath': 'Resume the "My first aquarium" path',
  'guide.disclaimer':
    'This game is not veterinary advice: a really sick animal calls for a veterinarian.',
  // Import offer for a shared aquarium (#426).
  'share.offer': 'Shared aquarium: {environment}, {animals}. Importing it replaces {tanks}.',
  'share.animals.one': '1 animal',
  'share.animals.many': '{count} animals',
  'share.tanks.one': 'your current tank; export it first to keep it',
  'share.tanks.many': 'your {count} current tanks; export them first to keep them',
  'share.import': 'Import this aquarium',
  'share.ignore': 'Ignore',
  'share.close': 'Close',
  // Embeddable "before you buy" module (#918).
  'embed.documentTitle': 'Before buying an aquarium - aqfish',
  'embed.tagline': 'Aquarium simulator',
  'embed.openFull': 'Open in aqfish',
  'embed.openFullHint': '(new tab)',
  'embed.privacy':
    'Everything is computed in your browser: nothing is sent, nothing is stored, no cookies.',
  'embed.licence': 'aqfish, free software (AGPL-3.0); texts under CC BY-SA 4.0.',
  // Result of a water test (`sim/water-test-text.ts`, #1110).
  'waterTestText.value.plain': '{prefix}{number}',
  'waterTestText.value.unit': '{prefix}{number} {unit}',
  'waterTestText.value.drop': '{prefix}{number} drop',
  'waterTestText.value.drops': '{prefix}{number} drops',
  'waterTestText.advice.ph':
    'Compare with the range of the species (wiki sheets); adjust step by step (pH regulator, catappa leaves to acidify gently).',
  'waterTestText.advice.compound.ok': 'Nothing to report: the filter keeps up.',
  'waterTestText.advice.compound.watch':
    'Value to watch: change part of the water (Settings, Water and equipment), feed less; young filter: bacteria starter.',
  'waterTestText.advice.compound.high':
    'Value too high: change part of the water (Settings, Water and equipment), feed less; young filter: bacteria starter.',
  'waterTestText.advice.nitrate.ok': 'Nothing to report.',
  'waterTestText.advice.nitrate.watch':
    'Value to watch: change part of the water (Settings, Water and equipment).',
  'waterTestText.advice.nitrate.high':
    'Value too high: change part of the water (Settings, Water and equipment).',
  'waterTestText.advice.durete': 'Tap water hardness: only a water change moves it.',
};
