import {
  CATAPPA_DECAY_DAYS,
  CATAPPA_LEAVES,
  CATAPPA_LOW_PH,
  CATAPPA_START_PH,
  CATAPPA_TARGET_PH,
} from '../../sim/classroom-scenario-catappa';
import { CATAPPA_PH_FLOOR } from '../../sim/catappa';
import {
  DROPSY_CHANGE_PERCENT,
  DROPSY_DEFLATE_MINUTES,
  DROPSY_MARGIN_MINUTES,
  DROPSY_START_NITRITE,
  DROPSY_TARGET_NITRITE,
} from '../../sim/classroom-scenario-dropsy';
import {
  FRY_BROOD_MINUTES,
  FRY_PLANTS_TO_ADD,
  FRY_SAVED_MINUTES,
  FRY_TO_SAVE,
} from '../../sim/classroom-scenario-fry';
import {
  QUARANTINE_DAY_MINUTES,
  QUARANTINE_FIRST_LOOK_DAYS,
  QUARANTINE_SCENARIO_DAYS,
} from '../../sim/classroom-scenario-quarantine';
import { TAP_WATER_HARMFUL } from '../../sim/classroom-scenario-tap-water';
import { FIN_ROT_NITRITE } from '../../sim/fin-rot';
import type { SCENARIO_WATER_CARE_FR } from './catalog-scenario-water-care-fr';

/**
 * Texts of the scenarios of the epic “Classroom: water and care, continued” (v1.57, #1242,
 * #1243, #1244, #1245, #1246, ADR 0214), in English. Hints are in `catalog-scenario-hints-en.ts`.
 */
