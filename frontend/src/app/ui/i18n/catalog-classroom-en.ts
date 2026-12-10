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
  'scenario.measure': 'Measured: {value} mg/L (target: {target} mg/L)',
  'scenario.done': 'Scenario complete',
  'scenario.savedTank': 'Your saved tank is unchanged: “Quit” brings it back.',
  'scenario.quit': 'Quit the scenario',
  'guide.scenarios': 'Classroom scenarios',
  'guide.scenarioLaunch': 'Start “{title}”',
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
};
