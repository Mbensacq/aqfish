import type { CONTENT_FR } from './catalog-content-fr';

/**
 * Catalogue anglais de la pharmacie, des nourritures, du partage par lien et de la sauvegarde de
 * la pièce (#1055) : mêmes clés que `catalog-content-fr.ts`. Les noms de sources et les valeurs
 * insérées par la simulation (texte du schéma lu) restent tels quels (#1028).
 */
export const CONTENT_EN: Readonly<Record<keyof typeof CONTENT_FR, string>> = {
  'pharmacyText.status.disponible': 'Available',
  'pharmacyText.status.enCours': 'In progress',
  'pharmacyText.status.termine': 'Done',
  'pharmacyText.where.water': 'Settings, Care and products',
  'pharmacyText.where.care': 'Settings, Care and products (sick animal)',
  'pharmacyText.product.conditionneur.label': 'Water conditioner',
  'pharmacyText.product.conditionneur.use': 'neutralizes chlorine',
  'pharmacyText.product.amorce.label': 'Bacteria starter',
  'pharmacyText.product.amorce.use': 'matures the filter',
  'pharmacyText.product.medicament.label': 'Medication',
  'pharmacyText.product.medicament.use': 'white spot, velvet and fungus',
  'pharmacyText.product.sel.label': 'Salt',
  'pharmacyText.product.sel.use': 'white spot (5 g/L, 24 °C)',
  'pharmacyText.product.charbon.label': 'Activated carbon',
  'pharmacyText.product.charbon.use': 'removes products from the water',
  'pharmacyText.product.regulateurPh.label': 'pH regulator',
  'pharmacyText.product.regulateurPh.use': 'adjusts the pH step by step',
  'pharmacyText.product.catappa.label': 'Catappa leaves',
  'pharmacyText.product.catappa.use': 'gently acidify the water',
  'pharmacyText.advice.changeWater': 'change the water (Settings, Water and equipment)',
  'pharmacyText.advice.starter.active':
    'Starter already added: the filter is maturing, {changeWater} in the meantime.',
  'pharmacyText.advice.starter.mature':
    'Filter already mature, the starter would not help: {changeWater} and feed less.',
  'pharmacyText.advice.starter':
    'Bacteria starter: the filter matures faster; {changeWater} in the meantime.',
  'pharmacyText.advice.medication.active':
    'Medication already in the water: dose again every two days until cured.',
  'pharmacyText.advice.salt.active':
    'Salt already in the water: raise it to 5 g/L, water at 24 °C at least, until cured.',
  'pharmacyText.advice.medication.orSalt':
    'Medication, one dose every two days (or salt at 5 g/L in water at 24 °C).',
  'pharmacyText.advice.medication.only':
    'Medication, one dose every two days: salt and heat do nothing against it.',
  'pharmacyText.advice.chlorine': 'Water conditioner: it neutralizes chlorine at once.',
  'pharmacyText.advice.carbon':
    'Remove the activated carbon: it removes the medication from the water.',
  'pharmacyText.advice.noProduct': 'No product for this alert: {action}.',
  'foodText.family.seche': 'Floating or sinking',
  'foodText.family.vegetale': 'Plant-based',
  'foodText.family.vivante': 'Frozen or live',
  'foodText.family.invertebres': 'For invertebrates',
  'foodText.kind.paillettes.label': 'Flakes',
  'foodText.kind.paillettes.cartel':
    'Float for a few seconds then sink slowly: fast swimmers get them.',
  'foodText.kind.granulesFlottants.label': 'Floating pellets',
  'foodText.kind.granulesFlottants.cartel': 'Stay at the surface: nothing for bottom fish.',
  'foodText.kind.pastilles.label': 'Algae wafers',
  'foodText.kind.pastilles.cartel':
    'Sink at once and stay on the bottom: for grazers and herbivores.',
  'foodText.kind.granulesCoulants.label': 'Sinking pellets',
  'foodText.kind.granulesCoulants.cartel':
    'Sink at once: the share of bottom fish (corydoras, loaches).',
  'foodText.kind.spiruline.label': 'Spirulina flakes',
  'foodText.kind.spiruline.cartel':
    'Algae flakes that drift down slowly: a plant supplement for every tank.',
  'foodText.kind.legumes.label': 'Blanched vegetables',
  'foodText.kind.legumes.cartel':
    'Scalded zucchini or spinach, laid on the bottom: remove it before it rots.',
  'foodText.kind.artemias.label': 'Brine shrimp',
  'foodText.kind.artemias.cartel':
    'Tiny crustaceans drifting in the water: prey for midwater carnivores.',
  'foodText.kind.daphnies.label': 'Daphnia',
  'foodText.kind.daphnies.cartel': 'Water fleas drifting in midwater: light prey, rich in fiber.',
  'foodText.kind.proies.label': 'Frozen prey (bloodworms)',
  'foodText.kind.proies.cartel': 'Red larvae that sink: rich, for carnivores; they rot quickly.',
  'foodText.kind.crevettes.label': 'Shrimp food',
  'foodText.kind.crevettes.cartel': 'Tiny sinking pellets: for shrimp, a pinch on the bottom.',
  'foodText.kind.calcium.label': 'Calcium supplement',
  'foodText.kind.calcium.cartel':
    'Mineral block that sinks and lasts on the bottom: for snails and their shells.',
  'refusalText.empty': 'empty',
  'refusalText.save.notText': 'the save must be text',
  'refusalText.save.tooLarge': 'file too large ({size} KiB, {max} KiB at most)',
  'refusalText.save.invalidJson': 'this is not a valid JSON file',
  'refusalText.save.unreadable': 'unreadable save',
  'refusalText.save.notObject': 'the save must be a JSON object',
  'refusalText.save.notAqfish': 'this file is not an aqfish save',
  'refusalText.save.unknownVersion':
    'unknown save version ({schema}, version {v1}, {v2} or {v3} expected)',
  'refusalText.share.unreadable': 'unreadable share link',
  'refusalText.share.tooLong': 'link too long ({length} characters, {max} at most)',
  'refusalText.share.noAquarium': 'this link contains no shared aquarium',
  'refusalText.share.unknownVersion':
    'unknown link version ({version}, version {expected} expected): please update the app',
  'refusalText.share.malformed': 'share link truncated or malformed',
  'refusalText.share.unknownCodec': 'unknown link encoding ({codec})',
  'refusalText.share.noData': 'share link truncated (no data)',
  'refusalText.share.badCharacters': 'share link corrupted (invalid characters)',
  'refusalText.share.tooLarge': 'content too large ({max} KiB at most)',
  'refusalText.share.invalidJson': 'link corrupted (invalid JSON content)',
  'refusalText.share.notAqfish': 'this link contains no aqfish aquarium',
  'refusalText.share.unknownContentVersion':
    'unknown content version (version {expected} expected): please update the app',
  'refusalText.share.oneTank': 'a link shares only one tank',
  'refusalText.share.tooManyAnimals': 'too many animals ({animals}, {max} at most)',
  'refusalText.share.unreadableText': 'link corrupted (unreadable text)',
};
