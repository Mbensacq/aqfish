import {
  CRAMPED_ADULT_CM,
  CRAMPED_ADVISED_WIDTH_CM,
  CRAMPED_COUNT,
  CRAMPED_EXTRA_LITERS,
  CRAMPED_FIRST_LITERS,
  CRAMPED_NEED_LITERS,
  CRAMPED_START_LITERS,
} from '../../sim/classroom-scenario-cramped-goldfish';
import {
  DIET_DAYS,
  DIET_PREY_MEALS,
  DIET_RELIEF_PERCENT,
  DIET_TARGET_PERCENT,
  DIET_THRESHOLD_PERCENT,
} from '../../sim/classroom-scenario-diet';
import {
  WHO_EATS_FISH_START,
  WHO_EATS_PREY_START,
  WHO_EATS_SPECIES,
} from '../../sim/classroom-scenario-who-eats-whom';
import {
  LONELY_SCHOOL_MIN_GROUP,
  LONELY_SCHOOL_START,
} from '../../sim/classroom-scenario-lonely-school';
import {
  NITRATE_PLANTS_START_NITRATE,
  NITRATE_PLANTS_START_PERCENT,
  NITRATE_PLANTS_TARGET_NITRATE,
  NITRATE_PLANTS_TARGET_PERCENT,
  NITRATE_PLANTS_TO_ADD,
  NITRATE_PLANTS_UPTAKE,
  NITRATE_PLANTS_WAIT_DAYS,
  NITRATE_PLANTS_WATCH_PERCENT,
} from '../../sim/classroom-scenario-nitrate-plants';
import {
  HARD_WATER_COUNT,
  HARD_WATER_GH,
  HARD_WATER_KH,
  HARD_WATER_RANGES,
  HARD_WATER_TAP_GH,
} from '../../sim/classroom-scenario-hard-water';
import {
  WEEKEND_FEEDER_DAYS,
  WEEKEND_FEEDER_MAX_RATIONS,
  WEEKEND_FEEDER_OVERDOSE_DAYS,
  WEEKEND_FEEDER_OVERDOSE_RATIONS,
  WEEKEND_FEEDER_RESERVE,
} from '../../sim/classroom-scenario-weekend-feeder';
import { FEEDER_CAPACITY } from '../../sim/auto-feeder';
import { CARBON_HALF_LIFE_HOURS } from '../../sim/classroom-scenario-carbon';
import {
  PH_DOSES_MAX_PER_DAY,
  PH_DOSES_START,
  PH_DOSES_TARGET,
  PH_DOSES_WAIT_HOURS,
} from '../../sim/classroom-scenario-ph-doses';
import {
  SHRIMP_CLUTCH_DAYS,
  SHRIMP_COLONY_PLANTS,
  SHRIMP_COLONY_START,
  SHRIMP_COLONY_TARGET,
} from '../../sim/classroom-scenario-shrimp-colony';
import {
  SLUDGE_START_AMMONIA,
  SLUDGE_START_SPONGE,
  SLUDGE_TAP_LOSS_PERCENT,
  SLUDGE_TARGET_AMMONIA,
} from '../../sim/classroom-scenario-sludge';
import { SCAVENGERS_ROT_SECONDS } from '../../sim/classroom-scenario-scavengers';
import {
  GRAZER_FRAGILE_GROWTH,
  GRAZER_LAMP_MIN_HOURS,
  GRAZER_START_PERCENT,
  GRAZER_TARGET_PERCENT,
  GRAZER_WAIT_DAYS,
  GRAZER_WATCH_PERCENT,
} from '../../sim/classroom-scenario-grazer';
import {
  TAP_RINSE_ALERT_PERCENT,
  TAP_RINSE_CLEAN_PERCENT,
  TAP_RINSE_KEPT_PERCENT,
  TAP_RINSE_LOSS_PERCENT,
  TAP_RINSE_START_PERCENT,
  TAP_RINSE_WAIT_DAYS,
} from '../../sim/classroom-scenario-tap-rinse';
import {
  LAMP_ALGAE_FRAGILE_GROWTH,
  LAMP_ALGAE_LAMP_MIN_HOURS,
  LAMP_ALGAE_MAX_HOURS,
  LAMP_ALGAE_MIN_HOURS,
  LAMP_ALGAE_START_HOURS,
  LAMP_ALGAE_START_NITRATE,
  LAMP_ALGAE_START_PERCENT,
  LAMP_ALGAE_TARGET_PERCENT,
  LAMP_ALGAE_WAIT_DAYS,
  LAMP_ALGAE_WATCH_PERCENT,
} from '../../sim/classroom-scenario-lamp-algae';
import {
  CLOWN_PREFERRED,
  REEF_ANEMONES_CHANGE_PERCENT,
  REEF_ANEMONES_GUESTS,
  REEF_ANEMONES_MAX_NITRATE,
  REEF_ANEMONES_START_NITRATE,
  REEF_ANEMONES_TEMPERATURE,
} from '../../sim/classroom-scenario-reef-anemones';
import {
  NIGHT_PACE_PERCENT,
  NIGHT_REST_HEALTH_PERCENT,
} from '../../sim/classroom-scenario-night-rest';
import {
  TRANSFER_ARRIVAL_PH,
  TRANSFER_ARRIVAL_TEMPERATURE,
  TRANSFER_PH_DOSES,
  TRANSFER_PH_GAP,
  TRANSFER_START_PH,
  TRANSFER_START_TEMPERATURE,
  TRANSFER_TEMPERATURE_GAP,
  TRANSFER_WATCH_DAYS,
} from '../../sim/classroom-scenario-transfer';
import {
  FLEE_MAX_SECONDS,
  FLEE_MIN_SECONDS,
  TAP_STRESS_COUNT,
  TAP_STRESS_WINDOW,
} from '../../sim/glass-tap';
import { MAX_CLUTCH, MIN_CLUTCH } from '../../sim/shrimp-colony';
import { PH_REGULATOR_DOSES_PER_DAY, PH_REGULATOR_STEP } from '../../sim/ph-regulator';
import { WATER_TEMPERATURES } from '../../sim/water';
import { SPECIES_PH } from '../../sim/water-ph';
import type { SCENARIO_PRODUCTS_FR } from './catalog-scenario-products-fr';

/**
 * Texts of the scenarios of the epic “Classroom: products and gestures” (v1.58, #1259, ADR 0214),
 * in English. Hints are in `catalog-scenario-hints-en.ts`.
 */
