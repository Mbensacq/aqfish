import {
  HEATWAVE_COOL,
  HEATWAVE_DAYS,
  HEATWAVE_START_WATER,
  KOI_PREFERRED,
} from '../../sim/classroom-scenario-heatwave';
import {
  NEWT_HATCH_MINUTES,
  NEWT_SPAWN_HIGH,
  NEWT_SPAWN_LOW,
} from '../../sim/classroom-scenario-newt-eggs';
import { GENTLE_CURRENT_CM, STRONG_CURRENT_CM } from '../../sim/classroom-scenario-current';
import { ALGAE_LIGHT_LIMIT_HOURS, ALGAE_WATCH_COVERAGE } from '../../sim/algae';
import {
  ALGAE_LIGHT_SCRAPED_MAX,
  ALGAE_LIGHT_START_HOURS,
  ALGAE_LIGHT_START_NITRATE,
  ALGAE_LIGHT_TARGET_COVER,
  DIRTY_FILTER_START_SPONGE,
} from '../../sim/classroom-scenarios';
import {
  STARTER_AMMONIA_OBSERVATION,
  STARTER_DAYS,
  STARTER_POINTS_PER_DAY,
  STARTER_TARGET_MATURITY,
} from '../../sim/classroom-scenario-starter';
import { FILTER_MATURATION_DAYS, NEW_TANK_FILTER } from '../../sim/filter-maturation';
import {
  VACATION_DAYS,
  VACATION_FEEDER_HOUR,
  VACATION_HUNGER_PERCENT,
} from '../../sim/classroom-scenario-vacation';
import { FEEDER_CAPACITY } from '../../sim/auto-feeder';
import { formatHour } from '../../sim/daylight';
import { COMPOUND_THRESHOLDS } from '../../sim/water-quality';
import {
  NEWCOMER_INCUBATION_MINUTES,
  NEWCOMER_OBSERVATION_DAYS,
} from '../../sim/classroom-scenario-newcomer';
import { ICH_CURE_CYCLES } from '../../sim/treatment';
import { WINTER_COLD, WINTER_DAYS, WINTER_START_WATER } from '../../sim/classroom-scenario-winter';
import { COLD_DORMANT_TEMPERATURE, MAX_POND_TEMPERATURE } from '../../sim/pond-season';
import { ROCK_KH, ROCK_PH, ROCK_START_KH } from '../../sim/classroom-scenario-rock';
import {
  LIMESTONE_INACTIVE_PH,
  LIMESTONE_KH_CEILING,
  LIMESTONE_PH_TARGET,
} from '../../sim/decor-water';
import { OVERFED_DROPS, OVERFEEDING_AMMONIA } from '../../sim/classroom-scenario-overfeeding';
import { ARRIVAL_EN } from './catalog-arrival-en';
import type { CLASSROOM_FR } from './catalog-classroom-fr';

/** Rappel d'acclimatation de la quarantaine, en anglais (#1177). */
const ACCLIMATION_EN = ARRIVAL_EN['quarantineText.acclimation'];

/**
 * Catalogue anglais des scénarios guidés pour la classe (#1117, ADR 0214) : mêmes clés que
 * `catalog-classroom-fr.ts` (imposées par le type), fusionné dans `catalog-en.ts`. Comme en
 * français, les valeurs de « Trop de lumière » viennent des constantes du scénario (#1153) ;
 * ailleurs, `scenario-texts.spec.ts` vérifie que chaque texte cite les mêmes nombres qu'en français.
 */
