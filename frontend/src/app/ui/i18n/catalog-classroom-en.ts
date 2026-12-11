import type { CLASSROOM_FR } from './catalog-classroom-fr';

/**
 * Catalogue anglais des scénarios guidés pour la classe (#1117, ADR 0214) : mêmes clés que
 * `catalog-classroom-fr.ts` (imposées par le type), fusionné dans `catalog-en.ts`.
 */
export const CLASSROOM_EN: Readonly<Record<keyof typeof CLASSROOM_FR, string>> = {
  'scenario.region': 'Guided scenario',
  'scenario.label': 'Scenario:',
  'scenario.steps': 'Instructions',
  'scenario.why': 'Why?',
  'scenario.showDetails': 'Show details',
  'scenario.hideDetails': 'Hide details',
  'scenario.measure': 'Measured: {value} mg/L (target: {target} mg/L)',
  'scenario.done': 'Scenario complete',
  'scenario.savedTank': 'Your saved tank is unchanged: “Quit” brings it back.',
  'scenario.quit': 'Quit the scenario',
  'guide.scenarios': 'Classroom scenarios',
  'guide.scenarioLaunch': 'Start “{title}”',
  'guide.scenarioCopy': 'Copy link',
  'guide.scenarioCopyLabel': 'Copy the link that opens “{title}”',
  'guide.scenarioCopied': 'Link copied',
  'guide.scenarioCopyFailed': 'Copy refused. Link to copy: {url}',
  'scenario.unknownLink':
    "There is no scenario “{id}”: your usual tank is shown. Scenarios are in the beginner's guide.",
  'scenario.unknownLinkClose': 'Close',
  'scenario.cycleAzote.title': 'The nitrogen cycle',
  'scenario.cycleAzote.conclusion':
    'You have followed the nitrogen cycle: ammonia, then nitrite, then nitrate. In a real tank it takes 6 to 8 weeks; here, a few hours of play.',
  'scenario.cycleAzote.addFish.title': 'Add three fish',
  'scenario.cycleAzote.addFish.action':
    'Settings, Population: three small fish (neons or guppies).',
  'scenario.cycleAzote.addFish.why':
    'The tank is new and empty: its filter still holds very few bacteria.',
  'scenario.cycleAzote.feed.title': 'Feed',
  'scenario.cycleAzote.feed.action': '“Feed” button or the G key, once per game day.',
  'scenario.cycleAzote.feed.why': 'Fish waste and leftover food produce ammonia.',
  'scenario.cycleAzote.ammonia.title': 'Watch ammonia rise',
  'scenario.cycleAzote.ammonia.action':
    'Let the tank run (speed x4), feeding every day; follow the NH3/NH4+ curve.',
  'scenario.cycleAzote.ammonia.why':
    'A new filter needs 6 to 8 weeks to remove ammonia (UF/IFAS): it builds up first. Observation threshold: game approximation.',
  'scenario.cycleAzote.nitrite.title': 'Watch nitrite rise',
  'scenario.cycleAzote.nitrite.action': 'Keep feeding every day; follow the NO2- curve.',
  'scenario.cycleAzote.nitrite.why':
    'Bacteria turn ammonia into nitrite, which other bacteria then turn into nitrate: the nitrite peak follows the ammonia peak. Observation threshold: game approximation.',
  'scenario.cycleAzote.testWater.title': 'Measure the water',
  'scenario.cycleAzote.testWater.action':
    'Write down the gauge values, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.cycleAzote.testWater.why': 'A test shows the problem before the fish suffer from it.',
  'scenario.cycleAzote.changeWater.title': 'Change part of the water',
  'scenario.cycleAzote.changeWater.action': 'Settings, Water and equipment: “Change the water”.',
  'scenario.cycleAzote.changeWater.why':
    'Changing 25 to 50% of the water dilutes ammonia and nitrite while the filter matures (UF/IFAS).',
  'scenario.tropDePoissons.title': 'Too many fish',
  'scenario.tropDePoissons.conclusion':
    'An overstocked tank gets dirty faster than its filter can clean it. Fewer fish, sensibly fed, and regular water changes keep the water healthy.',
  'scenario.tropDePoissons.feed.title': 'Feed',
  'scenario.tropDePoissons.feed.action': '“Feed” button or the G key, once per game day.',
  'scenario.tropDePoissons.feed.why':
    'Pollution follows what you feed: more fish, more food, so more ammonia (Global Seafood Alliance).',
  'scenario.tropDePoissons.ammonia.title': 'Watch ammonia rise',
  'scenario.tropDePoissons.ammonia.action':
    'Let the tank run (speed x4), feeding every day; follow the NH3/NH4+ curve.',
  'scenario.tropDePoissons.ammonia.why':
    "Fifty animals exceed this tank's capacity: its filter, mature as it is, no longer removes all the ammonia. With 24 animals, it stays below this threshold. Observation threshold: game approximation.",
  'scenario.tropDePoissons.testWater.title': 'Measure the water',
  'scenario.tropDePoissons.testWater.action':
    'Write down the gauge values, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.tropDePoissons.testWater.why':
    'A test shows the problem before the fish suffer from it.',
  'scenario.tropDePoissons.remove.title': 'Remove animals',
  'scenario.tropDePoissons.remove.action':
    'Settings, Population: 24 animals at most, all species included.',
  'scenario.tropDePoissons.remove.why':
    'Tropical fish need 1.5 to 2 L of water per cm of adult fish (RSPCA); the capacity shown in Settings, Population works it out for each species.',
  'scenario.tropDePoissons.changeWater.title': 'Change part of the water',
  'scenario.tropDePoissons.changeWater.action':
    'Settings, Water and equipment: “Change the water”.',
  'scenario.tropDePoissons.changeWater.why':
    'Fewer fish make less waste; changing part of the water removes some of the ammonia already there straight away (UF/IFAS).',
  'scenario.panneChauffage.title': 'The heater breakdown',
  'scenario.panneChauffage.conclusion':
    'A heater breakdown cools the water within hours and weakens tropical fish. Against white spot: raise the temperature, then treat several days in a row (Settings, Care and products).',
  'scenario.panneChauffage.cooling.title': 'Watch the temperature drop',
  'scenario.panneChauffage.cooling.action':
    'Let the tank run (speed x4); follow the water temperature down to 18 °C.',
  'scenario.panneChauffage.cooling.why':
    'The heater broke down during the night: the water, already at 20 °C, is falling towards room temperature (16 °C, game approximation), far from the 24 °C neons and guppies live in.',
  'scenario.panneChauffage.testWater.title': 'Measure the water',
  'scenario.panneChauffage.testWater.action':
    'Write down the temperature, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.panneChauffage.testWater.why':
    'The test confirms what the thermometer shows: the water is too cold for these fish.',
  'scenario.panneChauffage.spots.title': 'Spot the white spots',
  'scenario.panneChauffage.spots.action':
    'Look closely at the fish: white spots appear on their skin and fins.',
  'scenario.panneChauffage.spots.why':
    'A sudden temperature change stresses the fish, and the white spot parasite takes advantage (game approximation). Untreated, it can kill many fish at once (Merck).',
  'scenario.panneChauffage.heater.title': 'Fix the heater',
  'scenario.panneChauffage.heater.action':
    'Settings, Water and equipment: set the heater back to 24 °C.',
  'scenario.panneChauffage.heater.why':
    "A thermostatic heater keeps the water at the species' temperature, whatever the room temperature.",
  'scenario.panneChauffage.warm.title': 'Let the water warm up',
  'scenario.panneChauffage.warm.action':
    'Follow the temperature: the water slowly rises to at least 23 °C.',
  'scenario.panneChauffage.warm.why':
    'In warm water the parasite completes its cycle faster: repeated treatment gets rid of it sooner (aquariumscience.org, secondary source). Heat alone does not cure it.',
  'scenario.plantesNitrates.title': 'Plants and nitrates',
  'scenario.plantesNitrates.conclusion':
    'Plants take out of the water part of the nitrogen the fish produce. They do not replace water changes, but a well-planted tank gets polluted more slowly.',
  'scenario.plantesNitrates.testWater.title': 'Measure the water',
  'scenario.plantesNitrates.testWater.action':
    'Write down the nitrates (NO3- gauge), then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.plantesNitrates.testWater.why':
    'This tank without plants has been running for a long time: nitrates, the last link of the nitrogen cycle, build up in it (30 mg/L). The filter does not remove them; a water change does (UF/IFAS).',
  'scenario.plantesNitrates.plant.title': 'Plant',
  'scenario.plantesNitrates.plant.action':
    'Settings, Decor: “Edit decor”, then place at least 10 plants. Floating salvinia absorbs the most.',
  'scenario.plantesNitrates.plant.why':
    'Plants take up dissolved nitrogen to grow: ammonium first, then nitrates. Floating plants take up more than stem plants (Reddy and De Busk 1985).',
  'scenario.plantesNitrates.feed.title': 'Feed',
  'scenario.plantesNitrates.feed.action': '“Feed” button or the G key, once per game day.',
  'scenario.plantesNitrates.feed.why':
    'The fish keep producing nitrogen: for nitrates to fall, the plants must take up more than the fish release.',
  'scenario.plantesNitrates.nitrate.title': 'Let them grow and follow the nitrates',
  'scenario.plantesNitrates.nitrate.action':
    'Let the tank run (speed x4), feeding every day; follow the NO3- curve down to 27 mg/L.',
  'scenario.plantesNitrates.nitrate.why':
    'Without water changes, it is the plants that bring nitrates down, all the more as they grow. Observation threshold: game approximation.',
};
