import {
  DROPSY_CHANGE_PERCENT,
  DROPSY_DEFLATE_MINUTES,
  DROPSY_MARGIN_MINUTES,
  DROPSY_START_NITRITE,
  DROPSY_TARGET_NITRITE,
} from '../../sim/classroom-scenario-dropsy';
import { TAP_WATER_HARMFUL } from '../../sim/classroom-scenario-tap-water';
import { FIN_ROT_NITRITE } from '../../sim/fin-rot';
import type { SCENARIO_WATER_CARE_FR } from './catalog-scenario-water-care-fr';

/**
 * Texts of the scenarios of the epic “Classroom: water and care, continued” (v1.57, #1242,
 * #1243, ADR 0214), in English. Hints are in `catalog-scenario-hints-en.ts`.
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
  };