export const CLASSROOM_EN: Readonly<Record<keyof typeof CLASSROOM_FR, string>> = {
  'scenario.region': 'Guided scenario',
  'scenario.label': 'Scenario:',
  'scenario.steps': 'Instructions',
  'scenario.why': 'Why?',
  'scenario.hint': 'A hint',
  'scenario.hintLabel': 'Hint:',
  'scenario.showDetails': 'Show details',
  'scenario.hideDetails': 'Hide details',
  'scenario.measure': 'Measured: {value} mg/L (target: {target} mg/L)',
  'scenario.done': 'Scenario complete',
  'scenario.savedTank': 'Your saved tank is unchanged: “Quit” brings it back.',
  'scenario.quit': 'Quit the scenario',
  'scenario.printReport': 'Print the report',
  'scenario.report.title': 'Scenario report: {title}',
  'scenario.report.duration': 'Duration: {hours} game hours',
  'scenario.report.steps': 'Steps completed',
  'scenario.report.peaks': 'Measurements',
  'scenario.report.measure': 'Measurement',
  'scenario.report.value': 'Value',
  'scenario.report.ammonia': 'Ammonia, peak',
  'scenario.report.nitrite': 'Nitrite, peak',
  'scenario.report.nitrate': 'Nitrate, peak',
  'scenario.report.temperature': 'Water temperature, lowest to highest',
  'scenario.report.ph': 'pH, lowest to highest',
  'scenario.report.mgPerLiter': '{value} mg/L',
  'scenario.report.celsius': '{value} °C',
  'scenario.report.range': '{min} to {max}',
  'scenario.report.curve': 'Water curve',
  'scenario.report.curve.ammonia': 'Ammonia, in mg/L',
  'scenario.report.curve.nitrite': 'Nitrite, in mg/L',
  'scenario.report.curve.nitrate': 'Nitrate, in mg/L',
  'scenario.report.curve.temperature': 'Water temperature, in °C',
  'scenario.report.curve.ph': 'Water pH',
  'scenario.report.curve.hours': '{hours} h',
  'scenario.report.curve.axis': 'Game hours since the scenario started',
  'scenario.report.curve.summary':
    'Curve: {measure}, over {hours} game hours, from {min} at the lowest to {max} at the highest.',
  'scenario.report.curve.empty': 'No measurement recorded during the scenario.',
  'scenario.report.conclusion': 'Conclusion',
  'scenario.report.privacy':
    'This report holds no name or personal data, and nothing is sent: it prints from your browser.',
  'scenario.report.print': 'Print',
  'scenario.report.close': 'Close',
  'scenario.teacher.open': "Teacher's sheet",
  'scenario.teacher.openLabel': "Teacher's sheet for “{title}”",
  'scenario.teacher.title': "Teacher's sheet: {title}",
  'scenario.teacher.goal': 'Aim',
  'scenario.teacher.steps': 'Objectives, in order',
  'scenario.teacher.action': 'To do:',
  'scenario.teacher.why': 'Why?',
  'scenario.teacher.expected': 'Expected value:',
  'scenario.teacher.answer': 'Expected answer',
  'scenario.teacher.privacy':
    'This sheet holds only the scenario data, and nothing is sent: it prints from your browser.',
  'scenario.class.open': 'Class report',
  'scenario.class.title': 'Class report',
  'scenario.class.meta': 'Scenarios completed: {done} of {total}',
  'scenario.class.scenario': 'Scenario',
  'scenario.class.status': 'Status',
  'scenario.class.date': 'Completed on',
  'scenario.class.hints': 'Hints used',
  'scenario.class.status.todo': 'Not started',
  'scenario.class.status.running': 'In progress',
  'scenario.class.status.done': 'Completed',
  'scenario.class.missing': 'not recorded',
  'scenario.class.privacy':
    'This report comes from what this browser has recorded, with no name or personal data, and nothing is sent: it prints from your browser.',
  'scenario.condition.animalsAtLeast': 'Animals in the tank: at least {count}',
  'scenario.condition.animalsAtMost': 'Animals in the tank: at most {count}',
  'scenario.condition.fed': 'Food dropped, with at least one animal in the tank',
  'scenario.condition.compoundAtLeast': '{compound}: at least {value} mg/L',
  'scenario.condition.compoundAtMost': '{compound}: at most {value} mg/L',
  'scenario.condition.maintenance': '“{task}” recorded in the care log',
  'scenario.condition.temperatureAtMost': 'Water at {value} °C at most',
  'scenario.condition.temperatureAtLeast': 'Water at {value} °C at least',
  'scenario.condition.heaterAtLeast': 'Heater set to {value} °C at least',
  'scenario.condition.ichVisibleAtLeast': 'Fish with visible white spots: at least {count}',
  'scenario.condition.ichTreatment': 'White spot treatment under way',
  'scenario.condition.ichInfectedAtMost':
    'Fish with white spot, incubation included: at most {count}',
  'scenario.condition.plantsAtLeast': 'Plants in the decor: at least {count}',
  'scenario.condition.phAtLeast': 'pH: at least {value}',
  'scenario.condition.phAtMost': 'pH: at most {value}',
  'scenario.condition.khAtLeast': 'KH: at least {value} °dKH',
  'scenario.condition.lightingAtMost': 'Lighting: at most {value} h a day',
  'scenario.condition.algaeVisibleAtMost': 'Visible algae patches: at most {count}',
  'scenario.condition.algaeCoverageAtMost': 'Glass covered in algae: at most {value}%',
  'scenario.condition.spongeDirtAtMost': 'Filter sponge clogged: at most {value}%',
  'scenario.condition.filterMaturityAtLeast': 'Filter bacteria: at least {value}%',
  'scenario.condition.bacteriaStarter': 'Bacteria starter added and active',
  'scenario.condition.feederFilled': 'Automatic feeder installed and filled',
  'scenario.condition.daysElapsedAtLeast': 'Game days elapsed: at least {count}',
  'scenario.condition.eggsAtLeast': 'Eggs in the tank: at least {count}',
  'scenario.condition.eggHatched': 'Egg hatched: no egg left in the tank after laying',
  'scenario.condition.animalInQuarantine': 'In quarantine: {species}',
  'scenario.condition.quarantineTreatment': 'White spot treatment under way in quarantine',
  'scenario.condition.leftoverFoodAtMost': 'Uneaten pellets in the tank: at most {count}',
  'scenario.condition.rationAtMost': 'Ration: at most {count} pellets per game day, on average',
  'scenario.condition.rationKeptDays':
    'Game days elapsed: at least {days}, ration of at most {count} pellets per day on average',
  'scenario.condition.currentAtLeast': 'Current: at least {level}',
  'scenario.condition.finRotVisibleAtMost': 'Fish with frayed fins: at most {count}',
  'guide.scenarios': 'Classroom scenarios',
  'guide.scenarioLaunch': 'Start “{title}”',
  'guide.scenarioCopy': 'Copy link',
  'guide.scenarioCopyLabel': 'Copy the link that opens “{title}”',
  'guide.scenarioCopied': 'Link copied',
  'guide.scenarioDone': 'done',
  'guide.scenariosClear': 'Clear my progress',
  'guide.scenarioProgress.one': '{done} of {total} scenarios completed',
  'guide.scenarioProgress.many': '{done} of {total} scenarios completed',
  'guide.scenarioNextIntro': 'Suggested next: “{title}”',
  'guide.scenarioNext': 'suggested',
  'guide.scenariosAllDone':
    'All scenarios completed, well done. You can play them again, or clear your progress to start the path over.',
  'guide.scenarioCopyFailed': 'Copy refused. Link to copy: {url}',
  'guide.scenarioFilter': 'Level',
  'guide.scenarioFilterAll': 'All',
  'guide.level.decouverte': 'Discovery',
  'guide.level.intermediaire': 'Intermediate',
  'guide.scenarioMeta': '{level}, about {minutes} min',
  'scenario.unknownLink':
    "There is no scenario “{id}”: your usual tank is shown. Scenarios are in the beginner's guide.",
  'scenario.unknownLinkClose': 'Close',
  'scenario.import.open': 'Import a scenario (JSON file)',
  'scenario.import.note':
    'A scenario written by the teacher: it is not saved, and neither is your tank.',
  'scenario.export.open': 'Export this scenario',
  'scenario.export.openLabel': 'Export “{title}” as a JSON file',
  'scenario.preview.label': 'Preview of “{title}”',
  'scenario.preview.environment': 'Setting:',
  'scenario.preview.animals': 'Animals:',
  'scenario.preview.noAnimals': 'none',
  'scenario.preview.animal': '{name} ({count})',
  'scenario.preview.steps': 'Steps:',
  'scenario.preview.startDay': 'Start:',
  'scenario.preview.startDayValue': '{date} ({season})',
  'scenario.import.running':
    'Scenario imported from a file: it does not count towards your progress.',
  'scenario.cycleAzote.title': 'The nitrogen cycle',
  'scenario.cycleAzote.goal':
    'Understand how a new filter learns to remove fish waste: ammonia rises, then nitrite, then nitrate.',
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
    'Let the tank run (speed ×4), feeding every day; follow the NH₃/NH₄⁺ curve.',
  'scenario.cycleAzote.ammonia.why':
    'A new filter needs 6 to 8 weeks to remove ammonia (UF/IFAS): it builds up first. Observation threshold: game approximation.',
  'scenario.cycleAzote.nitrite.title': 'Watch nitrite rise',
  'scenario.cycleAzote.nitrite.action': 'Keep feeding every day; follow the NO₂⁻ curve.',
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
  'scenario.tropDePoissons.goal':
    'See that an overstocked tank gets polluted faster than its filter can clean it, and how to fix it.',
  'scenario.tropDePoissons.conclusion':
    'An overstocked tank gets dirty faster than its filter can clean it. Fewer fish, sensibly fed, and regular water changes keep the water healthy.',
  'scenario.tropDePoissons.feed.title': 'Feed',
  'scenario.tropDePoissons.feed.action': '“Feed” button or the G key, once per game day.',
  'scenario.tropDePoissons.feed.why':
    'Pollution follows what you feed: more fish, more food, so more ammonia (Global Seafood Alliance).',
  'scenario.tropDePoissons.ammonia.title': 'Watch ammonia rise',
  'scenario.tropDePoissons.ammonia.action':
    'Let the tank run (speed ×4), feeding every day; follow the NH₃/NH₄⁺ curve.',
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
  'scenario.panneChauffage.goal':
    'Link water temperature to the health of tropical fish: a heater failure weakens them and lets white spot take hold.',
  'scenario.panneChauffage.conclusion':
    'A heater breakdown cools the water within hours and weakens tropical fish. Against white spot: raise the temperature, then treat several days in a row (Settings, Care and products).',
  'scenario.panneChauffage.cooling.title': 'Watch the temperature drop',
  'scenario.panneChauffage.cooling.action':
    'Let the tank run (speed ×4); follow the water temperature down to 18 °C.',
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
  'scenario.plantesNitrates.goal':
    'Show that plants take part of the nitrogen produced by fish out of the water.',
  'scenario.plantesNitrates.conclusion':
    'Plants take out of the water part of the nitrogen the fish produce. They do not replace water changes, but a well-planted tank gets polluted more slowly.',
  'scenario.plantesNitrates.testWater.title': 'Measure the water',
  'scenario.plantesNitrates.testWater.action':
    'Write down the nitrates (NO₃⁻ gauge), then “Maintenance” at the bottom: “Done” on “Water test”.',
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
    'Let the tank run (speed ×4), feeding every day; follow the NO₃⁻ curve down to 27 mg/L.',
  'scenario.plantesNitrates.nitrate.why':
    'Without water changes, it is the plants that bring nitrates down, all the more as they grow. Observation threshold: game approximation.',
  'scenario.phDerive.title': 'The drifting pH',
  'scenario.phDerive.goal':
    'Observe that a drifting pH is brought back by water changes, one measurement after another.',
  'scenario.phDerive.conclusion':
    'The pH of a stocked tank slowly falls over time. Regular water changes keep it within the range of the species; a regulator only corrects in small steps, and does not replace a test.',
  'scenario.phDerive.testWater.title': 'Measure the pH',
  'scenario.phDerive.testWater.action':
    'Write down the pH (pH gauge), then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.phDerive.testWater.why':
    'In a stocked tank, turning waste into nitrates acidifies the water: without water changes, the pH slowly falls (UF/IFAS, Merck). Here it is at 6.4, below the guppy range (6.5 to 8.5, game approximation): the gauge is red.',
  'scenario.phDerive.changeWater.title': 'Change part of the water',
  'scenario.phDerive.changeWater.action': 'Settings, Water and equipment: “Change the water”.',
  'scenario.phDerive.changeWater.why':
    'Fresh water (pH 7 in this tank) raises the pH: replacing 30% of it brings the pH 30% of the way back (game approximation).',
  'scenario.phDerive.tolerated.title': 'Back within the guppy range',
  'scenario.phDerive.tolerated.action': 'Look at the pH gauge: it turns orange above 6.5.',
  'scenario.phDerive.tolerated.why':
    'Within their tolerated range, the health of the guppies stops falling. Most freshwater fish cope with slow pH changes between 5.5 and 8.5 (VIN/WSAVA).',
  'scenario.phDerive.ideal.title': 'Reach the ideal pH',
  'scenario.phDerive.ideal.action':
    'Change the water again, or Settings, Care and products: “pH +”, one dose at a time, up to at least 6.8.',
  'scenario.phDerive.ideal.why':
    'A sudden pH change harms animals: it is corrected step by step. The regulator is limited to three doses per game day (game approximation). At 6.8, the gauge turns green.',
  'scenario.poissonMalade.title': 'The sick fish',
  'scenario.poissonMalade.goal': 'Learn to spot a contagious disease and to treat it to the end.',
  'scenario.poissonMalade.conclusion':
    'White spots are contagious parasites. Spot them early, raise the temperature without going beyond the range of the species, then treat for several days in a row, to the end.',
  'scenario.poissonMalade.spots.title': 'Spot the white spots',
  'scenario.poissonMalade.spots.action':
    'Let the tank run (speed ×4) and look closely at the fish: white spots appear on the skin and fins.',
  'scenario.poissonMalade.spots.why':
    'They are parasites (Ichthyophthirius). Without treatment, they can kill many fish at once (Merck), and they spread from one fish to another in the tank.',
  'scenario.poissonMalade.heat.title': 'Raise the temperature',
  'scenario.poissonMalade.heat.action':
    'Settings, Care and products: “Heat”, one degree at a time, up to 26 °C.',
  'scenario.poissonMalade.heat.why':
    'The neon tetra sheet gives their tolerated range: 20 to 26 °C (FishBase); do not go beyond it. In warm water, the parasite completes its cycle faster: the treatment works sooner (aquariumscience.org, secondary source). Heat alone does not cure.',
  'scenario.poissonMalade.treat.title': 'Treat',
  'scenario.poissonMalade.treat.action':
    'Settings, Care and products: “Medication”, one dose; then another every two game days.',
  'scenario.poissonMalade.treat.why':
    'The medication only kills the free-swimming parasites, not those already under the skin: treatment must go on for several days in a row (Texas A&M). Product leaflet: one dose on days 1 and 3 (Sera).',
  'scenario.poissonMalade.cured.title': 'See the fish recover',
  'scenario.poissonMalade.cured.action':
    'Let the tank run (speed ×4), dosing the medication again: the spots shrink, then disappear.',
  'scenario.poissonMalade.cured.why':
    'Above 24 °C, at least five parasite cycles must be treated, one per day (aquariumscience.org, secondary source; Texas A&M). Stop too early, and the disease comes back.',
  'scenario.tropDeLumiere.title': 'Too much light, too many algae',
  'scenario.tropDeLumiere.goal':
    'Link lighting time to algae growth, and treat the cause before the symptom.',
  'scenario.tropDeLumiere.conclusion':
    'Too much light feeds algae. First set the lighting time, then clean the glass: cleaning without changing the light only puts the problem off.',
  'scenario.tropDeLumiere.light.title': 'Shorten the lighting time',
  'scenario.tropDeLumiere.light.action': `Settings, Water and equipment: “Lighting”, ${ALGAE_LIGHT_LIMIT_HOURS} h per day at most.`,
  'scenario.tropDeLumiere.light.why': `The lamp stays on ${ALGAE_LIGHT_START_HOURS} h per day. 8 to 10 h is often advised: beyond ${ALGAE_LIGHT_LIMIT_HOURS} h, algae take advantage of the extra light (game approximation).`,
  'scenario.tropDeLumiere.note.title': 'Record the visible algae',
  'scenario.tropDeLumiere.note.action':
    'Count the algae patches on the glass, write down the nitrates, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.tropDeLumiere.note.why': `Algae grow when the light lasts too long or when nitrates are high. Here, nitrates are low (${ALGAE_LIGHT_START_NITRATE} mg/L): the light is the cause (game approximation).`,
  'scenario.tropDeLumiere.scrape.title': 'Clean with the scraper',
  'scenario.tropDeLumiere.scrape.action': `Bottom bar: “Scraper”, then click the algae patches; at most ${ALGAE_LIGHT_SCRAPED_MAX} may remain.`,
  'scenario.tropDeLumiere.scrape.why':
    'The scraper removes algae from the glass, but not their cause: without less light, they grow back.',
  'scenario.tropDeLumiere.coverage.title': 'Watch the algae level go down',
  'scenario.tropDeLumiere.coverage.action': `Keep scraping until the algae alert disappears: glass covered at ${Math.round(ALGAE_LIGHT_TARGET_COVER * 100)}% at most.`,
  'scenario.tropDeLumiere.coverage.why': `Below ${Math.round(ALGAE_WATCH_COVERAGE * 100)}% of the glass covered, the alert disappears. With ${ALGAE_LIGHT_LIMIT_HOURS} h of lighting and few nitrates, algae no longer grow back (game approximation).`,
  'scenario.filtreEncrasse.title': 'The clogged filter',
  'scenario.filtreEncrasse.goal':
    'Understand why a clogged sponge filters poorly, and why it is rinsed gently: its bacteria remove ammonia, then nitrite.',
  'scenario.filtreEncrasse.conclusion':
    'A clogged sponge lets less water reach its bacteria: the filter cleans the water less well. Rinse it regularly but gently: in tank water, it becomes clean again and keeps its bacteria, which clear the ammonia and then the nitrites.',
  'scenario.filtreEncrasse.test.title': 'Notice the problem and test the water',
  'scenario.filtreEncrasse.test.action':
    'Read the NH₃/NH₄⁺ and NO₂⁻ gauges, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.filtreEncrasse.test.why': `The filter has not been cleaned for a long time: its sponge is ${Math.round(DIRTY_FILTER_START_SPONGE * 100)}% clogged (“Clogged filter” alert) and the water is loaded, ammonia and nitrites are above the “watch” threshold. Filter bacteria need oxygen (UF/IFAS): a clogged sponge lets less of it through, and the filter cleans the water less well (game approximation).`,
  'scenario.filtreEncrasse.rinse.title': 'Rinse the sponge in tank water',
  'scenario.filtreEncrasse.rinse.action':
    '“Maintenance” at the bottom, then “Look after the tank”: at the “The filter” step, rinse the sponge in the tank water.',
  'scenario.filtreEncrasse.rinse.why':
    'Once rinsed, the sponge is clean again and water flows through the whole filter. Tap water chlorine also kills its bacteria: rinse it in water taken from the tank. In the game, a tap rinse kills half of them (game approximation).',
  'scenario.filtreEncrasse.ammonia.title': 'Watch the ammonia go down',
  'scenario.filtreEncrasse.ammonia.action':
    'Let the tank run (speed ×4); follow the NH₃/NH₄⁺ curve down to 0.5 mg/L at most.',
  'scenario.filtreEncrasse.ammonia.why':
    'The filter bacteria turn ammonia into nitrites. With the sponge rinsed, water reaches them again: the ammonia drops in about one game day; with a clogged sponge, it would take several (game approximation).',
  'scenario.filtreEncrasse.nitrite.title': 'Watch the nitrites go down',
  'scenario.filtreEncrasse.nitrite.action':
    'Keep going; follow the NO₂⁻ curve down to 0.1 mg/L at most.',
  'scenario.filtreEncrasse.nitrite.why':
    'Other filter bacteria then turn nitrites into nitrates; a water change brings the nitrates down (UF/IFAS).',
  'scenario.amorceBacteries.title': 'A boost for the bacteria',
  'scenario.amorceBacteries.goal':
    'Understand what a bacteria starter does in a new tank: it helps the filter mature faster, without cleaning the water right away.',
  'scenario.amorceBacteries.conclusion':
    'A bacteria starter does not clean the water: it helps the filter mature faster. How well it really works varies between products (not independently verified): keep testing the water and add fish a few at a time.',
  'scenario.amorceBacteries.test.title': 'Test the water of the new tank',
  'scenario.amorceBacteries.test.action':
    'Read the NH₃/NH₄⁺ gauge, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.amorceBacteries.test.why': `The tank and its filter are new: the filter has only ${Math.round(NEW_TANK_FILTER * 100)}% of the bacteria of a mature filter (game approximation). On its own, it needs 6 to 8 weeks to remove the ammonia from the fish (UF/IFAS); in the game, ${FILTER_MATURATION_DAYS / 7} game weeks.`,
  'scenario.amorceBacteries.dose.title': 'Add the starter',
  'scenario.amorceBacteries.dose.action': 'Settings, Care and products: “Bacteria”, one dose.',
  'scenario.amorceBacteries.dose.why': `A starter brings live nitrifying bacteria. It has no immediate effect on the water: it helps the filter mature for ${STARTER_DAYS} game days (Stability label, secondary source). A second dose is refused while the first one is working: adding more does not speed anything up (game approximation).`,
  'scenario.amorceBacteries.feed.title': 'Feed',
  'scenario.amorceBacteries.feed.action': '“Feed” button or the G key, once per game day.',
  'scenario.amorceBacteries.feed.why':
    'Fed fish produce the ammonia that the filter bacteria transform. In a real tank, the bacteria need it to multiply; the game does not simulate this (game approximation).',
  'scenario.amorceBacteries.maturity.title': 'Follow the filter bacteria',
  'scenario.amorceBacteries.maturity.action': `Let the tank run (speed ×4), feeding every day: the step is ticked when the filter has ${Math.round(STARTER_TARGET_MATURITY * 100)}% of its bacteria.`,
  'scenario.amorceBacteries.maturity.why': `With the starter, the filter gains about ${STARTER_POINTS_PER_DAY} points per game day. Without it, it would only reach about 8% by the end of the session, and on the last day the ammonia would rise above ${STARTER_AMMONIA_OBSERVATION} mg/L (game approximation).`,
  'scenario.partirEnVacances.title': 'Going on holiday',
  'scenario.partirEnVacances.goal':
    'Get the tank ready for a week away: an automatic feeder, a small ration per day, and the water stays healthy without overfeeding.',
  'scenario.partirEnVacances.conclusion':
    'The feeder fed the fish while you were away, a small ration per day. When you come back, test the water, refill the feeder and go back to the usual care.',
  'scenario.partirEnVacances.change.title': 'Change the water before leaving',
  'scenario.partirEnVacances.change.action': 'Settings, Water and equipment: “Change the water”.',
  'scenario.partirEnVacances.change.why':
    'Leaving with clean water gives some margin while you are away: the waste of the week adds up in water that is not loaded yet (game approximation).',
  'scenario.partirEnVacances.feeder.title': 'Install the feeder',
  'scenario.partirEnVacances.feeder.action': `“Maintenance” at the bottom, then “Install a feeder”: it is installed full, set to one ration per day at ${formatHour(VACATION_FEEDER_HOUR)}.`,
  'scenario.partirEnVacances.feeder.why': `A healthy adult tropical fish can go a few days without food (Aquarium Co-Op, Petco); for a week, the feeder keeps it from going hungry. The feeder holds ${FEEDER_CAPACITY} rations, two weeks at one ration per day (game approximation).`,
  'scenario.partirEnVacances.away.title': 'Go away for a week',
  'scenario.partirEnVacances.away.action': `Let the tank run (speed ×4) without feeding by hand: the step is ticked after ${VACATION_DAYS} game days.`,
  'scenario.partirEnVacances.away.why': `One ration per day is enough: a little less food is better than too much (Aquarium Co-Op, Petco), leftovers pollute the water. Without a feeder, the fish's average hunger would rise above ${VACATION_HUNGER_PERCENT}% on the last day (game approximation).`,
  'scenario.partirEnVacances.test.title': 'Test the water when you come back',
  'scenario.partirEnVacances.test.action':
    'Read the NH₃/NH₄⁺ gauge, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.partirEnVacances.test.why': `With one ration per day, the ammonia stays below ${COMPOUND_THRESHOLDS.ammonia.watch} mg/L, the gauge's “watch” threshold, and the fish did not go hungry (game approximation).`,
  'scenario.nouvelArrivant.title': 'A new arrival',
  'scenario.nouvelArrivant.goal':
    'Learn to quarantine a fish you have just bought: isolate it, treat it apart and watch it, to protect the main tank.',
  'scenario.nouvelArrivant.conclusion': `The new arrival has been through quarantine: isolated as soon as it arrived, treated apart, watched, it joins a tank that stayed healthy. ${ACCLIMATION_EN}.`,
  'scenario.nouvelArrivant.isolate.title': 'Isolate the new arrival',
  'scenario.nouvelArrivant.isolate.action': `Right away: Settings, Tank and setting, “Quarantine”, then “Move with the net” the guppy to “Quarantine”. Its white spots appear after ${NEWCOMER_INCUBATION_MINUTES} game minutes.`,
  'scenario.nouvelArrivant.isolate.why':
    'A fish you buy can carry a disease without any sign: keep it apart before mixing it with the tank (UC Davis, Merck). White spots spread from one fish to another as soon as they are visible.',
  'scenario.nouvelArrivant.treat.title': 'Treat it apart',
  'scenario.nouvelArrivant.treat.action':
    'Settings, Tank and setting, “Quarantine” group: “Medication”, one dose; then another every two game days.',
  'scenario.nouvelArrivant.treat.why':
    'The medication only goes into the quarantine water: the neons of the main tank get none. Product leaflet: one dose on days 1 and 3 (Sera).',
  'scenario.nouvelArrivant.observe.title': 'Keep it under observation',
  'scenario.nouvelArrivant.observe.action': `Let the tank run (speed ×4), dosing the medication again: the step is ticked after ${NEWCOMER_OBSERVATION_DAYS} game days.`,
  'scenario.nouvelArrivant.observe.why': `Above 24 °C, at least ${ICH_CURE_CYCLES} cycles of the parasite must be treated, one per day (aquariumscience.org, secondary source; Texas A&M), then you check that the spots do not come back. In real life, a quarantine lasts 30 days (UC Davis); here, time is compressed.`,
  'scenario.nouvelArrivant.healthy.title': 'Check the main tank, then bring the guppy back',
  'scenario.nouvelArrivant.healthy.action':
    'Look closely at the neons: no white spot. Then “Quarantine” group: “Bring back to the shown tank”.',
  'scenario.nouvelArrivant.healthy.why': `The disease stayed in quarantine. ${ACCLIMATION_EN}.`,
  'scenario.tropAManger.title': 'Too much food',
  'scenario.tropAManger.goal':
    'See that uneaten food pollutes the water: remove the leftovers with the siphon, give a ration the fish eat entirely, and watch the ammonia fall.',
  'scenario.tropAManger.conclusion':
    'Uneaten food rots and turns into ammonia. A small ration, eaten entirely, and a pass of the siphon over the floor when leftovers lie around keep the water healthy.',
  'scenario.tropAManger.siphon.title': 'Siphon the floor',
  'scenario.tropAManger.siphon.action':
    '“Maintenance” at the bottom, then “Look after the tank”; at the “The siphon” step, move the hose over the floor, then “Step done”.',
  'scenario.tropAManger.siphon.why': `A pellet nobody eats rots on the floor: all its nitrogen goes into the water as ammonia, twice as much as if it had been eaten (game approximation, after Global Seafood Alliance). Here, the water is already above ${COMPOUND_THRESHOLDS.ammonia.watch} mg/L, the gauge's “watch” threshold.`,
  'scenario.tropAManger.ration.title': 'Cut down the ration',
  'scenario.tropAManger.ration.action':
    '“Feed” button or the G key, only once: a small ration, not a handful.',
  'scenario.tropAManger.ration.why': `Species sheets advise what is eaten in two minutes; a little less food is better than too much (Aquarium Co-Op, Petco). The previous meals were ${OVERFED_DROPS} clicks.`,
  'scenario.tropAManger.eaten.title': 'Check that nothing is left',
  'scenario.tropAManger.eaten.action':
    'Look at the floor: the step is ticked when no pellet is left in the tank.',
  'scenario.tropAManger.eaten.why':
    'A well-sized ration is eaten entirely: nothing falls to the floor, nothing rots. A forgotten pellet rots within half a game minute (game approximation).',
  'scenario.tropAManger.ammonia.title': 'Watch the ammonia fall',
  'scenario.tropAManger.ammonia.action': `Let the tank run (speed ×4), one small ration per game day; follow the NH₃/NH₄⁺ curve down to ${OVERFEEDING_AMMONIA} mg/L.`,
  'scenario.tropAManger.ammonia.why':
    'With no leftovers rotting, the mature filter removes the ammonia faster than it comes in. With the previous ration, it would never get this low. Observation threshold: game approximation.',
  'scenario.rocheCalcaire.title': 'A rock that changes the water',
  'scenario.rocheCalcaire.goal':
    'See that a rock is not always inert: a limestone rock slowly dissolves and makes the water harder and less acidic.',
  'scenario.rocheCalcaire.conclusion':
    'A limestone rock makes the water harder and the pH higher: it suits hard-water fish, such as guppies, not neons, which prefer soft water (FishBase, Seriously Fish). Before adding a rock, check what it is made of.',
  'scenario.rocheCalcaire.test.title': 'Measure the starting water',
  'scenario.rocheCalcaire.test.action':
    '“Pharmacy”, Water tests: “pH” and “Hardness” kits; then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.rocheCalcaire.test.why': `This tank's tap water has a KH of ${ROCK_START_KH} °dKH and a pH of 7 (game approximation). KH, or carbonate hardness, measures the carbonates dissolved in the water: the kit counts it in drops.`,
  'scenario.rocheCalcaire.inert.title': 'Look at the decor rocks',
  'scenario.rocheCalcaire.inert.action':
    'Let the tank run (speed ×4): the step is ticked after one game day. KH and pH do not move.',
  'scenario.rocheCalcaire.inert.why':
    'The decor rocks are inert: they do not dissolve and act neither on hardness nor on pH. No rock makes the water more acidic (aquariumscience.org).',
  'scenario.rocheCalcaire.limestone.title': 'Add a limestone rock',
  'scenario.rocheCalcaire.limestone.action': `Settings, Decor: “Edit decor”, “Roche calcaire” tool (limestone rock), click on the sand, then “Enlarge” several times, as long as there is room, and “Done”. Let the tank run until the KH reaches ${ROCK_KH} °dKH.`,
  'scenario.rocheCalcaire.limestone.why': `Limestone (calcium carbonate) dissolves slowly: it raises KH and GH by the same amount, towards ${LIMESTONE_KH_CEILING} °dKH in the game, faster with a large surface and some current (aquariumscience.org; ceiling: game approximation).`,
  'scenario.rocheCalcaire.ph.title': 'Watch the pH rise',
  'scenario.rocheCalcaire.ph.action': `Let the tank run and follow the pH gauge up to ${ROCK_PH}.`,
  'scenario.rocheCalcaire.ph.why': `Dissolved carbonates pull the pH towards ${LIMESTONE_PH_TARGET}, never beyond; above ${LIMESTONE_INACTIVE_PH}, the rock no longer dissolves (aquariumscience.org). Observation threshold: game approximation.`,
  'scenario.hiverBassin.title': 'Winter at the pond',
  'scenario.hiverBassin.goal':
    'Understand that a cold-water fish lives at the pace of the temperature: in winter, the koi slows down and eats little, and it is fed less.',
  'scenario.hiverBassin.conclusion':
    'The koi lives at the pace of the water: when it cools, the koi slows down, stays near the bottom and eats little. In winter, it is fed less, and not at all in very cold water: the food it does not eat would rot and foul the water.',
  'scenario.hiverBassin.test.title': 'Measure the water',
  'scenario.hiverBassin.test.action':
    'Note the season and the water temperature on the dashboard, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.hiverBassin.test.why': `It is the end of autumn: the air above the pond gets colder day after day. The water, at ${WINTER_START_WATER} °C after a mild spell, will follow the air (game approximation). A pond has no heater.`,
  'scenario.hiverBassin.cold.title': 'Watch the water cool down',
  'scenario.hiverBassin.cold.action': `Let the tank run (speed ×4); follow the water temperature down to ${WINTER_COLD} °C, and watch the koi swim more slowly, near the bottom.`,
  'scenario.hiverBassin.cold.why': `A koi does not regulate its temperature: it takes that of the water. Below ${WINTER_COLD} °C, it slows down and stays at the bottom, where the water stays mildest; around ${COLD_DORMANT_TEMPERATURE} °C, it rests almost completely (common keepers' advice, game approximation).`,
  'scenario.hiverBassin.ration.title': 'Reduce the ration',
  'scenario.hiverBassin.ration.action':
    '“Feed” button or G key, one click per game day at most: a small ration, not the summer handful.',
  'scenario.hiverBassin.ration.why': `In cold water, the koi digests slowly and is hardly hungry: below ${WINTER_COLD} °C, it is fed little, with easily digested food, and not at all when the water nears ${COLD_DORMANT_TEMPERATURE} °C (common keepers' advice, game approximation). What it does not eat rots on the bottom and turns into ammonia.`,
  'scenario.hiverBassin.winter.title': 'Get through the first cold days',
  'scenario.hiverBassin.winter.action': `Let the tank run (speed ×4), one click on “Feed” per day at most, until game day ${WINTER_DAYS}; follow the NH₃/NH₄⁺ curve. This step is ticked only if the ration is still kept, on average, since the start.`,
  'scenario.hiverBassin.winter.why':
    'With a small ration, eaten in full, the water stays healthy and the koi spend the winter slowed down, in good health. With the summer ration, uneaten food would make the ammonia rise (game approximation).',
  'scenario.courantRiviere.title': 'The river current',
  'scenario.courantRiviere.goal':
    'See that a river fish lives in the current: the school moves upstream and stays there to hold its place, and the current carries whatever floats downstream.',
  'scenario.courantRiviere.conclusion':
    'In a river, the water never stops: the fish that live there move up the current and keep upstream to hold their place, and the current brings them their food. A still-water fish would be carried away.',
  'scenario.courantRiviere.calm.title': 'Look at the still water',
  'scenario.courantRiviere.calm.action':
    'Watch the danios and the bristlenose pleco swim, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.courantRiviere.calm.why':
    'With no current, the danios swim in every direction and the bristlenose pleco stays wherever it likes. In the wild, the zebra danio lives in streams and canals, the bristlenose pleco in rivers: flowing water (FishBase, Seriously Fish).',
  'scenario.courantRiviere.gentle.title': 'Turn on the current',
  'scenario.courantRiviere.gentle.action':
    'Settings, Water and equipment: “Current: off” button, once: the current becomes gentle. Chevrons on the sand show which way the water flows.',
  'scenario.courantRiviere.gentle.why': `With a gentle current, the water moves ${GENTLE_CURRENT_CM} cm per second (game approximation): the tank pump drives it, like the current of a river.`,
  'scenario.courantRiviere.strong.title': 'Watch the school move upstream',
  'scenario.courantRiviere.strong.action':
    'Press the button again: the current becomes strong. Watch the danios move upstream, opposite the chevrons, and stay there.',
  'scenario.courantRiviere.strong.why': `A river fish swims facing the current to hold its place without being carried away: this is rheotaxis. With a strong current (${STRONG_CURRENT_CM} cm per second), the danios gain a little upstream and gather on that side of the tank (game approximation).`,
  'scenario.courantRiviere.food.title': 'Feed in the current',
  'scenario.courantRiviere.food.action':
    'With the current set to strong, “Feed” button or G key, upstream in the tank: watch the pellets drift downstream as they sink. A meal given earlier in the session already ticks this step.',
  'scenario.courantRiviere.food.why':
    'The current carries whatever floats or sinks: the pellets end their fall further downstream, where they settle. In a river, fish wait facing the current for what it brings them (game approximation for the drift).',
  'scenario.oeufsTriton.title': 'The newt eggs',
  'scenario.oeufsTriton.goal':
    'Understand what an amphibian needs to lay eggs: water at the right temperature, a well-fed pair and plants to hide its eggs in.',
  'scenario.oeufsTriton.conclusion':
    'The newt only lays eggs in water at the right temperature, when the pair is fit and well fed, and if it finds plants: the female hides each egg in a leaf, out of reach of the adults. No underwater plants, no eggs.',
  'scenario.oeufsTriton.test.title': 'Test the water',
  'scenario.oeufsTriton.test.action':
    'Note the water temperature on the dashboard, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.oeufsTriton.test.why': `The fire-bellied newt breeds in spring, when the water is between ${NEWT_SPAWN_LOW} and ${NEWT_SPAWN_HIGH} °C (Caudata Culture, Cynops orientalis care sheet). The paludarium water is already in that range.`,
  'scenario.oeufsTriton.feed.title': 'Feed the pair',
  'scenario.oeufsTriton.feed.action':
    'Click on the water right next to each swimming newt: one click per newt. The “Feed” button drops the food in the middle of the tank, often too far from them.',
  'scenario.oeufsTriton.feed.why':
    'A female only lays eggs if the pair is fit: healthy and well fed. The newt swims slowly and spends part of its time on the bank: the food has to fall close to it before it rots on the bottom (game approximation).',
  'scenario.oeufsTriton.egg.title': 'Find an egg in a leaf',
  'scenario.oeufsTriton.egg.action':
    'Let the tank run (speed ×4) and watch the leaves of the underwater plants: a small pale egg appears on one. Click again next to each newt once per game day.',
  'scenario.oeufsTriton.egg.why':
    'The female lays her eggs one by one on the plants and folds a leaf over each (Caudata Culture): hidden, the egg escapes the adults. In the game, an egg folded in a leaf is never eaten, and the pair lays at most one egg per half game day (game approximation).',
  'scenario.oeufsTriton.hatch.title': 'Watch the egg hatch',
  'scenario.oeufsTriton.hatch.action':
    'Let the tank run and keep an eye on the egg: when it hatches, it disappears from its leaf. Well fed, the pair lays again.',
  'scenario.oeufsTriton.hatch.why': `In the game, the egg hatches ${NEWT_HATCH_MINUTES} minutes of simulated time after it is laid; in the wild, it takes several days. The larva that comes out is not simulated (game approximation).`,
  'scenario.caniculeBassin.title': 'Heatwave at the pond',
  'scenario.caniculeBassin.goal':
    'Understand that a pond with neither heating nor cooling takes the summer heat, and that the koi there are fed in moderation.',
  'scenario.caniculeBassin.conclusion':
    'In summer, a pond takes the heat of the air: with neither heating nor cooling, the temperature is watched and the fish are fed in moderation. This game does not simulate dissolved oxygen: in a real pond, shade (floating plants, a shade sail) and aeration (pump, waterfall) also help the koi get through a heatwave.',
  'scenario.caniculeBassin.test.title': 'Measure the water',
  'scenario.caniculeBassin.test.action':
    'Note the season, the water temperature and the “Water too warm” alert, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.caniculeBassin.test.why': `A heatwave has just ended: the pond water is at ${HEATWAVE_START_WATER} °C, above the range where koi do best (${KOI_PREFERRED.min} to ${KOI_PREFERRED.max} °C, game approximation). The seasonal air is around ${MAX_POND_TEMPERATURE} °C. A pond has neither heating nor cooling.`,
  'scenario.caniculeBassin.ration.title': 'Reduce the ration',
  'scenario.caniculeBassin.ration.action':
    '“Feed” button or G key, a single click per game day at most: a small ration, not a handful.',
  'scenario.caniculeBassin.ration.why':
    'Warm water holds less oxygen, and a fish that is digesting uses more of it: in hot spells, keepers feed koi less and more often (common advice, game approximation). The game does not compute oxygen; it shows the other risk: what is not eaten rots on the bottom and turns into ammonia.',
  'scenario.caniculeBassin.cool.title': 'Watch the water cool down',
  'scenario.caniculeBassin.cool.action': `Let the tank run (speed ×4); follow the water temperature down to ${HEATWAVE_COOL} °C.`,
  'scenario.caniculeBassin.cool.why': `Once the heatwave is over, the water slowly returns to the seasonal air temperature (game approximation). The “Water too warm” alert goes away once the water is less than 3 °C warmer than the air; below ${HEATWAVE_COOL} °C, the water is back in the koi's preferred range.`,
  'scenario.caniculeBassin.heatwave.title': 'Get through the end of the heatwave',
  'scenario.caniculeBassin.heatwave.action': `Let the tank run (speed ×4), one click on “Feed” per day at most, until game day ${HEATWAVE_DAYS}; follow the NH₃/NH₄⁺ curve. This step is ticked only if the ration is still kept, on average, since the start.`,
  'scenario.caniculeBassin.heatwave.why':
    'With a small ration, nearly all eaten, the water stays healthy and the koi in good health. With a handful a day, uneaten food would make the ammonia rise (game approximation).',
};
