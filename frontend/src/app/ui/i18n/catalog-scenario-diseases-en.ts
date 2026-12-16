import {
  FIN_ROT_AFTER_ONE_CHANGE,
  FIN_ROT_CHANGE_PERCENT,
  FIN_ROT_START_NITRITE,
  FIN_ROT_TARGET_NITRITE,
} from '../../sim/classroom-scenario-fin-rot';
import { FIN_ROT_NITRITE } from '../../sim/fin-rot';
import type { SCENARIO_DISEASES_FR } from './catalog-scenario-diseases-fr';

/** Catalogue anglais des scénarios des maladies (v1.56, #1225, ADR 0214) : mêmes clés qu'en français. */
export const SCENARIO_DISEASES_EN: Readonly<Record<keyof typeof SCENARIO_DISEASES_FR, string>> = {
  'scenario.nageoiresEffilochees.title': 'The fraying fin',
  'scenario.nageoiresEffilochees.goal':
    'Understand that a disease can come from the water, and that it is treated by fixing its cause rather than with a medication.',
  'scenario.nageoiresEffilochees.conclusion':
    'Fin rot comes from the water: it is not treated with a random medication, its cause is fixed. A new tank is stocked little by little, the water is tested and changed when nitrites rise; the fins grow back on their own.',
  'scenario.nageoiresEffilochees.observe.title': 'Look at the fins and test the water',
  'scenario.nageoiresEffilochees.observe.action':
    'Bring the camera close to the neons: some have torn, frayed fin edges. Read the NO₂⁻ gauge, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.nageoiresEffilochees.observe.why': `This is fin rot, a bacterial infection (Aeromonas, Merck): the game treats these bacteria as present in every tank, and loaded water is what makes the fish sick (game approximation). Here the filter is new and the neons arrived too early: its bacteria do not yet break down the nitrites, at ${FIN_ROT_START_NITRITE} mg/L, above the “bad” threshold (${FIN_ROT_NITRITE} mg/L).`,
  'scenario.nageoiresEffilochees.change.title': 'Change part of the water',
  'scenario.nageoiresEffilochees.change.action':
    'Settings, Water and equipment: “Change the water”.',
  'scenario.nageoiresEffilochees.change.why': `The game's “Medication” only targets parasites and fungus: here it is refused, and no product fixes the cause, the water. A water change removes ${FIN_ROT_CHANGE_PERCENT}% of the nitrites at once. In real life, choosing an antibiotic takes a vet and a laboratory test (Merck).`,
  'scenario.nageoiresEffilochees.nitrite.title': `Bring the nitrites below ${FIN_ROT_TARGET_NITRITE} mg/L`,
  'scenario.nageoiresEffilochees.nitrite.action': `Follow the NO₂⁻ gauge and change the water once more if it stays above ${FIN_ROT_TARGET_NITRITE} mg/L.`,
  'scenario.nageoiresEffilochees.nitrite.why': `One change is not enough: ${FIN_ROT_START_NITRITE} mg/L minus ${FIN_ROT_CHANGE_PERCENT}% leaves ${FIN_ROT_AFTER_ONE_CHANGE} mg/L, still above the “bad” threshold. In a real tank, a new filter takes 6 to 8 weeks to handle them on its own: until then, the water is changed.`,
  'scenario.nageoiresEffilochees.heal.title': 'Watch the fins grow back',
  'scenario.nageoiresEffilochees.heal.action':
    'Let the tank run (speed ×4) and look at the neons closely, until none has frayed fins any more.',
  'scenario.nageoiresEffilochees.heal.why':
    'Once the water is fixed, the disease recedes on its own: the fins grow back in about as long as the disease lasted (game approximation). The sooner the water is fixed, the faster the recovery.',
};
