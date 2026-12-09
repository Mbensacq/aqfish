import type { SPECIES_FR } from './catalog-species-fr';

/**
 * Catalogue anglais des noms d'espèces et du cartel du wiki (#1069) : mêmes clés que
 * `catalog-species-fr.ts`. Noms courants en usage en aquariophilie anglophone ; les noms
 * scientifiques restent tels quels (#1028).
 */
export const SPECIES_EN: Readonly<Record<keyof typeof SPECIES_FR, string>> = {
  'speciesText.name.neon': 'Neon tetra',
  'speciesText.name.guppy': 'Guppy',
  'speciesText.name.corydora': 'Peppered cory',
  'speciesText.name.koi': 'Koi',
  'speciesText.name.axolotl': 'Axolotl',
  'speciesText.name.grenouille': 'Oriental fire-bellied toad',
  'speciesText.name.triton': 'Chinese fire-bellied newt',
  'speciesText.name.clown': 'Clownfish',
  'speciesText.name.chirurgien': 'Blue tang',
  'speciesText.name.rasbora': 'Harlequin rasbora',
  'speciesText.name.tetra': 'Lemon tetra',
  'speciesText.name.kuhli': 'Kuhli loach',
  'speciesText.name.gourami': 'Dwarf gourami',
  'speciesText.name.platy': 'Platy',
  'speciesText.name.danio': 'Zebra danio',
  'speciesText.name.ancistrus': 'Bristlenose pleco',
  'speciesText.name.otocinclus': 'Otocinclus',
  'speciesText.name.braise': 'Ember tetra',
  'speciesText.name.molly': 'Molly',
  'speciesText.name.miel': 'Honey gourami',
  'speciesText.name.chromis': 'Green chromis',
  'speciesText.name.gobie': 'Yellow watchman goby',
  'speciesText.name.gramma': 'Royal gramma',
  'speciesText.name.crevette': 'Cleaner shrimp',
  'speciesText.name.blennie': 'Bicolor blenny',
  'speciesText.name.xipho': 'Swordtail',
  'speciesText.name.cerise': 'Cherry shrimp',
  'speciesText.name.neritine': 'Zebra nerite snail',
  'speciesText.name.rouge': 'Goldfish',
  'speciesText.name.nuage': 'White Cloud Mountain minnow',
  'speciesText.cartel.group':
    'Adult: {size}. Water at {temperature}, pH {ph}. In groups of at least {group}, {liters} recommended.',
  'speciesText.cartel.alone':
    'Adult: {size}. Water at {temperature}, pH {ph}. Can live alone, {liters} recommended.',
};
