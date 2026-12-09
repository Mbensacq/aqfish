import type { CARE_FR } from './catalog-care-fr';

/**
 * Catalogue anglais du statut légal et des soins des espèces (#1070) : mêmes clés que
 * `catalog-care-fr.ts`. Les textes de loi, les organismes (DDPP, CITES, OATA), les références
 * et les noms scientifiques restent tels quels ; l'annexe 2 est celle de l'arrêté français cité
 * dans la référence (#1028).
 */
export const CARE_EN: Readonly<Record<keyof typeof CARE_FR, string>> = {
  'legalText.regime.sansFormalite': 'no formality required',
  'legalText.regime.sansFormaliteMax': 'no formality required up to {count} animals',
  'legalText.regime.declaration': 'declaration before acquisition',
  'legalText.regime.certificat': 'certificate of competence from the first animal',
  'legalText.regime.interdit': 'keeping prohibited',
  'legalText.regime.aVerifier': 'status not established',
  'legalText.join': '{first}; {next}',
  'legalText.ddpp': 'to be checked with the DDPP (French veterinary services)',
  'legalText.confidence.elevee': 'high confidence',
  'legalText.confidence.moyenne': 'medium confidence',
  'legalText.confidence.faible': 'low confidence',
  'legalText.confidence.nonVerifie': 'not verified',
  'legalText.note.annexe': 'no line of annex 2 checked',
  'legalText.note.domestique': 'status of the domestic form not checked',
  'legalText.note.caudata': 'certificate of competence beyond that; never release into the wild',
  'legalText.note.anoures':
    'certificate of competence beyond that; Bombina variegata (native) excluded; never release into the wild',
  'legalText.note.triton':
    'certificate of competence beyond that; prefer captive-bred animals; never release into the wild',
  'legalText.note.otocinclus':
    'no line of annex 2 checked; nearly all animals are taken from the wild',
  'legalText.note.elevages': 'no line of annex 2 checked; animals in the trade are captive-bred',
  'legalText.note.chromis':
    'no line of annex 2 or of CITES checked; origin of animals in the trade not checked',
  'legalText.note.gobie':
    'no line of annex 2 or of CITES checked; captive-bred stock exists, origin of animals not checked',
  'legalText.note.gramma':
    'no line of annex 2 or of CITES checked; bred in captivity, prefer these animals',
  'legalText.note.crevette':
    'no line of annex 2 or of CITES checked; breeding possible but rare in the trade, origin of animals not checked',
  'legalText.note.blennie':
    'no line of annex 2 or of CITES checked (FishBase: CITES “not evaluated”); origin of animals not checked',
  'legalText.note.xipho':
    'no line of annex 2 or of the Union list checked; animals in the trade mostly captive-bred; potential pest outside its range (FishBase): never release into the wild',
  'legalText.note.cerise':
    'no line of annex 2 or of the Union list checked; origin of animals not checked; never release into the wild',
  'legalText.note.rouge':
    'status of the domestic form not checked; never release into the wild (OATA)',
  'legalText.note.nuage':
    'no line of annex 2 or of the Union list checked; not covered by CITES (FishBase); animals on sale all captive-bred (Seriously Fish); never release into the wild',
  'legalText.note.neritine':
    'no line of annex 2 or of the Union list checked; probably wild-caught (does not breed in fresh water), origin not checked',
  'careText.label.foods': 'Food',
  'careText.label.frequency': 'Frequency',
  'careText.label.quantity': 'Safe amount',
  'careText.label.zone': 'Where it feeds in the game',
  'careText.foods.neon': 'omnivorous micropredator; exact foods not checked',
  'careText.foods.guppy': 'omnivore; in the wild, mostly algal debris; also eats eggs and fry',
  'careText.foods.corydora':
    'good-quality sinking dry food and small live or frozen prey; it is not a “cleaner”: it needs its own food',
  'careText.foods.koi': 'omnivore; exact foods not checked (FishBase to consult)',
  'careText.foods.axolotl': 'carnivore; exact foods not checked',
  'careText.foods.grenouille': 'insects, worms, small prey',
  'careText.foods.triton': 'worms, insects, crustaceans',
  'careText.foods.clown': 'omnivore; exact foods not checked',
  'careText.foods.chirurgien': 'zooplankton and algae',
  'careText.foods.rasbora':
    'micropredator of small insects; in the tank, dry food and live or frozen prey (daphnia, brine shrimp)',
  'careText.foods.tetra':
    'probably omnivorous: small invertebrates, crustaceans, filamentous algae, fallen fruit',
  'careText.foods.kuhli':
    'micropredator that sifts the sand; sinking dry food and live or frozen prey (daphnia, bloodworm)',
  'careText.foods.gourami': 'omnivore; a good-quality dry food as the staple',
  'careText.foods.platy': 'not fussy: dry, frozen or live foods',
  'careText.foods.danio':
    'micropredator in the wild; in the tank, good-quality dry food and small live or frozen prey (daphnia, brine shrimp, bloodworm)',
  'careText.foods.ancistrus':
    'varied diet: sinking dry foods, frozen prey, fresh vegetables and fruit; cannot live on algae alone',
  'careText.foods.otocinclus':
    'mostly plant matter: algae in the tank, blanched vegetables, algae-based dry foods; little prey',
  'careText.foods.braise':
    'fine dry foods, and small live or frozen prey every day (brine shrimp nauplii, moina)',
  'careText.foods.molly':
    'omnivore: good-quality dry food, algae wafers, largely plant matter (blanched spinach, vegetable flakes)',
  'careText.foods.miel':
    'dry foods, and small live or frozen prey regularly (daphnia, brine shrimp, bloodworm)',
  'careText.foods.chromis': 'phytoplankton, zooplankton, algae, copepods and amphipods',
  'careText.foods.gobie':
    'pellets and flakes once weaned; frozen invertebrates (marine plankton, mysis, brine shrimp, chopped squid)',
  'careText.foods.gramma':
    'zooplankton and small crustaceans; in the wild, also parasites of other fish',
  'careText.foods.crevette':
    'mysis, brine shrimp, copepods, krill, fish eggs, flakes and pellets; in the wild, parasites, dead skin and detritus',
  'careText.foods.blennie': 'mostly plant matter: algae and detritus (trophic level 2.0)',
  'careText.foods.xipho':
    'flakes (including vegetable ones), pellets, algae wafers and frozen prey (mosquito larvae, brine shrimp, daphnia); grazes algae and biofilm',
  'careText.foods.cerise':
    'grazes algae; also flakes, pellets, algae wafers, frozen foods and blanched spinach',
  'careText.foods.neritine':
    'algae and spirulina wafers, vegetables (cucumber, blanched spinach); few protein-rich foods',
  'careText.foods.rouge':
    'pellets, sticks, flakes, frozen or live foods; in late autumn, a wheat-germ food lower in protein',
  'careText.foods.nuage':
    'flakes, micro-pellets and small frozen foods (daphnia, brine shrimp, mosquito larvae, cyclops)',
  'careText.frequency.fish': 'once or twice a day, one fasting day a week is possible',
  'careText.frequency.amphibian': 'two or three times a week for an adult',
  'careText.frequency.coldWater': 'depends on water temperature: less often when it is cold',
  'careText.quantity':
    'what is eaten in about two minutes; remove leftovers, which pollute the water',
  'careText.zone.bottom': 'bottom',
  'careText.zone.middle': 'mid-water',
  'careText.zone.surface': 'surface',
  'careText.zone.all': 'the whole water column',
  'careText.zone.pair': '{first} and {second}',
  'careText.reason.predator': '{big} eat or injure {small}',
  'careText.reason.predatorSmaller': '{big} eat or injure {small}, which are smaller',
  'careText.reason.predatorSmallerFeminine': '{big} eat or injure {small}, which are smaller',
  'careText.reason.territorial': 'two territorial species: they fight over space',
  'careText.reason.temperature':
    'one lives in cold water, the other in tropical water: no common temperature',
  'careText.reason.compatible': 'no temperament conflict ({first} and {second})',
  'careText.temperament.paisible': 'peaceful',
  'careText.temperament.territorial': 'territorial',
  'careText.temperament.predateur': 'predator',
  'careText.plural.neon': 'neon tetras',
  'careText.plural.guppy': 'guppies',
  'careText.plural.corydora': 'peppered corys',
  'careText.plural.koi': 'koi',
  'careText.plural.axolotl': 'axolotls',
  'careText.plural.grenouille': 'oriental fire-bellied toads',
  'careText.plural.triton': 'Chinese fire-bellied newts',
  'careText.plural.clown': 'clownfish',
  'careText.plural.chirurgien': 'blue tangs',
  'careText.plural.rasbora': 'harlequin rasboras',
  'careText.plural.tetra': 'lemon tetras',
  'careText.plural.kuhli': 'kuhli loaches',
  'careText.plural.gourami': 'dwarf gouramis',
  'careText.plural.platy': 'platies',
  'careText.plural.danio': 'zebra danios',
  'careText.plural.ancistrus': 'bristlenose plecos',
  'careText.plural.otocinclus': 'otocinclus',
  'careText.plural.braise': 'ember tetras',
  'careText.plural.molly': 'mollies',
  'careText.plural.miel': 'honey gouramis',
  'careText.plural.chromis': 'green chromis',
  'careText.plural.gobie': 'yellow watchman gobies',
  'careText.plural.gramma': 'royal grammas',
  'careText.plural.crevette': 'cleaner shrimp',
  'careText.plural.blennie': 'bicolor blennies',
  'careText.plural.xipho': 'swordtails',
  'careText.plural.cerise': 'cherry shrimp',
  'careText.plural.neritine': 'zebra nerite snails',
  'careText.plural.rouge': 'goldfish',
  'careText.plural.nuage': 'White Cloud Mountain minnows',
  'careText.compare.temperature': 'Temperature',
  'careText.compare.ph': 'pH',
  'careText.compare.unknown': 'unknown',
  'careText.fit.inRange': 'in range',
  'careText.fit.borderline': 'borderline',
  'careText.fit.outOfRange': 'out of range',
  'careText.rangeLabel.preferred': 'Preferred',
  'careText.rangeLabel.single': 'Range',
  'careText.rangeName.preferred': 'preferred range',
  'careText.rangeName.single': 'range',
  'careText.gap.unknown': 'tank value unknown',
  'careText.gap.above': '{amount} above the {range}',
  'careText.gap.below': '{amount} below the {range}',
  'careText.gap.inside': 'within the {range}',
};
