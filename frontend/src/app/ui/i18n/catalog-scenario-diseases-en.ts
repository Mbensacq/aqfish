import {
  FIN_ROT_AFTER_ONE_CHANGE,
  FIN_ROT_CHANGE_PERCENT,
  FIN_ROT_START_NITRITE,
  FIN_ROT_TARGET_NITRITE,
} from '../../sim/classroom-scenario-fin-rot';
import { VELVET_SALT_DOSE, VELVET_WATCH_DAYS } from '../../sim/classroom-scenario-velvet';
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
  'scenario.condition.velvetVisibleAtMost': 'Fish with the golden veil of velvet: at most {count}',
  'scenario.veloursDore.title': 'Velvet is not white spot',
  'scenario.veloursDore.goal':
    'Tell apart two diseases that look alike, and understand that a treatment that cures one may do nothing to the other.',
  'scenario.veloursDore.conclusion':
    'Two diseases that look alike are not always treated the same way: velvet is a golden veil, white spot is well-separated grains. Before treating, look closely; the salt and heat used for white spot do nothing to velvet, the medication does.',
  'scenario.veloursDore.observe.title': 'Look at the veil and test the water',
  'scenario.veloursDore.observe.action':
    'Bring the camera close to the neons: some are covered with a fine golden dust, not large, well-separated white spots. Then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.veloursDore.observe.why':
    'This is velvet, a parasite (Oodinium) that covers the skin with a golden veil, fine as dust. White spot (Ichthyophthirius) forms well-separated white grains instead. The water is fine: here, it is not what needs fixing.',
  'scenario.veloursDore.treat.title': 'Treat with the medication',
  'scenario.veloursDore.treat.action':
    'Settings, Care and products: “Medication”, one dose. Let the tank run (speed ×4) until no neon carries the veil any more.',
  'scenario.veloursDore.treat.why': `Salt (${VELVET_SALT_DOSE} g/L) and heat cure white spot in the game, not velvet: the veil stays (game approximation, to tell the two diseases apart). The medication, on the other hand, makes it recede. In fresh water, no velvet-specific treatment is verified: in a real tank, follow the product's instructions.`,
  'scenario.veloursDore.watch.title': `Keep the treatment going for ${VELVET_WATCH_DAYS} game days`,
  'scenario.veloursDore.watch.action': `Let the tank run (speed ×4) until ${VELVET_WATCH_DAYS} game days from the start, without stopping the treatment.`,
  'scenario.veloursDore.watch.why':
    'Once the veil is gone, infected neons can still be incubating the disease without signs: the treatment is kept for a few days, or the disease comes back (game approximation).',
  'scenario.veloursDore.check.title': 'Check that the veil has not come back',
  'scenario.veloursDore.check.action':
    'Look closely at the neons one last time: none should carry the golden veil any more.',
  'scenario.veloursDore.check.why':
    'A treatment stopped too early lets the disease resume where it was: it is only called finished after checking (game approximation).',
};
