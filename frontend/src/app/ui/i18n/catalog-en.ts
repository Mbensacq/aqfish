import type { Catalog } from './catalog-fr';
import { ADVICE_EN } from './catalog-advice-en';
import { ARRIVAL_EN } from './catalog-arrival-en';
import { CLASSROOM_EN } from './catalog-classroom-en';
import { SCENARIO_HINTS_EN } from './catalog-scenario-hints-en';
import { SCENARIO_DISEASES_EN } from './catalog-scenario-diseases-en';
import { SCENARIO_WATER_CARE_EN } from './catalog-scenario-water-care-en';
import { SCENARIO_PRODUCTS_EN } from './catalog-scenario-products-en';
import { GAUGES_EN } from './catalog-gauges-en';
import { ALERTS_EN } from './catalog-alerts-en';
import { CONTROL_EN } from './catalog-control-en';
import { HOST_EN } from './catalog-host-en';
import { IMPORT_EN } from './catalog-import-en';
import { GUIDES_EN } from './catalog-guides-en';
import { HELP_EN } from './catalog-help-en';
import { PANELS_EN } from './catalog-panels-en';
import { PURCHASE_EN } from './catalog-purchase-en';
import { SECTIONS_EN } from './catalog-sections-en';
import { SETTINGS_EN } from './catalog-settings-en';
import { TANK_EN } from './catalog-tank-en';
import { CARE_EN } from './catalog-care-en';
import { LABELS_EN } from './catalog-labels-en';
import { CONTENT_EN } from './catalog-content-en';
import { SAVE_EN } from './catalog-save-en';
import { COMMANDS_EN } from './catalog-commands-en';
import { GESTURES_EN } from './catalog-gestures-en';
import { SHEET_EN } from './catalog-sheet-en';
import { SOURCES_EN } from './catalog-sources-en';
import { SPECIES_EN } from './catalog-species-en';
import { TOOLS_EN } from './catalog-tools-en';
import { TRANSFER_EN } from './catalog-transfer-en';
import { TREATMENTS_EN } from './catalog-treatments-en';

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

  // "Settings" window (#1017).
  'settings.title': 'Settings',
  'settings.panelLabel': 'Aquarium settings',
  'settings.aboutLabel': 'About aqfish',
  'settings.about': 'About',
  'settings.welcome': 'Home',
  'settings.close': 'Close',
  'settings.searchLabel': 'Search for a setting',
  'settings.searchPlaceholder': 'Search (/ key)',
  'settings.categoriesLabel': 'Settings categories',
  'settings.back': '‹ Back',
  'settings.results': 'Results',
  'settings.noResult': 'No setting matches “{query}”. Categories:',
  'settings.careEmpty': 'No animal shows white spots: nothing to treat for now.',

  // Controls reminder (#74, #1017).
  'help.title': 'Controls',
  'help.tourLabel': 'Replay the getting started tour',
  'help.tour': 'Getting started',
  'help.foldLabel': 'Fold the reminder ({key} key)',
  'help.fold': 'Fold',
  'help.unfoldLabel': 'Show the controls reminder ({key} key)',
  'help.unfold': 'Controls',

  // Bottom bar: views, tools, photo, album (#1017).
  'toolbar.views': 'View presets',
  'toolbar.view.top': 'Top',
  'toolbar.view.bottom': 'Below',
  'toolbar.view.front': 'Front',
  'toolbar.view.side': 'Side',
  'toolbar.view.threeQuarter': '3/4',
  'toolbar.keyHint': '{label} ({key} key)',
  'toolbar.free': 'Free',
  'toolbar.pixelArtLabel': 'Pixel art filter ({key} key)',
  'toolbar.pixelArt': 'Pixel art',
  'toolbar.feed': 'Feed',
  'toolbar.tools': 'Care tools',
  'toolbar.scraper': 'Scraper',
  'toolbar.scraperLabel': 'Scraper: click on the algae',
  'toolbar.scraperPut': 'Put the scraper down',
  'toolbar.pruner': 'Shears',
  'toolbar.prunerLabel': 'Shears: click on a tall plant',
  'toolbar.prunerPut': 'Put the shears down',
  'toolbar.photo': 'Photo',
  'toolbar.photoLabel': 'Tank photo: download a PNG image of the view',
  'toolbar.album': 'Album',
  'toolbar.albumLabel': 'Tank photo album',

  // Dashboard, top frame (#1017).
  'dashboard.label': 'Water dashboard',
  'dashboard.water': 'Water',
  'dashboard.toggleFold': 'Water: {quality}. Fold the gauges',
  'dashboard.toggleUnfold': 'Water: {quality}. Unfold the gauges',
  'dashboard.curveLabel': '24 h curve: {name}',
  'dashboard.speed': 'Speed',
  'dashboard.simSpoken': 'Simulation: {season}{phase}, {hour}, {speed}',
  'dashboard.paused': 'paused',
  'dashboard.speedSpoken': 'speed {speed}',
  // Pond season (#858, #1199).
  'dashboard.season.printemps': 'spring',
  'dashboard.season.ete': 'summer',
  'dashboard.season.automne': 'autumn',
  'dashboard.season.hiver': 'winter',
  'dashboard.seasonTrend.hausse': 'the water is warming',
  'dashboard.seasonTrend.baisse': 'the water is cooling',
  'dashboard.seasonTrend.stable': 'steady temperature',
  'dashboard.seasonText': '{season}, {trend}',
  'dashboard.seasonSpoken': 'Season: {text}',

  // Dashboard, bottom strip (#1017).
  'status.label': 'Animal health and alerts',
  'status.health': 'Animal health',
  'status.alerts': 'Alerts',
  'status.noAlert': 'No alerts',
  'status.moreOne': '{count} more alert',
  'status.moreMany': '{count} more alerts',
  'status.highlighted': '{animals} highlighted in the tank.',
  'status.cause': 'Likely cause:',
  'status.todo': 'To do:',
  'status.animals': 'Animals affected:',
  'status.showAnimals': 'Show the animals',
  'status.why': 'Why?',
  'status.whyLabel': 'Why? {topic}',
  'status.wiki': 'Wiki: {page}',
  'status.wikiLabel': 'Open the wiki: “{page}” page',
  'status.maintenance': 'Maintenance:',
  'status.tasks': 'Maintenance tasks',
  'status.done': 'Done',
  'status.doneLabel': '{task}: mark as done',
  'status.lamp': 'Lamp:',
  'status.lampHours': '{hours} h a day',
  // Advice on the lighting duration (#1101).
  'status.lampAdvice': '{advice} (advised: {min} to {max} h, game approximation)',
  'status.lampAdvice.courte': 'too short: plants grow more slowly',
  'status.lampAdvice.conseillee': 'advised duration',
  'status.lampAdvice.longue': 'too long: algae grow',
  'status.feeder': 'Automatic feeder',
  'status.lastActions': 'Recent actions',
  'status.logLine': 'Day {day}: {label}',
  'status.noAction': 'No action yet',
  'status.careSession': 'Look after the tank',
  'status.review': 'Tank review',
  'status.journalLabel': 'Tank journal',
  'status.reviewTab': 'Review',
  'status.journalTab': 'Journal',
  'status.reviewEmpty': 'Nothing to improve for now.',
  // "About" page (#922), extracted in #1018.
  'about.title': 'About aqfish',
  'about.close': 'Close',
  'about.quoi.title': 'What aqfish is',
  'about.quoi.p1':
    'An aquarium to watch and look after in the browser: fish, invertebrates, amphibians and plants from five settings (tropical tank, koi pond, paludarium, reef, cold water), which live, eat, grow and dirty the water.',
  'about.quoi.p2':
    "It lets you discover fishkeeping without risking an animal's life: prepare a future tank before buying, talk about it in class or in a club, or simply watch.",
  'about.fabrication.title': 'How it is made',
  'about.fabrication.p1':
    'aqfish is built continuously by a team of software agents that plan, code, test and review every change, under the direction of Mathis. The code, the decisions and the tests are public.',
  'about.fabrication.p2':
    'It is a game: it simplifies. It replaces neither an experienced fishkeeper nor a vet for a really sick animal.',
  'about.sources.title': 'Where the information comes from',
  'about.sources.p1':
    'Every biological value (temperature, pH, size, volume, food) shows its source below it, with a link when it can be read online. A value chosen for the game, for lack of a source, is marked "Game approximation". When two sources disagree, the sheet says so.',
  'about.licence.title': 'Licence',
  'about.licence.p1':
    'The code is under the GNU AGPL-3.0 licence (or any later version): you may use, modify and redistribute it; a modified version put online must publish its code under the same licence.',
  'about.licence.p2':
    'The texts (species sheets, documentation, interface texts) are under the CC BY-SA 4.0 licence: you may reuse them by crediting aqfish and sharing them under the same licence.',
  'about.confidentialite.title': 'Privacy',
  'about.confidentialite.p1':
    'aqfish collects no data: no account, no audience measurement, no advertising.',
  'about.confidentialite.p2':
    'The tank and the list of completed scenarios are saved in this browser only (local storage). The tank only leaves it if you export it to a file or share its link; the tank then travels inside the link itself, without going through a project server.',
  'about.confidentialite.p3':
    'The pages are served by GitHub Pages, which, like any host, may keep a technical record of visits.',
  'about.accessibilite.title': 'Accessibility',
  'about.accessibilite.p1':
    'aqfish has not been through an accessibility audit: it is not declared compliant with any standard (RGAA, WCAG).',
  'about.accessibilite.p2':
    'What exists: panels and windows usable with the keyboard (Tab, Esc, arrows), buttons and windows named for screen readers, text contrast checked by automated tests, a "Reduce motion" setting that also follows the system preference, and a low capacity mode for modest computers.',
  'about.accessibilite.p3':
    'Known limits: the 3D tank itself cannot be read by a screen reader, only the panels describe it; turning the camera freely needs the mouse or touch (preset views exist on the keyboard).',
  'about.link.source': 'Source code and project history',
  'about.link.docs': 'References in the project documentation',
  'about.link.codeLicense': 'Code licence (GNU AGPL-3.0)',
  'about.link.textLicense': 'Text licence (CC BY-SA 4.0)',
  // Settings window: groups, categories and settings (#1018).
  ...SETTINGS_EN,
  // Panels: species wiki, maintenance session (#1026).
  ...PANELS_EN,
  // Tank tools: pharmacy, album, food, legend, guide, sharing (#1030).
  ...TOOLS_EN,
  // Settings panel sections: tanks, products (#1032).
  ...CONTROL_EN,
  // Settings panel sections, second half (#1037).
  ...SECTIONS_EN,
  // Tank host, dashboard and small components (#1038).
  ...HOST_EN,
  // Wiki care guides (#1046).
  ...GUIDES_EN,
  // White spot treatments: gestures, status, sources (#1048).
  ...TREATMENTS_EN,
  // Dashboard alerts and maintenance schedule (#1051).
  ...ALERTS_EN,
  // Beginner help and tank review (#1052).
  ...HELP_EN,
  // Purchase verdict and three fast-forwarded months (#1053).
  ...PURCHASE_EN,
  // Séance d'entretien, journal et capacité du bac (#1054).
  ...TANK_EN,
  ...CONTENT_EN,
  ...SHEET_EN,
  ...SPECIES_EN,
  ...CARE_EN,
  ...LABELS_EN,
  ...SAVE_EN,
  // Messages des gestes de soin (points blancs #1082, autres produits #1102).
  ...GESTURES_EN,
  // Controls reminder (#1092).
  ...COMMANDS_EN,
  // Notes of source references (#1094).
  ...SOURCES_EN,
  // Age, feeding advice and product side effects (#1093).
  ...ADVICE_EN,
  // Jauges de l'eau et résumé de santé du tableau de bord (#1091, #1105).
  ...GAUGES_EN,
  // Transfert refusé à l'épuisette (#1102).
  ...TRANSFER_EN,
  // Avertissements d'ajout et messages de la quarantaine (#1113).
  ...ARRIVAL_EN,
  // Scénarios guidés pour la classe (#1117).
  ...CLASSROOM_EN,
  ...SCENARIO_DISEASES_EN,
  ...SCENARIO_WATER_CARE_EN,
  ...SCENARIO_PRODUCTS_EN,
  // Rejections of an imported scenario (#1194, #1204).
  ...IMPORT_EN,
  // Indices des consignes des scénarios guidés (#1180).
  ...SCENARIO_HINTS_EN,
};
