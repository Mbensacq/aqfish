import {
  BUBBLE_NEST_COLD,
  BUBBLE_NEST_HEATER,
  BUBBLE_NEST_WARM,
} from '../../sim/classroom-scenario-bubble-nest';
import {
  MOLT_CHECK_DAYS,
  MOLT_EXUVIA_DAYS,
  MOLT_TARGET_EXUVIAE,
} from '../../sim/classroom-scenario-molt';
import {
  FIN_ROT_AFTER_ONE_CHANGE,
  FIN_ROT_CHANGE_PERCENT,
  FIN_ROT_START_NITRITE,
  FIN_ROT_TARGET_NITRITE,
} from '../../sim/classroom-scenario-fin-rot';
import {
  FUNGUS_CHANGE_PERCENT,
  FUNGUS_START_NITRITE,
  FUNGUS_TARGET_NITRITE,
} from '../../sim/classroom-scenario-fungus';
import { VELVET_SALT_DOSE, VELVET_WATCH_DAYS } from '../../sim/classroom-scenario-velvet';
import { FIN_ROT_NITRITE } from '../../sim/fin-rot';
import { FUNGUS_CURE_DAYS } from '../../sim/fungus';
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
  'scenario.condition.fungusVisibleAtMost': 'Fish with the white cotton of fungus: at most {count}',
  'scenario.cotonBlanc.title': 'White cotton',
  'scenario.cotonBlanc.goal':
    'Understand that a medication is not always enough: some diseases only heal if the water is fixed too.',
  'scenario.cotonBlanc.conclusion':
    'The white cotton of fungus comes from a weakened fish: the medication alone does not make it go while the water stays loaded. Fix the cause, the water, and treat: both together.',
  'scenario.cotonBlanc.observe.title': 'Look at the cotton and test the water',
  'scenario.cotonBlanc.observe.action':
    'Bring the camera close to the neons: some carry white tufts, like cotton. Read the NO₂⁻ gauge, then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.cotonBlanc.observe.why': `This is fungus (Saprolegnia): it only settles on an injured or weakened fish (game approximation). Here, the filter is new and the neons arrived too early: the nitrites, at ${FUNGUS_START_NITRITE} mg/L, are above the “bad” threshold (${FIN_ROT_NITRITE} mg/L) and weaken the fish.`,
  'scenario.cotonBlanc.change.title': 'Change part of the water',
  'scenario.cotonBlanc.change.action': 'Settings, Water and equipment: “Change the water”.',
  'scenario.cotonBlanc.change.why': `The game's “Medication” acts on fungus, but in loaded water it stops it without making it recede: the cotton stays (game approximation). So the water is fixed first: a change removes ${FUNGUS_CHANGE_PERCENT}% of the nitrites at once.`,
  'scenario.cotonBlanc.nitrite.title': `Bring the nitrites below ${FUNGUS_TARGET_NITRITE} mg/L`,
  'scenario.cotonBlanc.nitrite.action': `Watch the NO₂⁻ gauge and change the water once more if it stays above ${FUNGUS_TARGET_NITRITE} mg/L.`,
  'scenario.cotonBlanc.nitrite.why':
    'A single change is not enough: too many nitrites remain, above the “bad” threshold. In a real tank, a new filter takes 6 to 8 weeks to handle them alone: in the meantime, the water is changed.',
  'scenario.cotonBlanc.treat.title': 'Treat with the medication and watch the cotton go',
  'scenario.cotonBlanc.treat.action':
    'Settings, Care and products: “Medication”, one dose. Let the tank run (speed ×4) until no neon carries cotton any more.',
  'scenario.cotonBlanc.treat.why': `Clean water is not enough either: without medication, the cotton keeps spreading. With medication and clean water together, it recedes in ${FUNGUS_CURE_DAYS} game days at most (game approximation). In a real tank, follow the product's instructions.`,
  'scenario.condition.exuviaeAtLeast': 'Molted shells on the ground: at least {count}',
  'scenario.mueCrevettes.title': 'The shrimp molt',
  'scenario.mueCrevettes.goal':
    'Tell a molt from a death: an empty shell on the ground is not a dead shrimp, and it is left in the tank.',
  'scenario.mueCrevettes.conclusion':
    'An empty shell on the ground is a molt, not a death: count the shrimp, test the water, and leave the molted shell, which the shrimp and the tank recycle on their own.',
  'scenario.mueCrevettes.spot.title': 'Spot an empty shell on the ground',
  'scenario.mueCrevettes.spot.action':
    'Let the tank run (speed ×4) and watch the sand: a pale shrimp shape ends up appearing there.',
  'scenario.mueCrevettes.spot.why':
    'A shrimp grows by changing its shell: it molts, and leaves its molted shell on the ground, empty and pale. Right after, it hides while its new shell hardens (game approximation).',
  'scenario.mueCrevettes.test.title': 'Count the shrimp and test the water',
  'scenario.mueCrevettes.test.action':
    'Count the cherry shrimp: none is missing, there are at least six. Then “Maintenance” at the bottom: “Done” on “Water test”.',
  'scenario.mueCrevettes.test.why':
    'A dead shrimp keeps its body, red then whitish; a molted shell is empty and see-through. Before acting, check: if all the shrimp are there and the water is good, there is nothing to fix. Changing the water out of reflex is useless here.',
  'scenario.mueCrevettes.leave.title': `Leave the molted shells on the ground until you see ${MOLT_TARGET_EXUVIAE}`,
  'scenario.mueCrevettes.leave.action': `Remove nothing and let the tank run: other shrimp molt in turn, until ${MOLT_TARGET_EXUVIAE} empty shells lie on the sand at the same time.`,
  'scenario.mueCrevettes.leave.why': `The shrimp often eats its molted shell, and the tank recycles it: each one disappears on its own in ${MOLT_EXUVIA_DAYS} game days. There is no need to remove it. Several shells on the ground and yet not one shrimp missing: these really are molts (game approximation).`,
  'scenario.mueCrevettes.check.title': `Count the shrimp again ${MOLT_CHECK_DAYS} days later`,
  'scenario.mueCrevettes.check.action':
    'Let the tank run without removing anything, then count the cherry shrimp again: none is missing.',
  'scenario.mueCrevettes.check.why':
    'A molted shell on the ground takes no shrimp away: the count proves it. A shrimp that molts is growing, and molted shells appear then disappear on their own, with nothing for us to do (game approximation).',
  'scenario.condition.bubbleNestAtLeast': 'Gourami bubble nest: at least {phase}',
  'scenario.nestPhase.construction': 'under construction',
  'scenario.nestPhase.acheve': 'finished',
  'scenario.nidBulles.title': 'The bubble nest',
  'scenario.nidBulles.goal':
    'Bring together the conditions for a natural behaviour: the male gourami only builds his bubble nest in warm, calm water, well fed and in good health.',
  'scenario.nidBulles.conclusion':
    'A natural behaviour needs its conditions: warm water, calm water and a well-fed animal. If just one is missing, the gourami does not build his nest.',
  'scenario.nidBulles.test.title': 'Look at the surface and test the water',
  'scenario.nidBulles.test.action':
    'Look at the surface: no nest. Then “Maintenance” at the bottom: “Done” on “Water test”, and read the temperature.',
  'scenario.nidBulles.test.why': `The male gourami blows a raft of bubbles stuck together with his saliva at the surface, where the female will lay. He only starts it in water of at least ${BUBBLE_NEST_WARM} °C; here, the water is cooler (game approximation; Seriously Fish: 26 to 28 °C).`,
  'scenario.nidBulles.heat.title': `Set the heater to ${BUBBLE_NEST_HEATER} °C`,
  'scenario.nidBulles.heat.action': `Settings, Water and equipment: set the heater to ${BUBBLE_NEST_HEATER} °C. The water warms up little by little.`,
  'scenario.nidBulles.heat.why': `The dwarf gourami comes from warm, calm, plant-choked waters of South Asia (Seriously Fish). Below ${BUBBLE_NEST_COLD} °C, the male abandons even a nest he has started (game approximation).`,
  'scenario.nidBulles.feed.title': 'Feed the pair',
  'scenario.nidBulles.feed.action':
    '“Feed” button or G key: the gouramis eat near the surface. A meal given earlier in the session already ticks this step.',
  'scenario.nidBulles.feed.why':
    'A hungry male does not build: he must be well fed and in good health. Heating without feeding gives no nest, and neither does feeding without heating (game approximation).',
  'scenario.nidBulles.nest.title': 'See the finished bubble nest',
  'scenario.nidBulles.nest.action':
    'Let the tank run (speed ×4), with the current off or gentle: the male blows his bubbles at the surface, then guards his nest.',
  'scenario.nidBulles.nest.why':
    'In the wild, the nest floats in still water, often among plants. A strong current scatters it: the male does not build one. He guards it and lets it fall apart when conditions get worse (game approximation).',
};
