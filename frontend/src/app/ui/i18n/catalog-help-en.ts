import type { HELP_FR } from './catalog-help-fr';

/**
 * Catalogue anglais de l'aide au débutant et du bilan du bac (#1052) : mêmes clés que
 * `catalog-help-fr.ts`. Les noms de sources (UF/IFAS, Merck, VIN/WSAVA) ne se traduisent pas ;
 * les noms d'espèces, les raisons des mélanges, les plages et les nombres à virgule, insérés par
 * la simulation, restent en français pour l'instant (#1028).
 */
export const HELP_EN: Readonly<Record<keyof typeof HELP_FR, string>> = {
  'help.approximation': 'Game approximation',
  'help.why.azote.title': 'The nitrogen cycle',
  'help.why.azote.p1':
    'Animal waste and forgotten food produce ammonia, which is toxic. The bacteria in the filter turn it into nitrite, toxic as well, then into nitrate, far less harmful.',
  'help.why.azote.p2':
    'A new filter does not have these bacteria yet: it takes 6 to 8 weeks to become effective. Nitrate, for its part, builds up: in the game, only a partial water change brings it down; in a real tank, plants also absorb some of it.',
  'help.why.azote.p3':
    'If there is ammonia: feed less and change part of the water (25 to 50%), never all the water at once.',
  'help.why.azote.source': 'Source: project documentation (UF/IFAS FA16)',
  'help.why.temperature.title': 'Water temperature',
  'help.why.temperature.p1':
    'Fish and amphibians take on the temperature of the water around them: too hot or too cold, their body works poorly and they fall ill more easily.',
  'help.why.temperature.p2':
    'A set heater (thermostat) keeps the water stable. A thermostat failure can be deadly; a sudden change does harm, even towards a good value.',
  'help.why.temperature.source': 'Source: project documentation (Merck)',
  'help.why.ph.title': 'pH',
  'help.why.ph.p1':
    'pH tells whether the water is acidic (below 7) or basic (above 7). Each species has its range: the gauge colours in green the ideal range shared by the species in the tank.',
  'help.why.ph.p2':
    'Over time, the bacteria in the filter acidify the water; a water change brings it back towards tap water. Slow changes are better than sudden corrections.',
  'help.why.ph.source': 'Source: project documentation (Merck, UF/IFAS, VIN/WSAVA)',
  'help.why.eauTrouble.title': 'Cloudy water',
  'help.why.eauTrouble.p1':
    'In the game, the water turns cloudy and greenish when its quality is poor: too much ammonia, nitrite or nitrate.',
  'help.why.eauTrouble.p2':
    'It clears up again when these values go down: change part of the water and feed less. In a real tank, cloudy water has several possible causes: have it tested.',
  'help.why.acclimatation.title': 'Acclimatisation',
  'help.why.acclimatation.p1':
    'A newly arrived animal goes from one water to another: different temperature and pH. The usual practice is to get it used to it gradually, slowly mixing the two waters, rather than pouring it in all at once.',
  'help.why.acclimatation.p2':
    'In the game, new animals arrive with no delay; add them a few at a time, so the filter can keep up with the amount of waste.',
  'help.why.nourriture.title': 'Hunger and food',
  'help.why.nourriture.p1':
    'In the game, hunger rises over time; an animal left hungry for long loses health.',
  'help.why.nourriture.p2':
    'Overfeeding does not help: forgotten food rots and raises the ammonia. In the game, a pellet nobody eats breaks down half a minute after settling, and ammonia climbs with every extra portion. Little and often is better.',
  'help.why.sante.title': 'Animal health',
  'help.why.sante.p1':
    'In the game, health drops when something is wrong (bad water, hunger, pH out of range) and recovers on its own once everything is fixed.',
  'help.why.sante.p2':
    'With the “Mortality” option, an animal left very weak for a long time can die: treating early, feeding and keeping the water clean prevent it. A body left in the water pollutes it: remove it with a click, using the net.',
  'help.why.sante.p3': 'A truly sick animal calls for a vet: this game is not veterinary advice.',
  'help.why.produits.title': 'Water products',
  'help.why.produits.p1':
    'The chlorine in tap water is very toxic to fish, even in small amounts. A water conditioner neutralises it: in the game, chlorine drops to zero at once.',
  'help.why.produits.p2':
    'Activated carbon removes medication from the water as well as impurities: it must be taken out during any treatment, otherwise the medication no longer works.',
  'help.why.produits.p3':
    'A pH regulator corrects the water in small doses, to be used with care: a pH that changes suddenly harms the animals. The wiki details each product on the “Products and treatments” page.',
  'help.why.produits.source': 'Source: project documentation (Merck)',
  'help.why.cohabitation.title': 'Mixing species',
  'help.why.cohabitation.p1':
    'Some species do not go together: one eats the other, or they do not like the same water. The species wiki shows, for each one, which species it lives with.',
  'help.step.installer.title': 'Set up the tank',
  'help.step.installer.text':
    'Choose a setting (tropical tank, pond, paludarium, reef) and set the heater to the temperature of that setting.',
  'help.step.installer.inGame':
    'Settings: Tank and setting, then Water and equipment for the heater.',
  'help.step.murir.title': 'Let the water mature',
  'help.step.murir.text':
    'A new filter takes 6 to 8 weeks to host enough bacteria to remove ammonia and nitrite. In a real tank, you wait that long before adding fish.',
  'help.step.murir.inGame': 'Water dashboard: watch ammonia and nitrite.',
  'help.step.murir.source': 'Source: project documentation (UF/IFAS FA16)',
  'help.step.especes.title': 'Choose the species',
  'help.step.especes.text':
    'Pick species that share the same water and do not eat each other, then add them a few at a time.',
  'help.step.especes.inGame':
    'Wiki: the sheet of each species, with its tank mates; Settings: Population.',
  'help.step.nourrir.title': 'Feed',
  'help.step.nourrir.text': 'Little and regularly: whatever is not eaten fouls the water.',
  'help.step.nourrir.inGame': '“Feed” button or the G key.',
  'help.step.entretenir.title': 'Maintain',
  'help.step.entretenir.text':
    'Change part of the water when nitrate rises, never all the water at once, and read the alerts: each one says what to do.',
  'help.step.entretenir.inGame':
    'Settings: Water and equipment, “Change the water”; alerts above the view bar. The lamp is set there too: 8 to 10 h a day (game approximation); beyond that, algae grow, below it, plants slow down.',
  'help.step.entretenir.source': 'Source: project documentation (UF/IFAS)',
  'review.invalid': 'invalid measurement (damaged water state)',
  'review.changeWater': 'Change the water ({percent}% renewed)',
  'review.join.semicolon': '{first}; {second}',
  'review.density.title': 'Too many animals for this tank',
  'review.density.measure':
    '{animals} animals in {liters} L: {share}% of what the filter can handle',
  'review.density.action': 'Remove some animals (Settings, Population) or choose a bigger tank',
  'review.ammonia.name': 'Ammonia',
  'review.ammonia.title': 'Too much ammonia',
  'review.ammonia.why': 'toxic waste the filter cannot convert',
  'review.nitrite.name': 'Nitrite',
  'review.nitrite.title': 'Too much nitrite',
  'review.nitrite.why': "toxic compound, an intermediate step of the filter's work",
  'review.nitrate.name': 'Nitrate',
  'review.nitrate.title': 'Nitrate building up',
  'review.nitrate.why': 'filter residue that only water changes remove',
  'review.nitrogen.measure': '{name} at {value} mg/L (keep it below {limit} mg/L): {why}',
  'review.nitrogen.action': '{changeWater} and feed less for a few days',
  'review.feeding.hungry': 'Starving animals',
  'review.feeding.hungryMeasure': 'Average hunger at {percent}%',
  'review.feeding.giveFood': 'Give pellets, a little at a time',
  'review.feeding.tooMuch': 'Too much food',
  'review.feeding.wait': 'Wait for the pellets to be eaten',
  'review.feeding.pellets': '{count} uneaten pellets in the water',
  'review.feeding.pelletsHunger':
    '{count} uneaten pellets in the water, average hunger at {percent}%',
  'review.feeding.waitExcess':
    'Wait for the pellets to be eaten: the excess pollutes the water (below {percent}% hunger, the animals do not need feeding)',
  'review.compatibility.title': 'Poorly matched species',
  'review.compatibility.pair': '{first} and {second} ({reason})',
  'review.compatibility.measure.one': '{count} risky mix: {pairs}',
  'review.compatibility.measure.many': '{count} risky mixes: {pairs}',
  'review.compatibility.action': 'Remove one of the species: Settings, Population',
  'review.hardness.title': 'Water hardness unsuited',
  'review.hardness.water': '{label} (dissolved minerals) at {value}',
  'review.hardness.range': '{species}: {range}',
  'review.hardness.rangeShort': '{species} ({range})',
  'review.hardness.measure.one': '{water}, {range}',
  'review.hardness.measure.many': '{water}, {count} species out of range: {ranges}',
  'review.hardness.action': 'Choose species suited to this water (Settings, Population)',
  'review.temperature.title': 'Temperature to correct',
  'review.temperature.measure': 'Water at {value} °C for {expected} °C expected',
  'review.temperature.action': 'Set the heater (Settings, Water and equipment)',
  'review.fry.title': 'Fry without enough shelter',
  'review.fry.measure.one':
    '{sheltered} fry out of {fry} sheltered by plants: about {cover} cm² of foliage within {radius} cm of a fry is needed to hide it from the adults (game approximation)',
  'review.fry.measure.many':
    '{sheltered} fry out of {fry} sheltered by plants: about {cover} cm² of foliage within {radius} cm of a fry is needed to hide it from the adults (game approximation)',
  'review.fry.action': 'Plant dense clumps near the fry or let the plants grow (Settings, Decor)',
};