export const SCENARIO_PRODUCTS_EN: Readonly<Record<keyof typeof SCENARIO_PRODUCTS_FR, string>> = {
  'scenario.condition.carbonAbsent': 'Activated carbon: removed from the filter',
  'scenario.condition.phRegulatorDosesAtMost':
    'pH regulator: at least one dose given, at most {count}',
  'scenario.condition.glassTapStressAtMost': `Glass: at least one tap, never more than {count} in ${TAP_STRESS_WINDOW} seconds`,
  'scenario.charbonMedicament.title': 'The carbon that swallows the medication',
  'scenario.charbonMedicament.goal':
    'Understand why a treatment does not work with activated carbon in the filter, and remove it before treating.',
  'scenario.charbonMedicament.conclusion':
    'Activated carbon removes the medication from the water: a treatment given with it is useless. Remove it for the whole treatment, then treat to the end. Once the fish are cured, it can go back in to remove what is left of the medication (PubMed 18817004).',
  'scenario.charbonMedicament.spots.title': 'Spot the sick fish',
  'scenario.charbonMedicament.spots.action':
    'Let the tank run (speed ×4) and look closely at the fish: white spots appear.',
  'scenario.charbonMedicament.spots.why':
    'These are parasites (Ichthyophthirius), and they spread: treat early (Merck).',
  'scenario.charbonMedicament.dose.title': 'Try the medication',
  'scenario.charbonMedicament.dose.action':
    'Settings, Care and products: “Medication”, one dose; then read the dashboard alert.',
  'scenario.charbonMedicament.dose.why': `The filter holds activated carbon: it removes the medication from the water. With it, the dose loses half its strength every ${CARBON_HALF_LIFE_HOURS} game hours, instead of one day: the cure stops before it has worked (game approximation).`,
  'scenario.charbonMedicament.carbon.title': 'Remove the carbon',
  'scenario.charbonMedicament.carbon.action':
    'Settings, Care and products: click “Carbon” to take it out of the filter (the button is no longer pressed).',
  'scenario.charbonMedicament.carbon.why':
    'Activated carbon must come out for the whole treatment (docs/SOINS.md; with axolotls, a medication was removed from the water in 30 minutes by carbon filters, PubMed 18817004).',
  'scenario.charbonMedicament.treat.title': 'Treat for real',
  'scenario.charbonMedicament.treat.action':
    'Settings, Care and products: “Medication”, one dose; then another every two game days.',
  'scenario.charbonMedicament.treat.why':
    'Without carbon, the dose works for more than two game days. Product leaflet: one dose on days 1 and 3 (Sera).',
  'scenario.charbonMedicament.cured.title': 'See the fish cured',
  'scenario.charbonMedicament.cured.action':
    'Let the tank run (speed ×4), dosing the medication again: the spots shrink, then disappear.',
  'scenario.charbonMedicament.cured.why': `At ${WATER_TEMPERATURES.tropical} °C, treat at least five cycles of the parasite, one a day (aquariumscience.org, secondary source; Texas A&M). Stop too early, and the disease comes back.`,
  'scenario.phUneDose.title': 'pH, one dose at a time',
  'scenario.phUneDose.goal':
    'Correct a pH that is too high without shocking the fish: one dose of regulator, then wait before the next.',
  'scenario.phUneDose.conclusion':
    'A pH is corrected step by step: one dose, a wait, a measurement, then the next dose. The regulator does not replace regular water changes, which keep the pH stable.',
  'scenario.phUneDose.test.title': 'Measure the pH',
  'scenario.phUneDose.test.action':
    'Note the pH (pH gauge), then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.phUneDose.test.why': `The pH is ${PH_DOSES_START}, above the ideal range of neons (${SPECIES_PH.neon.ideal.min} to ${PH_DOSES_TARGET}, game approximation): always measure before correcting.`,
  'scenario.phUneDose.first.title': 'Give a single dose',
  'scenario.phUneDose.first.action': 'Settings, Care and products: “pH −”, once only.',
  'scenario.phUneDose.first.why': `One dose lowers the pH by ${PH_REGULATOR_STEP}, no more: a sudden pH change harms the fish (game approximation).`,
  'scenario.phUneDose.second.title': 'Wait, then the second dose',
  'scenario.phUneDose.second.action': `Let the tank run (speed ×4) for ${PH_DOSES_WAIT_HOURS} game hours, then “pH −” again, down to ${PH_DOSES_TARGET}.`,
  'scenario.phUneDose.second.why': `The regulator refuses a new dose for ${PH_DOSES_WAIT_HOURS} game hours: at most ${PH_REGULATOR_DOSES_PER_DAY} doses a day, that is ${PH_DOSES_MAX_PER_DAY} of pH (game approximation).`,
  'scenario.phUneDose.check.title': 'Check: two doses were enough',
  'scenario.phUneDose.check.action': `Read the pH gauge: at ${PH_DOSES_TARGET}, it is green, with no extra dose.`,
  'scenario.phUneDose.check.why':
    'Two small, spaced doses corrected the pH without a jolt. A dose in the wrong direction (“pH +”) would have called for more.',
  'scenario.vitreTapotee.title': 'Do not tap on the glass',
  'scenario.vitreTapotee.goal':
    'Watch the fish without disturbing them: understand that a knock on the glass frightens them, and that repeated knocks stress them.',
  'scenario.vitreTapotee.conclusion':
    'An aquarium is watched, not touched: a knock on the glass frightens the fish, repeated knocks stress and weaken them. To see them up close, come near slowly and wait for them to come.',
  'scenario.vitreTapotee.observe.title': 'Watch the shoal at feeding time',
  'scenario.vitreTapotee.observe.action':
    '“Feed” button, once: watch the neons rise to eat, then swim together, unhurried.',
  'scenario.vitreTapotee.observe.why':
    'A relaxed shoal swims grouped, at a calm pace: that is the behaviour to remember before any gesture (game approximation).',
  'scenario.vitreTapotee.tap.title': 'A single tap, to see',
  'scenario.vitreTapotee.tap.action':
    '“Front” view, then a single click on the glass, below the water surface, near the shoal: watch the neons.',
  'scenario.vitreTapotee.tap.why': `Nearby fish startle and flee the glass for ${FLEE_MIN_SECONDS} to ${FLEE_MAX_SECONDS} seconds; shy neons more than curious gouramis (game approximation).`,
  'scenario.vitreTapotee.calm.title': 'Leave the shoal in peace',
  'scenario.vitreTapotee.calm.action':
    'Do not touch the glass again and let the tank run (speed ×4): the step ticks after one game day.',
  'scenario.vitreTapotee.calm.why':
    'The flight is short: the shoal resumes swimming on its own. A fish left in peace needs nothing else.',
  'scenario.vitreTapotee.health.title': 'Check: health spared',
  'scenario.vitreTapotee.health.action': 'Look at “Health” below the tank: it has not dropped.',
  'scenario.vitreTapotee.health.why': `More than ${TAP_STRESS_COUNT} taps in ${TAP_STRESS_WINDOW} seconds stress the fish: their health drops as long as the knocks go on (game approximation).`,
  'scenario.condition.shrimpCountAtLeast': 'Colony shrimp: at least {count}',
  'scenario.condition.sludgeAtMost': 'Pellets settled on the bottom: at most {count}',
  'scenario.colonieCrevettes.title': 'The cherry shrimp colony',
  'scenario.colonieCrevettes.goal':
    'Understand what a cherry shrimp colony needs to settle in: plants, food, and patience.',
  'scenario.colonieCrevettes.conclusion':
    'A cherry shrimp colony settles in on its own given plants, one meal a day and good water: the females breed clutch after clutch, and the space in the tank sets the limit.',
  'scenario.colonieCrevettes.shelter.title': 'Plant some shelter',
  'scenario.colonieCrevettes.shelter.action': `Settings, Decor: “Edit decor”, then place at least ${SHRIMP_COLONY_PLANTS} plants.`,
  'scenario.colonieCrevettes.shelter.why':
    'Shrimp graze the thin film that covers the leaves, and the tiny young hide in the foliage: in a tank with fish, that is what saves them (shelter for the young, game approximation).',
  'scenario.colonieCrevettes.feed.title': 'Feed the shrimp',
  'scenario.colonieCrevettes.feed.action':
    '“Feed” button or G key: the shrimp come and pick at the pellets on the bottom.',
  'scenario.colonieCrevettes.feed.why':
    'A hungry female does not breed: she must have eaten shortly before the end of the clutch (game approximation).',
  'scenario.colonieCrevettes.hatch.title': 'Wait for the first clutch',
  'scenario.colonieCrevettes.hatch.action': `Let the tank run (speed ×4): at the end of the game day, count the shrimp, there are more than ${SHRIMP_COLONY_START}.`,
  'scenario.colonieCrevettes.hatch.why': `Every clutch, that is ${SHRIMP_CLUTCH_DAYS} game day, each adult female, fed, healthy and in good water hatches ${MIN_CLUTCH} to ${MAX_CLUTCH} young, small pale shrimp on the bottom. In reality, a female carries her eggs for about a month, and a clutch counts 20 to 30 young (game approximation).`,
  'scenario.colonieCrevettes.count.title': `See the colony reach ${SHRIMP_COLONY_TARGET} shrimp`,
  'scenario.colonieCrevettes.count.action': `Feed once per game day and let it run: the colony grows clutch after clutch, up to at least ${SHRIMP_COLONY_TARGET} shrimp.`,
  'scenario.colonieCrevettes.count.why':
    'Without food, no female breeds and the colony stalls; fed every day, they breed at every clutch. The space in the tank ends up limiting the colony: it regulates itself (game approximation).',
  'scenario.bacBouche.title': 'The clogging tank, saved by the siphon',
  'scenario.bacBouche.goal':
    'Learn the order of the two maintenance gestures: siphon the bottom first, then rinse the filter sponge in the water removed.',
  'scenario.bacBouche.conclusion':
    'Siphon first, sponge second: the siphon removes the deposits before they rot and provides the tank water to rinse the sponge in without killing its bacteria. In this order, the filter quickly brings the ammonia back down.',
  'scenario.bacBouche.test.title': 'Measure the water',
  'scenario.bacBouche.test.action':
    'Read the NH₃/NH₄⁺ gauge, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.bacBouche.test.why': `Pellets have settled on the bottom and the filter sponge is ${Math.round(SLUDGE_START_SPONGE * 100)}% clogged (“Clogged filter” alert): ammonia is close to ${SLUDGE_START_AMMONIA} mg/L, the gauge's “watch” threshold. Measure before acting, to see the effect of the gestures afterwards.`,
  'scenario.bacBouche.siphon.title': 'Siphon the bottom first',
  'scenario.bacBouche.siphon.action':
    '“Maintenance” at the bottom, then “Look after the tank”; at the “The siphon” step, sweep the hose over the pellets on the bottom down to the last one.',
  'scenario.bacBouche.siphon.why':
    'A pellet lying on the bottom rots in half a game minute: all its nitrogen goes into the water as ammonia (game approximation). The siphon sucks it up first, and the water it removes fills the bucket the sponge will be rinsed in: that is why it comes first.',
  'scenario.bacBouche.rinse.title': 'Rinse the sponge in the siphoned water',
  'scenario.bacBouche.rinse.action':
    'Still in “Look after the tank”: at the “The filter” step, rinse the sponge in the tank water.',
  'scenario.bacBouche.rinse.why': `The rinsed sponge lets water through to its bacteria again. Rinse it in the water removed by the siphon, never under the tap: chlorine is a disinfectant that also kills the filter bacteria. In the game, a tap rinse kills ${SLUDGE_TAP_LOSS_PERCENT}% of them (game approximation).`,
  'scenario.bacBouche.check.title': 'Check: ammonia comes down',
  'scenario.bacBouche.check.action': `Let the tank run (speed ×4), a small ration per game day; follow the NH₃/NH₄⁺ curve down to ${SLUDGE_TARGET_AMMONIA} mg/L or less.`,
  'scenario.bacBouche.check.why':
    'No more rotting deposits, a clean sponge with intact bacteria: the filter removes ammonia faster than it arrives. With a sponge rinsed under the tap, the weakened filter does not get there within the session. Observation threshold: game approximation.',
  'scenario.condition.scavengersAtLeast':
    'Bottom cleaners (cherry shrimp, nerite snails): at least {count}',
  'scenario.nettoyeursFond.title': 'The bottom cleaners',
  'scenario.nettoyeursFond.goal':
    'See what bottom cleaners, cherry shrimp and nerite snails, do: they eat the leftovers that fall, without replacing the siphon or the right ration.',
  'scenario.nettoyeursFond.conclusion':
    'Cherry shrimp and nerite snails eat the leftovers on the bottom before they rot, one pellet per meal. They help keep the bottom clean, but the right ration remains the first gesture, and the siphon the second.',
  'scenario.nettoyeursFond.look.title': 'Notice the leftovers',
  'scenario.nettoyeursFond.look.action':
    'Turn the view to look at the bottom: pellets are lying there. Then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.nettoyeursFond.look.why': `Too much food was given: the neons only go for pellets that float or sink, and those that reach the bottom stay there. A pellet lying on the bottom rots in ${SCAVENGERS_ROT_SECONDS} game seconds and its nitrogen goes into the water as ammonia (game approximation). Observe before acting.`,
  'scenario.nettoyeursFond.add.title': 'Add a bottom cleaner',
  'scenario.nettoyeursFond.add.action':
    'Settings, Population: add a cherry shrimp or a nerite snail, two species of this tank.',
  'scenario.nettoyeursFond.add.why':
    'Cherry shrimp and nerite snails walk on the ground and eat fallen pellets wherever they are, without swimming after them: they are scavengers. What they eat does not rot and gives off half as much ammonia (game approximation).',
  'scenario.nettoyeursFond.feed.title': 'Give a small ration again',
  'scenario.nettoyeursFond.feed.action': '“Feed” button or the G key, a single click.',
  'scenario.nettoyeursFond.feed.why':
    'A small ration: the neons eat what floats, the cleaner what falls. Once full, a cleaner eats nothing more until it is hungry again: it does not clear the bottom of a big ration (game approximation).',
  'scenario.nettoyeursFond.check.title': 'Check: the bottom is clean',
  'scenario.nettoyeursFond.check.action':
    'Watch the cleaner pick at the bottom; the step ticks when no pellet is left there.',
  'scenario.nettoyeursFond.check.why': `The cleaner eats a fallen pellet when it is hungry; the ones it leaves rot in ${SCAVENGERS_ROT_SECONDS} game seconds. It helps, but even a colony replaces neither the small ration nor the siphon: a cleaner eats a single pellet per meal (game approximation).`,
  'scenario.condition.anemoneGuestsAtLeast': 'Anemone guests (clownfish): at least {count}',
  'scenario.recifAnemones.title': 'The reef and its anemones',
  'scenario.recifAnemones.goal':
    'See what the reef anemones are for: a shelter for clownfish, which you settle in while keeping the water clean.',
  'scenario.recifAnemones.conclusion':
    'Anemones are the shelter of clownfish, which hardly stray from them. Animals are added to a reef only with measured water within range, and fed with restraint so that it stays there. In this game, anemones are part of the scenery: you cannot add any.',
  'scenario.recifAnemones.test.title': 'Measure the reef water',
  'scenario.recifAnemones.test.action':
    'Spot the two anemones on the sand, note the nitrates (NO₃⁻ gauge) and the temperature, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.recifAnemones.test.why': `Anemones are attached animals, cousins of corals: they stay in place and catch their food with their tentacles. A reef needs stable water: ${REEF_ANEMONES_TEMPERATURE} °C here, and low nitrates. They are at ${REEF_ANEMONES_START_NITRATE} mg/L: measure before adding an animal.`,
  'scenario.recifAnemones.water.title': 'Bring the water back in range',
  'scenario.recifAnemones.water.action': `Settings, Water and equipment: “Change the water”, then check the NO₃⁻ gauge: below ${REEF_ANEMONES_MAX_NITRATE} mg/L.`,
  'scenario.recifAnemones.water.why': `Above ${REEF_ANEMONES_MAX_NITRATE} mg/L, the nitrate gauge is “to watch”. The filter does not remove them; a water change replaces ${REEF_ANEMONES_CHANGE_PERCENT} % of the water and removes as much of them. Observation threshold: game approximation.`,
  'scenario.recifAnemones.guests.title': 'Settle a pair of clownfish',
  'scenario.recifAnemones.guests.action': `Settings, Population: add ${REEF_ANEMONES_GUESTS} clownfish, then watch where they go.`,
  'scenario.recifAnemones.guests.why': `The clownfish lives in an anemone: it stays close to its tentacles and hides there at the slightest danger. The other reef fish do not attach to it. In this game, clownfish share out the anemones four at a time; they are comfortable between ${CLOWN_PREFERRED.min} and ${CLOWN_PREFERRED.max} °C (game approximation).`,
  'scenario.recifAnemones.feed.title': 'Feed without excess',
  'scenario.recifAnemones.feed.action': '“Feed” button or the G key, a single click.',
  'scenario.recifAnemones.feed.why':
    'Two more fish means more waste: what is not eaten rots and becomes ammonia, then nitrates. A small ration, almost all eaten, keeps the water clean (game approximation).',
  'scenario.condition.nightRestObserved':
    'Night rest of day fish: at least {rest} %, health at least {health} %',
  'scenario.nuitRepos.title': 'At night, the tank sleeps',
  'scenario.nuitRepos.goal':
    'Learn to recognise the night rest of fish (slow swimming, close to the bottom) before believing in a disease.',
  'scenario.nuitRepos.conclusion':
    'At night, day fish rest: they swim slowly, close to the bottom, and set off again in the morning. Before treating, compare with the daytime and look at the card: stable health and no sign of disease means sleep, not a disease.',
  'scenario.nuitRepos.test.title': 'Check that all is well',
  'scenario.nuitRepos.test.action':
    'Watch the neons swim and the health gauge of the dashboard, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.nuitRepos.test.why':
    'Before nightfall, note how the tank does by day: water within range and fish in good health. It is the point of comparison for what follows.',
  'scenario.nuitRepos.feed.title': 'Feed before nightfall',
  'scenario.nuitRepos.feed.action':
    '“Feed” button or the G key, a single click, while it is daytime.',
  'scenario.nuitRepos.feed.why':
    'Neons eat by day, when they see their food. What falls at night stays at the bottom and rots: feed before the evening, in small amounts (game approximation).',
  'scenario.nuitRepos.dusk.title': 'Watch the evening fall',
  'scenario.nuitRepos.dusk.action':
    'Let the day move on to the evening and watch the neons: they swim more slowly and go down.',
  'scenario.nuitRepos.dusk.why': `Neons are day fish: when the light fades, they slow down and move closer to the bottom. Corydoras, on the other hand, are active at dusk and at night. In the dead of night, a neon swims at only ${NIGHT_PACE_PERCENT} % of its daytime speed (game approximation).`,
  'scenario.nuitRepos.night.title': 'Open the card of a sleeping neon',
  'scenario.nuitRepos.night.action':
    'In the dead of night, hover over a neon resting near the bottom (or touch it): its label opens its card, which shows its health. Do not treat the tank.',
  'scenario.nuitRepos.night.why': `A sleeping fish is not sick: its health stays above ${NIGHT_REST_HEALTH_PERCENT} %, with no white spot and no damaged fin. A treatment without a patient is useless; in this game, it is refused anyway (game approximation).`,
  'scenario.condition.transferAcclimated':
    '{species} still in the starting tank, water within {temperature} °C and {ph} pH of a transfer tank',
  'scenario.bacTransfert.title': 'A transfer tank for the new purchase',
  'scenario.bacTransfert.goal':
    'Learn to move an animal from one water to another without shock: compare the two waters and bring them closer before the transfer, not after.',
  'scenario.bacTransfert.conclusion':
    'The platy changed water without shock: we compared the two waters, brought the starting water closer to the arrival water, and only then made the transfer. An animal tipped at once into a different water is stressed, and a stressed fish falls ill more easily.',
  'scenario.bacTransfert.compare.title': 'Compare the two waters',
  'scenario.bacTransfert.compare.action':
    'Settings, Tank and setting: “Quarantine” to set up the transfer tank. Then “Maintenance” at the bottom: “Done” on “Water test” for the shop tank.',
  'scenario.bacTransfert.compare.why': `The shop tank is at ${TRANSFER_START_TEMPERATURE} °C and pH ${TRANSFER_START_PH}; the transfer tank, filled with fresh water, is at ${TRANSFER_ARRIVAL_TEMPERATURE} °C and pH ${TRANSFER_ARRIVAL_PH}. A fish tipped at once from one water into the other suffers a shock: first find out the gap.`,
  'scenario.bacTransfert.match.title': 'Bring the starting water closer',
  'scenario.bacTransfert.match.action': `With the platy still in the shop tank: set the heater to ${TRANSFER_ARRIVAL_TEMPERATURE} °C (Settings, Water and equipment), then add ${TRANSFER_PH_DOSES} spaced doses of “pH −” (Settings, Care and products). The step is ticked when the gap is under ${TRANSFER_TEMPERATURE_GAP} °C and ${TRANSFER_PH_GAP} pH.`,
  'scenario.bacTransfert.match.why':
    'In real life, the arrival water is mixed little by little into the water of the bag so the fish gets used to it. Here, the transfer tank does not change: we gently bring the starting water towards its water (game approximation).',
  'scenario.bacTransfert.transfer.title': 'Transfer the platy',
  'scenario.bacTransfert.transfer.action':
    'Settings, Tank and setting: “Move with the net” the platy to “Quarantine”, the transfer tank.',
  'scenario.bacTransfert.transfer.why':
    'The two waters are now close: the platy changes tank without a shock of temperature or pH.',
  'scenario.bacTransfert.watch.title': 'Watch the platy',
  'scenario.bacTransfert.watch.action': `Let it run (speed ×4) and watch the platy in its new tank: swimming, appetite, fins. Feed the neons left at the shop with one click. The step is ticked after ${TRANSFER_WATCH_DAYS} game day in the transfer tank.`,
  'scenario.bacTransfert.watch.why':
    'A fish stressed by a transfer hides, breathes fast, clamps its fins or refuses to eat. None of that here: the acclimation was done before the transfer.',
  'scenario.condition.grazerBalance':
    'At least {grazers} algae grazer, glass covered at most {coverage}%, fragile plant grown by at least {growth} voxels',
  'scenario.brouteurPlante.title': 'The grazer and the fragile plant',
  'scenario.brouteurPlante.goal':
    'Deal with algae using a grazer, without harming a plant that needs a lot of light: compare this gesture with the one that cuts the light.',
  'scenario.brouteurPlante.conclusion':
    'The grazer dealt with the algae and the fragile plant kept growing. Cutting the light would have left the algae in place and stopped the ludwigia: we choose the gesture that solves the problem without creating another one.',
  'scenario.brouteurPlante.measure.title': 'Note the algae',
  'scenario.brouteurPlante.measure.action':
    'Turn around the tank: count the green spots on the glass and find the ludwigia among the plants. Then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.brouteurPlante.measure.why': `The glass is covered in algae at ${GRAZER_START_PERCENT}%, above the “bloom” alert (${GRAZER_WATCH_PERCENT}%). Nitrates are low and the lamp is at its normal setting: the algae no longer grow back, but those already there stay. We take notes before acting.`,
  'scenario.brouteurPlante.add.title': 'Add an algae grazer',
  'scenario.brouteurPlante.add.action':
    'Settings, Population: add a nerite snail, an otocinclus, a bristlenose pleco or a cherry shrimp. Do not touch the lighting.',
  'scenario.brouteurPlante.add.why': `These animals rasp the algae off the glass and the decor when they are hungry. Cutting the light looks simpler, but the ludwigia needs a lot of light: at ${GRAZER_LAMP_MIN_HOURS} h a day, it stops growing, and the algae already there do not leave either (game approximation).`,
  'scenario.brouteurPlante.wait.title': 'Let it graze',
  'scenario.brouteurPlante.wait.action': `Let the tank run (speed ×4) for ${GRAZER_WAIT_DAYS} game day, a small ration a day; watch the grazer on the glass.`,
  'scenario.brouteurPlante.wait.why':
    'A grazer eats in small bites, spread over the spots it can reach: the algae recede little by little, not all at once as under the scraper. The plants keep growing in the light.',
  'scenario.brouteurPlante.check.title': 'Check the algae and the plant',
  'scenario.brouteurPlante.check.action': `The step is ticked when the glass is covered at most ${GRAZER_TARGET_PERCENT}% and the ludwigia has grown by ${GRAZER_FRAGILE_GROWTH} voxels.`,
  'scenario.brouteurPlante.check.why':
    'The grazer made the algae recede without touching the ludwigia: in this game, algae grazers eat no plant. The cherry shrimp and the otocinclus leave the hard spots, few enough to clear the alert (game approximation).',
  'scenario.condition.spongeRinsedGently':
    'Sponge clogged at most {dirt}%, filter bacteria at least {maturity}%',
  'scenario.filtreRobinet.title': 'The filter you never rinse under the tap',
  'scenario.filtreRobinet.goal':
    'Rinse a clogged filter sponge without killing its bacteria: understand why it is rinsed in tank water and never under the tap.',
  'scenario.filtreRobinet.conclusion':
    'The sponge is clean and the filter kept its bacteria. Rinse it regularly, in water taken from the tank, never under the tap: a clean sponge without bacteria no longer filters ammonia.',
  'scenario.filtreRobinet.read.title': 'Read how clogged it is',
  'scenario.filtreRobinet.read.action':
    'Read the “Clogged filter” alert on the dashboard. Then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.filtreRobinet.read.why': `The filter sponge is ${TAP_RINSE_START_PERCENT}% clogged, above the alert (${TAP_RINSE_ALERT_PERCENT}%): water flows through it poorly. It also hosts the bacteria that turn the fish's ammonia into something else: this is the biological filter (UF/IFAS).`,
  'scenario.filtreRobinet.rinse.title': 'Rinse the sponge in tank water',
  'scenario.filtreRobinet.rinse.action':
    '“Maintenance” at the bottom, then “Look after the tank”: at the “The filter” step, rinse the sponge “In tank water”.',
  'scenario.filtreRobinet.rinse.why': `Water taken from the tank with a bucket cleans the sponge without touching its bacteria. The chlorine in tap water kills some of them: in the game, half (${TAP_RINSE_LOSS_PERCENT}%), and the filter takes weeks to repopulate (game approximation).`,
  'scenario.filtreRobinet.wait.title': 'Let it run',
  'scenario.filtreRobinet.wait.action': `Let the tank run (speed ×4) for ${TAP_RINSE_WAIT_DAYS} game day, a small ration a day.`,
  'scenario.filtreRobinet.wait.why':
    'The clean sponge lets water reach its bacteria again: the filter works at full strength. It clogs again little by little, with food and fish waste.',
  'scenario.filtreRobinet.check.title': 'Check the sponge and the bacteria',
  'scenario.filtreRobinet.check.action': `The step is ticked when the sponge is clogged at most ${TAP_RINSE_CLEAN_PERCENT}% and the filter bacteria are at least ${TAP_RINSE_KEPT_PERCENT}% (“Look after the tank”, “The filter” step).`,
  'scenario.filtreRobinet.check.why':
    'The dirt is gone and the bacteria stayed: the filter keeps turning ammonia into something else. Rinsed under the tap, the sponge would be just as clean, but the weakened filter would let ammonia rise in the following days.',
  'scenario.condition.lightingBalance':
    'Lighting between {min} and {max} h a day, glass covered at most {coverage}%, fragile plant grown by at least {growth} voxels',
  'scenario.lampeAlgues.title': 'The lamp and the algae',
  'scenario.lampeAlgues.goal':
    'Find a lighting time that calms the algae without starving a plant that needs a lot of light.',
  'scenario.lampeAlgues.conclusion': `With ${LAMP_ALGAE_MIN_HOURS} to ${LAMP_ALGAE_MAX_HOURS} h of light a day, the algae stop growing and the demanding plant keeps growing. Look for the time that suits the whole tank: switching the lamp off calms the algae, but starves the plants.`,
  'scenario.lampeAlgues.measure.title': 'Record the algae',
  'scenario.lampeAlgues.measure.action':
    'Walk around the tank: count the green spots on the glass and find the ludwigia. Then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.lampeAlgues.measure.why': `The lamp stays on ${LAMP_ALGAE_START_HOURS} h a day and the glass is covered with algae at ${LAMP_ALGAE_START_PERCENT}%, above the “bloom” alert (${LAMP_ALGAE_WATCH_PERCENT}%). Nitrates are low (${LAMP_ALGAE_START_NITRATE} mg/L): light is the cause (game approximation).`,
  'scenario.lampeAlgues.light.title': 'Set the lighting time',
  'scenario.lampeAlgues.light.action': `Settings, Water and equipment: “Lighting” between ${LAMP_ALGAE_MIN_HOURS} and ${LAMP_ALGAE_MAX_HOURS} h a day. Do not switch the lamp off.`,
  'scenario.lampeAlgues.light.why': `Beyond ${LAMP_ALGAE_MAX_HOURS} h, the algae feed on the extra light. But the ludwigia needs a lot of light: under ${LAMP_ALGAE_MIN_HOURS} h it grows less, and at ${LAMP_ALGAE_LAMP_MIN_HOURS} h it stops growing at all (game approximation).`,
  'scenario.lampeAlgues.scrape.title': 'Scrape the glass',
  'scenario.lampeAlgues.scrape.action': `Bottom bar: “Scraper”, then click the algae spots until the glass is covered at most ${LAMP_ALGAE_TARGET_PERCENT}%.`,
  'scenario.lampeAlgues.scrape.why':
    'Less light stops the algae from growing, but does not remove those already there: the scraper does.',
  'scenario.lampeAlgues.wait.title': 'Let a day go by',
  'scenario.lampeAlgues.wait.action': `Let the tank run (speed ×4) for ${LAMP_ALGAE_WAIT_DAYS} game day, a small ration a day; watch the lamp switch on and off.`,
  'scenario.lampeAlgues.wait.why':
    'The lamp switches on every day at the same time, for the set duration. With fewer hours of light, the glass stays clean; the plants still get enough light to grow.',
  'scenario.lampeAlgues.check.title': 'Check the algae and the plant',
  'scenario.lampeAlgues.check.action': `The step is ticked when the lighting is between ${LAMP_ALGAE_MIN_HOURS} and ${LAMP_ALGAE_MAX_HOURS} h, the glass covered at most ${LAMP_ALGAE_TARGET_PERCENT}% and the ludwigia has grown by ${LAMP_ALGAE_FRAGILE_GROWTH} voxels.`,
  'scenario.lampeAlgues.check.why':
    'The algae did not grow back and the ludwigia kept growing: the lighting time suits both. With the lamp off, the algae would also have stopped growing, but so would the plant.',
  'scenario.condition.feederRationsAtMost':
    'Feeder in place, at most {rations} rations a day, at least {stock} rations in store',
  'scenario.distributeurWeekEnd.title': 'The feeder for the weekend',
  'scenario.distributeurWeekEnd.goal':
    'Set the automatic feeder for three days away: one or two small rations a day, no more.',
  'scenario.distributeurWeekEnd.conclusion':
    'One or two small rations a day are enough for a weekend: the store lasts, and the water gets no leftovers to rot. When you come back, refill the feeder and test the water.',
  'scenario.distributeurWeekEnd.feeder.title': 'Install the feeder',
  'scenario.distributeurWeekEnd.feeder.action':
    '“Maintenance” at the bottom, then “Install a feeder”: it is installed full, on the edge of the tank.',
  'scenario.distributeurWeekEnd.feeder.why': `Three days away: a long weekend. A healthy adult tropical fish can go a few days without food (Aquarium Co-Op, Petco); the feeder still gives it small rations. When full, it holds ${FEEDER_CAPACITY} rations (game approximation).`,
  'scenario.distributeurWeekEnd.rations.title': 'Set one or two rations a day',
  'scenario.distributeurWeekEnd.rations.action': `On the feeder, “Per day”: 1 or ${WEEKEND_FEEDER_MAX_RATIONS} rations. Not ${WEEKEND_FEEDER_OVERDOSE_RATIONS}.`,
  'scenario.distributeurWeekEnd.rations.why': `Each ration drops a pinch of pellets. At ${WEEKEND_FEEDER_OVERDOSE_RATIONS} rations a day, the store runs out in ${WEEKEND_FEEDER_OVERDOSE_DAYS} days, and the pellets nobody eats fall to the floor and rot into ammonia (game approximation).`,
  'scenario.distributeurWeekEnd.away.title': 'Go away for three days',
  'scenario.distributeurWeekEnd.away.action': `Let the tank run (speed ×4) without feeding by hand: the step is ticked after ${WEEKEND_FEEDER_DAYS} game days.`,
  'scenario.distributeurWeekEnd.away.why':
    'The feeder drops its rations at the set hours, with nobody to press “Feed”: its store goes down by one ration each time.',
  'scenario.distributeurWeekEnd.check.title': 'Check the feeder when you come back',
  'scenario.distributeurWeekEnd.check.action': `The step is ticked when the feeder is set to at most ${WEEKEND_FEEDER_MAX_RATIONS} rations a day and still holds at least ${WEEKEND_FEEDER_RESERVE} rations (“Maintenance”).`,
  'scenario.distributeurWeekEnd.check.why': `Two rations a day for ${WEEKEND_FEEDER_DAYS} days leave at least half of the store: enough to last if you come back late. At ${WEEKEND_FEEDER_OVERDOSE_RATIONS} rations a day, almost none would be left, and the leftovers would have rotted on the floor.`,
  'scenario.condition.hardnessCompatibleSpecies':
    'At least {count} animals, all within the hardness range of their sheet',
  'scenario.eauDure.title': 'Hard water and soft-water fish',
  'scenario.eauDure.goal':
    'Read the water hardness before buying, and choose fish that live well in this water instead of correcting it.',
  'scenario.eauDure.conclusion':
    'Read the water before buying: in hard water, choose hard-water fish such as platies instead of correcting the water. Neons and corydoras will wait for a soft-water tank.',
  'scenario.eauDure.test.title': 'Measure the hardness',
  'scenario.eauDure.test.action':
    '“Pharmacy”, Water tests: “Hardness” kit (GH and KH); then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.eauDure.test.why': `This water comes from a limestone tap: GH ${HARD_WATER_GH} °dGH, KH ${HARD_WATER_KH} °dKH, much harder than the usual tap water of the game, at GH ${HARD_WATER_TAP_GH} (game approximation). GH counts dissolved calcium and magnesium, KH the carbonates; 1 degree is 17.8 mg/L of calcium carbonate.`,
  'scenario.eauDure.choose.title': 'Read the sheets and choose the species',
  'scenario.eauDure.choose.action': `“Wiki” button: compare the “Hardness (GH)” line of the neon, the corydoras and the platy with the measurement, then add ${HARD_WATER_COUNT} fish of the species whose range covers ${HARD_WATER_GH} °dGH.`,
  'scenario.eauDure.choose.why': `The neon (${HARD_WATER_RANGES.neon.min} to ${HARD_WATER_RANGES.neon.max} °dGH) and the corydoras (${HARD_WATER_RANGES.corydora.min} to ${HARD_WATER_RANGES.corydora.max} °dGH) come from soft waters (Seriously Fish); the platy (${HARD_WATER_RANGES.platy.min} to ${HARD_WATER_RANGES.platy.max} °dGH, game approximation) lives well in hard water. Softening the tank water would need reverse-osmosis water at every water change.`,
  'scenario.eauDure.wait.title': 'Let the fish settle in',
  'scenario.eauDure.wait.action':
    'Let the tank run (speed ×4): the step is ticked after one game day. Do not add other species.',
  'scenario.eauDure.wait.why':
    'A fish chosen for the water does not need the water to be changed: the hardness of this tank stays stable from one day to the next.',
  'scenario.eauDure.check.title': 'Check that the whole tank fits',
  'scenario.eauDure.check.action': `The step is ticked when the tank holds at least ${HARD_WATER_COUNT} animals and none is outside its hardness range.`,
  'scenario.eauDure.check.why':
    'A single soft-water fish in hard water is enough to make the tank a poor choice: check every species, not only the last one bought.',
  'scenario.condition.nitrateAlgaeAtMost':
    'Nitrates at most {nitrate} mg/L and glass covered with algae at most {coverage}%, at the same time',
  'scenario.plantesBoiventNitrates.title': 'The plants that drink nitrates',
  'scenario.plantesBoiventNitrates.goal':
    'Choose plants that take nitrogen from the water before the algae do, and watch nitrates drop without the algae spreading.',
  'scenario.plantesBoiventNitrates.conclusion':
    'Hungry plants, floating ones above all, take nitrogen before the algae: nitrates drop and the algae stop spreading. Slow plants are not enough, and no plant fully replaces water changes.',
  'scenario.plantesBoiventNitrates.measure.title': 'Measure the nitrates',
  'scenario.plantesBoiventNitrates.measure.action':
    'Note the nitrates (NO₃⁻ gauge) and spot the green patches on the glass; then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.plantesBoiventNitrates.measure.why': `Nitrates are at ${NITRATE_PLANTS_START_NITRATE} mg/L: above ${NITRATE_PLANTS_TARGET_NITRATE} mg/L, they feed the algae, already covering ${NITRATE_PLANTS_START_PERCENT} % of the glass (game approximation). The filter does not remove nitrates; plants and water changes do.`,
  'scenario.plantesBoiventNitrates.plant.title': 'Plant hungry plants',
  'scenario.plantesBoiventNitrates.plant.action': `Settings, Decor: “Edit decor”, then place at least ${NITRATE_PLANTS_TO_ADD} plants. Choose the “Floating salvinia”: it drinks the most.`,
  'scenario.plantesBoiventNitrates.plant.why': `Not all plants drink as much: a cover of floating salvinia takes ${NITRATE_PLANTS_UPTAKE.flottante} mg of nitrogen per m² per day, a fast stem plant such as egeria ${NITRATE_PLANTS_UPTAKE.rapide} (Reddy and De Busk 1985), a slow tuft much less (${NITRATE_PLANTS_UPTAKE.lente}, game approximation).`,
  'scenario.plantesBoiventNitrates.wait.title': 'Let the plants drink',
  'scenario.plantesBoiventNitrates.wait.action': `Let the tank run (speed ×4) for at least ${NITRATE_PLANTS_WAIT_DAYS} game days, a small ration a day; follow the NO₃⁻ curve.`,
  'scenario.plantesBoiventNitrates.wait.why':
    'Fast and floating plants take nitrogen as soon as it arrives, before the algae: these grow less, even before the nitrates have dropped (Walstad method).',
  'scenario.plantesBoiventNitrates.check.title': 'Check the nitrates and the algae',
  'scenario.plantesBoiventNitrates.check.action': `The step is ticked when nitrates are at most ${NITRATE_PLANTS_TARGET_NITRATE} mg/L and the glass is at most ${NITRATE_PLANTS_TARGET_PERCENT} % covered, at the same time.`,
  'scenario.plantesBoiventNitrates.check.why': `Below ${NITRATE_PLANTS_TARGET_NITRATE} mg/L, nitrates no longer feed the algae: they stop spreading. With slow tufts only, nitrates keep rising and the algae go past the “bloom” alert (${NITRATE_PLANTS_WATCH_PERCENT} %).`,
  'scenario.condition.schoolComplete':
    'Group species: each at the minimum group of its sheet, at least {count} in the tank',
  'scenario.bancSeul.title': 'The lonely school',
  'scenario.bancSeul.goal':
    'Read on the sheet how many fish make a school, and complete the group instead of adding another species.',
  'scenario.bancSeul.conclusion':
    'A schooling fish does not live alone: read the minimum group on the sheet before buying, and complete the school with its own kind rather than with another species.',
  'scenario.bancSeul.count.title': 'Count the fish at feeding time',
  'scenario.bancSeul.count.action':
    '“Feed” button, once: when the fish come up to eat, count them.',
  'scenario.bancSeul.count.why': `At feeding time, all the fish come to the surface: the easiest moment to count them. Here, only ${LONELY_SCHOOL_START} neons.`,
  'scenario.bancSeul.complete.title': 'Read the sheet and complete the group',
  'scenario.bancSeul.complete.action':
    '“Wiki” button: read the “Minimum group” line of the neon sheet, then add neons until you reach that number.',
  'scenario.bancSeul.complete.why': `The neon lives in a school: its sheet advises at least ${LONELY_SCHOOL_MIN_GROUP} fish (game approximation). With two, it has no group to blend into; the wiki even shows “Group too small” when adding.`,
  'scenario.bancSeul.wait.title': 'Let the school settle in',
  'scenario.bancSeul.wait.action':
    'Let the tank run (speed ×4): the step is ticked after one game day.',
  'scenario.bancSeul.wait.why':
    'The newcomers join the first ones and swim with them: a complete school moves together through the tank.',
  'scenario.bancSeul.check.title': 'Check that every school is complete',
  'scenario.bancSeul.check.action': `The step is ticked when every group species in the tank has at least the minimum group of its sheet, ${LONELY_SCHOOL_MIN_GROUP} for the neon.`,
  'scenario.bancSeul.check.why':
    'Adding another species does not replace its own kind: a schooling fish looks for its fellows, not for neighbours.',
  'scenario.condition.neighboursCompatible':
    'Neighbours: at least {count} species in the tank, with no pair not advised together',
  'scenario.quiMangeQui.title': 'Who eats whom',
  'scenario.quiMangeQui.goal':
    'Read the warning shown when adding before buying a fish, understand who eats whom, and choose neighbours that suit the animals already in the tank.',
  'scenario.quiMangeQui.conclusion':
    'Before buying, read who eats whom: a large fish takes small shrimps for a snack. Choose neighbours that suit every animal in the tank, rather than trusting luck.',
  'scenario.quiMangeQui.observe.title': 'Watch who lives where',
  'scenario.quiMangeQui.observe.action':
    '“Feed” button, once: watch who comes up to eat in open water and who stays on the bottom.',
  'scenario.quiMangeQui.observe.why': `The ${WHO_EATS_FISH_START} neons eat in open water; the ${WHO_EATS_PREY_START} cherry shrimps, small, search the bottom. Any newcomer will have to live with both.`,
  'scenario.quiMangeQui.choose.title': 'Read the warning and choose the neighbours',
  'scenario.quiMangeQui.choose.action':
    '“Wiki” button: on the swordtail sheet, read the “Avoid with” line. Give it up, and add instead a species whose line names neither the neons nor the cherry shrimps. The step is ticked with the first compatible animal; then complete the group advised on its sheet.',
  'scenario.quiMangeQui.choose.why':
    'The swordtail, a large swimmer, takes the cherry shrimp for a snack (FishKeeper): the wiki warns when adding, “not advised with the cherry shrimps (predator)”. A neighbour is chosen according to those already in the tank.',
  'scenario.quiMangeQui.wait.title': 'Let the newcomers settle in',
  'scenario.quiMangeQui.wait.action':
    'Let the tank run (speed ×4): the step is ticked after one game day. Do not add other species.',
  'scenario.quiMangeQui.wait.why':
    'Compatible neighbours share the tank without chasing each other: each keeps its place, in open water or on the bottom.',
  'scenario.quiMangeQui.check.title': 'Check that no neighbour eats another',
  'scenario.quiMangeQui.check.action': `The step is ticked when the tank holds at least ${WHO_EATS_SPECIES} species and no pair is advised against: no predator with its prey, no two territorial species, no cold water with tropical water.`,
  'scenario.quiMangeQui.check.why':
    'A single bad neighbour is enough: read again the sheet of every species in the tank, not only that of the last one bought.',
  'scenario.condition.deficiencyAtMost':
    'Worst deficiency among herbivores: at most {value}%, with at least one herbivore in the tank',
  'scenario.chacunSonRegime.title': 'To each its diet',
  'scenario.chacunSonRegime.goal':
    "Read an animal's diet on its sheet, choose a food that suits it, and watch a dietary deficiency fade.",
  'scenario.chacunSonRegime.conclusion':
    "Food is chosen from the diet on the sheet: prey weakens a herbivore, while plant food brings it back to health. Read the animal's sheet before buying its food.",
  'scenario.chacunSonRegime.read.title': 'Read the diet and choose the food',
  'scenario.chacunSonRegime.read.action':
    '“Wiki” button: on the otocinclus sheet, read the “Diet” line. Then choose a plant food next to “Feed” (algae wafers, spirulina flakes or blanched vegetables), and feed once. The step is ticked at the first meal, whatever the food: the next one is ticked only if the deficiency recedes.',
  'scenario.chacunSonRegime.read.why': `The otocinclus is a herbivore (Seriously Fish). Fed frozen prey ${DIET_PREY_MEALS} meals in a row, it suffers from a deficiency: it swims more slowly and its colours fade. Only animal food gives this deficiency to a herbivore.`,
  'scenario.chacunSonRegime.relief.title': 'Watch the deficiency recede',
  'scenario.chacunSonRegime.relief.action': `Let the tank run (speed ×4) and give the same plant food morning and evening, twice per meal, with the “Feed” button or the G key. The step is ticked when no otocinclus suffers any more: worst deficiency at ${DIET_RELIEF_PERCENT}% at most, below the threshold of ${DIET_THRESHOLD_PERCENT}%.`,
  'scenario.chacunSonRegime.relief.why':
    'Each plant pellet eaten clears a little of the deficiency. A fish only eats when hungry: regular meals feed the whole group, a big ration ends up on the bottom (game approximation).',
  'scenario.chacunSonRegime.keep.title': 'Keep up the plant diet',
  'scenario.chacunSonRegime.keep.action': `Keep up the plant meals, morning and evening: the step is ticked after ${DIET_DAYS} game days since the scenario began.`,
  'scenario.chacunSonRegime.keep.why':
    'An animal that no longer suffers is not yet recovered: its deficiency only goes down one notch per suitable pellet (game approximation).',
  'scenario.chacunSonRegime.check.title': 'Check the deficiency',
  'scenario.chacunSonRegime.check.action': `The step is ticked when the worst deficiency among the otocinclus is back down to ${DIET_TARGET_PERCENT}% at most, below the suffering threshold of ${DIET_THRESHOLD_PERCENT}%. Keep up the plant meals until it is.`,
  'scenario.chacunSonRegime.check.why':
    'A single otocinclus still deficient is enough to leave the step unticked: care for the whole group, not only those that eat first.',
  'scenario.condition.capacityRespected':
    'Tank capacity: 100% at most, keeping at least {count} {species}',
  'scenario.poissonsRougesEtroit.title': 'The cramped goldfish',
  'scenario.poissonsRougesEtroit.goal':
    "Read a fish's adult size and advised volume on its sheet, notice that a tank is overstocked, and enlarge it rather than crowd the fish.",
  'scenario.poissonsRougesEtroit.conclusion':
    'A fish is counted at its adult size: read the sheet before buying and choose a tank big enough for the adults. When the tank is too small, enlarge it rather than crowd the fish.',
  'scenario.poissonsRougesEtroit.read.title': 'Feed and read the sheet',
  'scenario.poissonsRougesEtroit.read.action':
    '“Feed” button, once. Then the “Wiki” button: on the goldfish sheet, read the “Adult size” and “Recommended volume” lines. In Settings, Population part, read the capacity line.',
  'scenario.poissonsRougesEtroit.read.why': `An adult goldfish grows up to ${CRAMPED_ADULT_CM} cm in an aquarium. It needs ${CRAMPED_FIRST_LITERS} litres, then ${CRAMPED_EXTRA_LITERS} more litres per extra adult (OATA): ${CRAMPED_NEED_LITERS} litres for ${CRAMPED_COUNT}. This tank only offers about ${CRAMPED_START_LITERS}: it is overstocked.`,
  'scenario.poissonsRougesEtroit.resize.title': 'Enlarge the tank',
  'scenario.poissonsRougesEtroit.resize.action': `Settings, Decor part: “Edit decor”, then “Tank size”. Make the tank longer, for instance ${CRAMPED_ADVISED_WIDTH_CM} cm, and keep the ${CRAMPED_COUNT} goldfish. The step is ticked when the capacity is at 100% at most.`,
  'scenario.poissonsRougesEtroit.resize.why':
    'The calculation counts each fish at its adult size, even when young: a goldfish bought small grows. Choose the tank for the adults, not for the fish bought small.',
  'scenario.poissonsRougesEtroit.test.title': 'Check the water',
  'scenario.poissonsRougesEtroit.test.action':
    '“Maintenance” at the bottom: “Done” on the “Water test” line.',
  'scenario.poissonsRougesEtroit.test.why':
    'A bigger tank dilutes waste better: ammonia and nitrite rise more slowly than with the same population in little water (game approximation).',
  'scenario.poissonsRougesEtroit.check.title': 'Check the capacity',
  'scenario.poissonsRougesEtroit.check.action': `The step is ticked when the tank respects its capacity, ${CRAMPED_NEED_LITERS} litres needed at most for its real water, with its ${CRAMPED_COUNT} goldfish.`,
  'scenario.poissonsRougesEtroit.check.why':
    'A tank just big enough stays so as long as the population does not change: every fish added later needs more room.',
};
