import { TAP_WATER_HARMFUL } from '../../sim/classroom-scenario-tap-water';
import type { SCENARIO_WATER_CARE_FR } from './catalog-scenario-water-care-fr';

/**
 * Texts of the scenarios of the epic “Classroom: water and care, continued” (v1.57, #1242,
 * ADR 0214), in English. Hints are in `catalog-scenario-hints-en.ts`.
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
  };