export const SCENARIO_WATER_CARE_EN: Readonly<Record<keyof typeof SCENARIO_WATER_CARE_FR, string>> =
  {
    'scenario.condition.chlorineAtMost': 'Chlorine: at most {value} mg/L',
    'scenario.eauRobinet.title': 'Tap water',
    'scenario.eauRobinet.goal':
      'Understand that tap water is not ready for fish: its chlorine is neutralised with conditioner, at every water change.',
    'scenario.eauRobinet.conclusion':
      'Tap water is made for us, not for fish: its chlorine harms them. A conditioner makes it safe, and it goes in at every water change, before the new water enters the tank.',
    'scenario.eauRobinet.test.title': 'Read the dashboard and test the water',
    'scenario.eauRobinet.test.action':
      'Look at the dashboard: a “Chlorine in the water” alert. Then “Maintenance” at the bottom: “Done” on “Water test”.',
    'scenario.eauRobinet.test.why': `The water has just been changed with tap water, without treating it. The chlorine that makes it drinkable harms fish from ${TAP_WATER_HARMFUL} mg/L (Merck). The water test does not measure it: ammonia and nitrite can look fine (game approximation).`,
    'scenario.eauRobinet.dose.title': 'Add the conditioner',
    'scenario.eauRobinet.dose.action':
      'Settings, Care and products: “Dechlorinate” (or “Binder”). The chlorine disappears at once.',
    'scenario.eauRobinet.dose.why':
      'Thiosulfate conditioner neutralises chlorine immediately (Merck). Changing the water is not enough: the new water also comes out of the tap with its chlorine.',
    'scenario.eauRobinet.change.title': 'Change the water, treated this time',
    'scenario.eauRobinet.change.action':
      'Turn off “Tap” (untreated water) in Settings, Care and products, then Settings, Water and equipment: “Change the water”.',
    'scenario.eauRobinet.change.why':
      'In a real tank, the conditioner goes into the bucket of new water before it is poured into the aquarium: the fish never meet the chlorine.',
    'scenario.eauRobinet.check.title': 'Check that there is no chlorine left',
    'scenario.eauRobinet.check.action':
      'Look at the dashboard: no more “Chlorine in the water” alert. If some is left, add the conditioner again.',
    'scenario.eauRobinet.check.why':
      'Every water change with untreated water brings chlorine back: the water must be treated every time, not once and for all.',
    'scenario.condition.dropsyVisibleAtMost':
      'Fish with a swollen belly (dropsy), quarantine included: at most {count}',
    'scenario.hydropisie.title': 'The swollen belly',
    'scenario.hydropisie.goal':
      'Recognise dropsy without mistaking it for a female about to give birth, isolate the sick fish and fix the water, its cause.',
    'scenario.hydropisie.conclusion':
      'A swollen belly is not always a female about to give birth: with scales starting to lift, it is dropsy, a disease that comes from water that stayed bad for a long time. Isolate the sick fish in clean water, fix the tank water, and act early: once the scales stand out, it no longer heals.',
    'scenario.hydropisie.observe.title': 'Look at the belly and test the water',
    'scenario.hydropisie.observe.action':
      'Look at the guppy from the side, then from above: its belly is swollen. Read the dashboard (“Dropsy” alert) and the NO₂⁻ gauge, then “Maintenance” at the bottom: “Done” on “Water test”.',
    'scenario.hydropisie.observe.why': `A female guppy about to give birth also has a round belly, but her scales stay smooth and she eats and swims normally (a fishkeeping rule of thumb; the game does not simulate pregnancy). Dropsy, the sign of an internal infection (Aeromonas, Merck), strikes males and females weakened by water that stayed bad for a long time: here, nitrite is at ${DROPSY_START_NITRITE} mg/L, above the “bad” threshold (${FIN_ROT_NITRITE} mg/L).`,
    'scenario.hydropisie.isolate.title': 'Isolate the guppy',
    'scenario.hydropisie.isolate.action': `Without delay: Settings, Tank and setting, “Quarantine”, then “Move with the net” the guppy to “Quarantine”. In the bad water, its scales stand out after ${DROPSY_MARGIN_MINUTES} game minutes.`,
    'scenario.hydropisie.isolate.why':
      'The new water of the quarantine tank is clean: only clean water makes the disease recede, as long as the scales do not stand out like a pine cone. At the advanced stage, the prognosis is guarded: no more recovery (Merck; game approximation for the timings).',
    'scenario.hydropisie.water.title': `Bring nitrite below ${DROPSY_TARGET_NITRITE} mg/L`,
    'scenario.hydropisie.water.action':
      'In the main tank: Settings, Water and equipment, “Change the water”, twice, watching the NO₂⁻ gauge.',
    'scenario.hydropisie.water.why': `The neons stay in the water that made the guppy sick: weakened, they could catch it in turn. A water change removes ${DROPSY_CHANGE_PERCENT}% of the nitrite; in real life, treating the sick fish requires a veterinarian (prescription antibiotic, Merck).`,
    'scenario.hydropisie.check.title': 'Watch the belly go down',
    'scenario.hydropisie.check.action': `Let it run (speed ×4) and watch the guppy in the quarantine tank: its belly goes down in about ${DROPSY_DEFLATE_MINUTES} game minutes. No swollen belly must remain, neither in the tank nor in quarantine.`,
    'scenario.hydropisie.check.why':
      'In clean water, the disease caught early recedes slowly, without medication (game approximation). The guppy can go back to the main tank once healed, after acclimatisation.',
    'scenario.condition.fryAliveAtLeast': 'Fry saved, grown into juveniles: at least {count}',
    'scenario.alevins.title': 'The hidden fry',
    'scenario.alevins.goal':
      'Understand why fry vanish in a tank without plants, and give them hiding places so they can grow.',
    'scenario.alevins.conclusion':
      'Fry that vanish in good water are not sick: the adults eat them. Dense plants, floating ones above all, give them hiding places; sheltered, they grow until they are no longer prey.',
    'scenario.alevins.observe.title': 'Watch the fry and test the water',
    'scenario.alevins.observe.action':
      'Spot the tiny pale fry near their mother and watch them for a few minutes: they vanish one by one. Then “Maintenance” at the bottom: “Done” on “Water test”.',
    'scenario.alevins.observe.why':
      'The water is good: it is not to blame. Adult guppies, the mother included, eat the fry they catch, and nothing hides them in this tank without plants (well known to breeders; game approximation for the speed).',
    'scenario.alevins.plant.title': 'Plant hiding places',
    'scenario.alevins.plant.action': `Settings, Decor: “Edit decor”, then place at least ${FRY_PLANTS_TO_ADD} floating salvinias, spread across the tank.`,
    'scenario.alevins.plant.why':
      'A fry swims to the nearest plant and hides there: the denser the plants around it, the better it escapes the adults. Breeding guides advise dense clumps and floating plants (game approximation for how well it works).',
    'scenario.alevins.feed.title': 'Feed the adults',
    'scenario.alevins.feed.action': '“Feed” button or the G key, once per game day.',
    'scenario.alevins.feed.why': `A fed female, in good water, gives birth to a new brood every ${FRY_BROOD_MINUTES} game minutes (game approximation: a real guppy pregnancy lasts about four weeks).`,
    'scenario.alevins.check.title': 'Watch the fry grow',
    'scenario.alevins.check.action': `Let it run (speed ×4): at least ${FRY_TO_SAVE} fry must become juveniles, bigger and less pale, after about ${FRY_SAVED_MINUTES} game minutes.`,
    'scenario.alevins.check.why':
      'Hidden in the plants, the fry escape the adults and grow; once adult, they are no longer prey. Breeders sometimes move the mother to a breeding tank; here, the plants are enough (game approximation).',
    'scenario.condition.quarantineDaysAtLeast':
      'In quarantine without a break: {species}, at least {count} game day(s)',
    'scenario.quarantaine.title': "The newcomer's quarantine",
    'scenario.quarantaine.goal':
      'Learn to keep a newly bought fish apart, long enough and without a break, even if it looks healthy, before mixing it into the tank.',
    'scenario.quarantaine.conclusion':
      'The platy went through its whole quarantine without any sign of disease: it can join the neons. Bring it back from the “Quarantine” group, after acclimatising it, since the water of the two tanks differs.',
    'scenario.quarantaine.isolate.title': 'Set the newcomer apart',
    'scenario.quarantaine.isolate.action':
      'Settings, Tank and setting: “Quarantine”, then “Move with the net” the platy to “Quarantine”.',
    'scenario.quarantaine.isolate.why':
      'A bought fish can carry a disease without any sign: it is kept apart before being mixed into the tank (UC Davis, Merck). The platy looks healthy, and that is exactly the trap.',
    'scenario.quarantaine.observe.title': 'Watch it for a first day',
    'scenario.quarantaine.observe.action': `Let it run (speed ×4) and watch the platy in quarantine: swimming, appetite, fins. The step is ticked after ${QUARANTINE_FIRST_LOOK_DAYS} game day (${QUARANTINE_DAY_MINUTES} game minutes) apart.`,
    'scenario.quarantaine.observe.why':
      'Every day, look for signs of disease: white spots, clamped or frayed fins, fast breathing, refusing food (UC Davis).',
    'scenario.quarantaine.wait.title': 'Hold the whole quarantine',
    'scenario.quarantaine.wait.action': `Keep the platy apart without bringing it back: the step is ticked after ${QUARANTINE_SCENARIO_DAYS} game days in a row in quarantine. Bringing it back earlier resets the count.`,
    'scenario.quarantaine.wait.why': `A disease can incubate for several days before it shows: a shortened quarantine proves nothing. In reality, it lasts 30 days (UC Davis); here, time is compressed (${QUARANTINE_SCENARIO_DAYS} game days, game approximation).`,
    'scenario.quarantaine.test.title': "Test the main tank's water",
    'scenario.quarantaine.test.action': '“Maintenance” at the bottom: “Done” on “Water test”.',
    'scenario.quarantaine.test.why':
      'The platy will come back into this water: it must be good, and close to the quarantine water, for a gentle acclimatisation.',
    'scenario.condition.tanninsAtLeast':
      'Catappa leaf tannins: a reserve of at least {value} (1 per fresh leaf)',
    'scenario.catappa.title': 'The catappa leaf',
    'scenario.catappa.goal':
      'See how catappa leaves gently lower the pH of water too hard for neons, and how far they go.',
    'scenario.catappa.conclusion':
      'Catappa leaves lower the pH gently, without a jolt, but their effect stops once they have decayed: they must be replaced. They do not replace a water test, and a water change brings back the pH of the tap water. In a real, very hard tank, carbonates (KH) dampen their effect (Seachem; game approximation: here, hardness does not change).',
    'scenario.catappa.test.title': 'Measure the starting pH',
    'scenario.catappa.test.action':
      '“Pharmacy”, Water tests: “pH” kit; then “Maintenance” at the bottom: “Done” on “Water test”.',
    'scenario.catappa.test.why': `This tank's tap water is hard: pH ${CATAPPA_START_PH}. Neons put up with it, but they prefer more acidic water, up to ${CATAPPA_TARGET_PH} (game approximation).`,
    'scenario.catappa.leaves.title': 'Add catappa leaves',
    'scenario.catappa.leaves.action': `Settings, Care and products: “Add a catappa leaf”, ${CATAPPA_LEAVES} times.`,
    'scenario.catappa.leaves.why':
      'The catappa leaf (tropical almond) releases tannins that tint the water brown and make it a little more acidic (Seachem). A single leaf works too slowly in this large 288-litre tank.',
    'scenario.catappa.ph.title': 'Watch the pH drop',
    'scenario.catappa.ph.action': `Let the tank run (speed ×4) and follow the pH gauge down to ${CATAPPA_TARGET_PH}.`,
    'scenario.catappa.ph.why':
      'Tannins acidify the water little by little, without a jolt: the school gets used to it (game approximation). The water turns brown: those are the tannins.',
    'scenario.catappa.low.title': 'See how far they go',
    'scenario.catappa.low.action': `Let the tank run some more: the pH keeps dropping, more and more slowly, down to ${CATAPPA_LOW_PH}.`,
    'scenario.catappa.low.why': `Tannins pull the pH towards ${CATAPPA_PH_FLOOR}, never lower, more and more slowly: the leaf runs out as it decays, in ${CATAPPA_DECAY_DAYS} game days (game approximation).`,
  };
