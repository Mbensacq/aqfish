import type { Catalog } from './catalog-fr';

/**
 * Catalogue anglais de l'interface (#1010, ADR 0212) : les mêmes clés que le catalogue de
 * référence (`catalog-fr.ts`), imposées par le type `Catalog` et contrôlées par
 * `catalogIssues` (clés, valeurs insérées). Les noms scientifiques ne se traduisent pas ; les
 * noms de produits et de touches restent ceux que l'interface affiche.
 */
export const EN: Catalog = {
  // "My first aquarium" path (#512, ADR 0119).
  'path.region': 'Guided path: my first aquarium',
  'path.toggle': 'My first aquarium',
  'path.why': 'Why?',
  'path.doneTitle': 'Path complete',
  'path.doneText':
    'Your tank is running and you know how to look after it. The care calendar takes over.',
  'path.buy': 'Before buying: test my future tank',
  'path.hide': 'Hide the path',
  'path.about': 'About aqfish',
  'path.step.cycle.title': 'Let the tank cycle',
  'path.step.cycle.action': 'Leave the tank running: speed ×4 shortens the wait (Settings, Time).',
  'path.step.cycle.why':
    'The filter has to remove ammonia and nitrite. In a real tank this takes 6 to 8 weeks; here, a few hours of play. Chlorine in the water blocks this step: add water conditioner (Settings, Care and products).',
  'path.step.cycle.link': 'Wiki: maintenance',
  'path.step.firstFish.title': 'Welcome a first fish',
  'path.step.firstFish.action': 'Add an animal: Settings, Population.',
  'path.step.firstFish.why':
    'Few animals at first: the filter has to keep up with the amount of waste.',
  'path.step.firstFish.link': 'Guide: mixing species',
  'path.step.feed.title': 'Feed',
  'path.step.feed.action': '“Feed” button or the G key, a small amount.',
  'path.step.feed.why': 'Whatever is not eaten rots and raises the ammonia.',
  'path.step.feed.link': 'Guide: food',
  'path.step.testWater.title': 'Test the water',
  'path.step.testWater.action':
    'Read the gauges, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'path.step.testWater.why':
    'Cloudy water shows late: a test reveals the problem before the fish do.',
  'path.step.testWater.link': 'Wiki: maintenance',
  'path.step.changeWater.title': 'Change part of the water',
  'path.step.changeWater.action': 'Settings, Water and equipment: “Change the water”.',
  'path.step.changeWater.why':
    'Nitrate builds up; a partial change brings it down without stressing the animals.',
  'path.step.changeWater.link': 'Wiki: maintenance',

  // "Before buying" verdict (#981, ADR 0206).
  'buy.title': 'Before buying',
  'buy.close': 'Close',
  'buy.intro':
    'Describe the tank you have in mind: each line of the verdict says why, and where the rule comes from.',
  'buy.liters': 'Water volume (L)',
  'buy.environment': 'Environment',
  'buy.animals': 'Planned animals (number)',
  'buy.plants': 'Planned plants',
  'buy.summary': 'Verdict: {level}',
  'buy.empty': 'Choose at least one animal or plant.',
  'buy.linesLabel': 'Verdict lines',
  'buy.source': 'Source: {source}',
  'buy.approximation': 'Game approximation',

  // Three months fast-forward and "See this tank" (#996, ADR 0209).
  'forecast.title': 'Three months fast-forward',
  'forecast.intro':
    'Filling, nitrogen cycle without animals, then the animals arrive and normal care goes on until day 90.',
  'forecast.run': 'Run the three months',
  'forecast.view': 'See this tank',
  'forecast.summary': 'After three months: {level}',
  'forecast.linesLabel': 'Three-month summary',
  'forecast.tooRich': 'Tank too rich to be opened this way ({reason}).',

  // Two-door welcome (#917, ADR 0210).
  'welcome.title': 'Welcome to aqfish',
  'welcome.intro': 'A living aquarium to watch and look after. Where would you like to start?',
  'welcome.buyTitle': 'Plan my future tank',
  'welcome.buyText':
    'Thinking of buying an aquarium? Describe it: aqfish tells you whether it will hold up, and why.',
  'welcome.exploreTitle': 'Explore a tank',
  'welcome.exploreText': 'A tank already in balance, to watch and handle freely.',
  'welcome.environmentQuestion': 'Which environment would you like to explore?',
  'welcome.back': 'Back',
  'environment.tropical': 'Tropical tank',
  'environment.bassin': 'Garden pond',
  'environment.paludarium': 'Paludarium',
  'environment.recif': 'Reef',
  'environment.eaufroide': 'Coldwater tank',
  'welcome.hint.tropical': 'Warm fresh water, plants and small schooling fish.',
  'welcome.hint.bassin': 'An open-air garden pond with its water lilies.',
  'welcome.hint.paludarium': 'Half land, half water, for amphibians.',
  'welcome.hint.recif': 'Sea water, corals and reef fish.',
  'welcome.hint.eaufroide': 'Unheated fresh water, for fish that like it cool.',

  // Three-bubble tour (#917, ADR 0210).
  'tour.count': 'Getting started · {number}/{total}',
  'tour.skip': 'Skip',
  'tour.next': 'Next',
  'tour.finish': 'Finish',
  'tour.camera.title': 'Move around the tank',
  'tour.camera.text':
    'Drag across the tank with the mouse, or a finger, to go around it. The wheel, or a two-finger pinch, brings it closer or further. Keys 1 to 5 give ready-made views.',
  'tour.animal.title': 'Meet an animal',
  'tour.animal.text':
    'Hover over an animal, or tap it: its label gives its common name and its scientific name. “Sheet” opens everything you need to know about it.',
  'tour.reglages.title': 'Open the settings',
  'tour.reglages.text':
    'The “Settings” button gathers water, animals, decor and saving. No rush: the tank lives on its own while you watch.',

  // Language choice, "Display" section of the settings.
  'settings.language': 'Language',
};
