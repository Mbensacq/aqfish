import type { GESTURES_FR } from './catalog-gestures-fr';

/**
 * Catalogue anglais des messages des gestes de soin (points blancs #1082, autres produits du
 * panneau « Soins » #1102) : mêmes clés que `catalog-gestures-fr.ts`. Les références (Merck,
 * UF/IFAS, notice) ne se traduisent pas ; les nombres à virgule des traitements sont insérés par
 * la simulation, le pH prend le point décimal (`ph.value`).
 */
export const GESTURES_EN: Readonly<Record<keyof typeof GESTURES_FR, string>> = {
  'treatmentGesture.sentences': '{first} {second}',
  'treatmentGesture.list': '{first}, {second}',
  'treatmentGesture.who.amphibians': 'amphibians (their skin absorbs the products)',
  'treatmentGesture.who.invertebrates': 'invertebrates',
  'treatmentGesture.who.both': '{first} and {second}',
  'treatmentGesture.toxic.sel':
    'Salt refused: toxic to {who}; present: {species}. Treat the fish separately; see the “Products and treatments” page of the wiki.',
  'treatmentGesture.toxic.medicament':
    'Medication refused: toxic to {who}; present: {species}. Treat the fish separately; see the “Products and treatments” page of the wiki.',
  'treatmentGesture.invalidDose': 'Invalid dose: a positive amount is expected.',
  'treatmentGesture.noPatient':
    'No sick animal: no treatment to give (a needless product wears the fish down).',
  'treatmentGesture.finRot.medicament':
    'Medication refused: it does not cure frayed fins; the cause is the water. Change part of the water.',
  'treatmentGesture.finRot.sel':
    'Salt refused: it does not cure frayed fins; the cause is the water. Change part of the water.',
  'treatmentGesture.finRot.chaleur':
    'Heat refused: it does not cure frayed fins; the cause is the water. Change part of the water.',
  'treatmentGesture.salt.overdose':
    'Overdose refused: {salt} g/L would exceed the 5 g/L of the treatment (Merck); see the “Products and treatments” page of the wiki.',
  'treatmentGesture.salt.dose': 'Salt: {salt} g/L.',
  'treatmentGesture.salt.tooLittle': 'It takes 5 g/L to work.',
  'treatmentGesture.salt.tooCold': 'Salt only works at 24 °C or more (Merck).',
  'treatmentGesture.salt.sensitive':
    'Caution: {species} tolerate salt poorly (tetras: UF/IFAS; others: not verified).',
  'treatmentGesture.medication.overdose':
    'Overdose refused: the previous dose is still working ({current} dose); dose again the next day at the earliest, every other day (leaflet).',
  'treatmentGesture.medication.added':
    'Dose added ({medication} in the water): dose again every other day, until the end.',
  'treatmentGesture.heat.ceiling':
    'Heat refused: any higher, the water would leave the tolerated range.',
  'treatmentGesture.heat.ceiling.species':
    'Heat refused: any higher, the water would leave the tolerated range ({species}: {ceiling} °C).',
  'treatmentGesture.heat.tooFast':
    'Heat refused: wait for the water to reach {target} °C; a sudden change stresses the fish.',
  'treatmentGesture.heat.set':
    'Heater: {set} °C. Warmer, the parasite cycle gets shorter, and so does the treatment.',
  'treatmentGesture.heat.reached': 'Ceiling reached.',
  'treatmentGesture.heat.reached.species': 'Ceiling reached ({species}: {ceiling} °C).',
  'treatmentGesture.warning.velvet':
    'Velvet: salt and heat do not cure it; only the medication makes it recede (game approximation).',
  'treatmentGesture.warning.fungus':
    'Fungus: salt and heat do not cure it; medication and clean water (game approximation).',
  'treatmentGesture.warning.dropsy':
    'Dropsy: neither salt, nor heat, nor this medication cures it; clean water and quarantine (game approximation).',
  'treatmentGesture.warning.carbon':
    'Activated carbon present: it removes the medication from the water. Remove it during the treatment.',
  'treatmentGesture.conditioner.invalidDose': 'Invalid conditioner dose.',
  'treatmentGesture.conditioner.noChlorine':
    'No chlorine in the water: the conditioner would do nothing (see the “Products and treatments” page of the wiki).',
  'treatmentGesture.conditioner.chlorine':
    'Chlorine neutralized (see the “Products and treatments” page of the wiki).',
  'treatmentGesture.conditioner.ammonia':
    'Chlorine neutralized, ammonia bound for two days: it is still measured, the filter must keep up (see the “Products and treatments” page of the wiki).',
  'treatmentGesture.carbon.removed': 'Activated carbon removed from the filter.',
  'treatmentGesture.carbon.added':
    'Activated carbon in the filter: it removes medications and the tannin color.',
  'treatmentGesture.ph.value': '{units}.{tenths}',
  'treatmentGesture.ph.set': 'pH: {ph}.',
  'treatmentGesture.ph.limit': 'Dose refused: the pH is already at its limit ({ph}).',
  'treatmentGesture.ph.tooSoon': 'Dose refused: wait before correcting the pH again. {warning}',
  'treatmentGesture.ph.warning':
    'Avoid sudden changes: at most 0.3 pH per day, they stress the animals.',
  'treatmentGesture.starter.invalidDose': 'Invalid starter dose.',
  'treatmentGesture.starter.matureFilter':
    'Filter already mature: the bacteria starter would do nothing (see the “Products and treatments” page of the wiki).',
  'treatmentGesture.starter.stillActive': 'Starter still active: wait before adding more.',
  'treatmentGesture.starter.dosed':
    'Bacteria starter added: the filter ({percent}% effective) matures faster, with no immediate effect on the water (see the “Products and treatments” page of the wiki).',
};
