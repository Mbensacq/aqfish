import { CARBON_HALF_LIFE_HOURS } from '../../sim/classroom-scenario-carbon';
import {
  PH_DOSES_MAX_PER_DAY,
  PH_DOSES_START,
  PH_DOSES_TARGET,
  PH_DOSES_WAIT_HOURS,
} from '../../sim/classroom-scenario-ph-doses';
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
};
