import type { SOURCES_FR } from './catalog-sources-fr';

/**
 * Catalogue anglais des précisions des références de sources (#1094) : mêmes clés que
 * `catalog-sources-fr.ts`. Le titre officiel d'un texte réglementaire français et les
 * catégories qu'il cite restent en français.
 */
export const SOURCES_EN: Readonly<Record<keyof typeof SOURCES_FR, string>> = {
  'sourceText.range': '{min} to {max}',
  'sourceText.colon': '{left}: {right}',
  'sourceText.semicolon': '{left}; {right}',

  'sourceNote.secondary': 'secondary',
  'sourceNote.secondarySources': 'secondary sources',
  'sourceNote.otherSources': 'other sources',
  'sourceNote.disagreement': 'disagreement',
  'sourceNote.according': 'according to',
  'sourceNote.about': 'about',
  'sourceNote.upTo': 'up to',
  'sourceNote.orMore': 'or more',
  'sourceNote.totalLength': 'total length',
  'sourceNote.standardLength': 'standard length',
  'sourceNote.wholeHabitat': 'whole habitat',
  'sourceNote.inTank': 'in the tank',
  'sourceNote.inWild': 'in the wild',
  'sourceNote.viaDocumentation': '(via the project documentation)',
  'sourceNote.annex': 'annex',
  'sourceNote.viaRetailer': 'via a retailer',
  'sourceNote.reviewCiting': 'review citing',
  'sourceNote.trophicLevel': 'trophic level',

  'sourceNote.atLeast6': 'at least 6',
  'sourceNote.atLeast5or6': 'at least 5 or 6',
  'sourceNote.atLeast8to10': 'at least 8 to 10',
  'sourceNote.atLeast30Gallons': 'at least 30 gallons',
  'sourceNote.pair': 'a pair',
  'sourceNote.forPair': 'for a pair',
  'sourceNote.alonePair': 'alone or as a pair',
  'sourceNote.bestPair': 'best as a pair',
  'sourceNote.onePair': 'one fish or a pair',
  'sourceNote.pairGroup': 'a pair or a small group',
  'sourceNote.veryActive': 'very active species',

  'sourceNote.goldfishVolume': '100 L for one adult, 50 L per extra adult',
  'sourceNote.goldfishAlone': 'can live alone: 100 L for one adult',
  'sourceNote.toadPairMax': '10 gallons for a pair at most, whole habitat',
  'sourceNote.toadPair': '10 gallons for a pair, i.e. 18.9 L per toad',
  'sourceNote.toadFive': '15 gallons for five adults',
  'sourceNote.newtOne': '15 gallons for one newt, whole habitat',
  'sourceNote.newtTwo': '20 gallons for two: 5 gallons per extra newt, whole habitat',

  'sourceNote.adultSize': 'adult size',
  'sourceNote.goldfishSize': 'up to about 25 cm in an aquarium',
  'sourceNote.swordtailSize': 'total length of the male, sword included',
  'sourceNote.whiteCloudSize': '4.0 cm TL; 40 mm SL according to Seriously Fish',

  'sourceNote.diet': 'diet',
  'sourceNote.planktivore': 'planktivore: zooplankton, crustaceans',
  'sourceNote.plankton': 'phytoplankton, zooplankton, algae',
  'sourceNote.zooplanktonDetritus': 'zooplankton and detritus',
  'sourceNote.wormsCrustaceans': 'worms, crustaceans, insects and plants',
  'sourceNote.wormsInsects': 'worms, insects, crustaceans',
  'sourceNote.smallPrey': 'insects, worms, small prey',
  'sourceNote.grazesAlgae': 'grazes on algae, accepts flakes and frozen food',
  'sourceNote.algaeWafers': 'algae wafers, spirulina, vegetables',
  'sourceNote.pellets': 'pellets, flakes, frozen or live food',
  'sourceNote.mostlyPlants': 'mostly plant matter',
  'sourceNote.microPredator': 'micro-predator',
  'sourceNote.omnivorePlants': 'omnivore, large share of plant matter',
  'sourceNote.probablyOmnivore': '“probably omnivorous”',

  'sourceNote.terrariumTemperature': 'terrarium temperature',
  'sourceNote.semiAquatic': 'semi-aquatic habitat',
  'sourceNote.reefAlkalinity': 'reef alkalinity',
  'sourceNote.reefParameters': 'general reef parameters',
  'sourceNote.eggs': 'egg rate and count: game approximation',
  'sourceNote.dataDeficient': 'IUCN “Data Deficient”',
  'sourceNote.legalUnverified': 'application to Bombina orientalis not verified',

  'sourceNote.neon': 'neon tetra',
  'sourceNote.koi': 'koi',
};
