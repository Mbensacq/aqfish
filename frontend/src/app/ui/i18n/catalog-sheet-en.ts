import type { SHEET_FR } from './catalog-sheet-fr';

/**
 * Catalogue anglais de la fiche des espèces (#1068) : mêmes clés que `catalog-sheet-fr.ts`. Les
 * noms scientifiques et de produits, les références des sources, les noms d'espèces de la ligne
 * « À éviter avec » et le statut légal (`sim/species-legal.ts`) restent tels quels (#1028).
 */
export const SHEET_EN: Readonly<Record<keyof typeof SHEET_FR, string>> = {
  'sheetText.label.adultSize': 'Adult size',
  'sheetText.label.temperaturePreferred': 'Preferred temperature',
  'sheetText.label.temperatureTolerated': 'Tolerated temperature',
  'sheetText.label.phPreferred': 'Preferred pH',
  'sheetText.label.phTolerated': 'Tolerated pH',
  'sheetText.label.diet': 'Diet',
  'sheetText.label.temperament': 'Temperament',
  'sheetText.label.minGroup': 'Minimum group',
  'sheetText.label.minLiters': 'Recommended volume',
  'sheetText.label.avoid': 'Avoid with',
  'sheetText.label.legal': 'Legal status in France',
  'sheetText.label.behavior': 'Behavior',
  'sheetText.label.hardness.gh': 'Hardness (GH)',
  'sheetText.label.hardness.kh': 'Carbonate hardness (KH)',
  'sheetText.label.lifespan': 'Lifespan',
  'sheetText.label.ammonia': 'Ammonia (game thresholds)',
  'sheetText.label.nitrite': 'Nitrite (game thresholds)',
  'sheetText.label.nitrate': 'Nitrate (game thresholds)',
  'sheetText.diet.omnivore': 'omnivore',
  'sheetText.diet.carnivore': 'carnivore',
  'sheetText.diet.herbivore': 'herbivore',
  'sheetText.temperament.paisible': 'peaceful',
  'sheetText.temperament.territorial': 'territorial',
  'sheetText.temperament.predateur': 'preys on smaller fish',
  'sheetText.behavior.digs': 'sifts the sand for fallen food',
  'sheetText.behavior.digsHeadDown': 'digs the bottom head down, tail up, for fallen food',
  'sheetText.behavior.grazes': 'grazes algae off the glass',
  'sheetText.behavior.territory': 'defends a small territory without hurting its neighbors',
  'sheetText.behavior.courts':
    'the male courts the females: he swims alongside them and quivers, tail fanned out',
  'sheetText.behavior.watches':
    'watches from the mouth of its burrow, head out, and darts at food close by',
  'sheetText.behavior.pecks': 'pecks at algae, tilted nose-first against the rocks',
  'sheetText.value.size': '{size} cm',
  'sheetText.value.alone': 'can live alone',
  'sheetText.value.group': '{count} individuals',
  'sheetText.value.liters': '{liters} L',
  'sheetText.value.milieuLiters': '{liters} L of habitat',
  'sheetText.value.avoidNone': 'no species in the game',
  'sheetText.value.lifespan': '{years} years',
  'sheetText.value.lifespanRange': '{min} to {max} years',
  'sheetText.value.threshold': 'watch from {watch}, bad water from {bad} mg/L (all species)',
  'sheetText.status.source': 'Source: {reference}',
  'sheetText.status.approximation': 'Game approximation',
  'sheetText.status.threshold': 'Game approximation (ADR 0052)',
  'sheetText.status.legal': '{status}; {confidence}',
  'sheetText.decimal': '.',
  'sheetText.note.milieu':
    'Volume counted over the whole habitat, bank included: {first} L for one adult, {extra} L per extra adult, {min} L at least',
  'sheetText.note.neon.1':
    'Farmed neons are more adaptable than wild ones, which come from streams of acidic, very soft water',
  'sheetText.note.guppy.1':
    'Breeding: livebearer; a female fed in healthy water gives birth to 2 to 6 fry, which grow up hidden in the plants in three stages, pale then colored, and breed as adults',
  'sheetText.note.corydora.1':
    'Breeding: egg layer; a group fed in healthy water lays 4 to 10 eggs on the glass and the plants; the adults eat those on the glass, the others hatch into fry',
  'sheetText.note.corydora.2':
    'Breathing: now and then it darts to the surface to gulp a bubble of air, then dives straight back to the bottom',
  'sheetText.note.koi.1':
    'Unverified sheet: no numeric parameter confirmed (FishBase and a veterinary source still to consult)',
  'sheetText.note.grenouille.1':
    'Semi-aquatic: about a quarter of dry bank, shallow water (around ten cm)',
  'sheetText.note.grenouille.2':
    'Species chosen for lack of a verified frog or toad in the project documentation: parameters to cross-check',
  'sheetText.note.triton.1': 'No fish; avoid temperatures above 23 °C; prefer captive-bred animals',
  'sheetText.note.triton.2':
    'Breeding: from March to July, between 15 and 23 °C, the female lays her eggs one by one and folds an aquatic plant leaf over each; in the game (approximation), a fed pair lays one egg at a time in a free plant leaf, and the larva is not simulated',
  'sheetText.note.clown.1':
    'Does very well without an anemone; host anemones are not recommended for beginners',
  'sheetText.note.clown.2':
    'Breeding: monogamous pair, eggs guarded by the male; in the game, a small orange clutch near the anemone, guarded by a clownfish until hatching, whose larvae drift away with the plankton (game approximation)',
  'sheetText.note.chirurgien.1':
    'Not for beginners: 31 cm as an adult, 300 L at least, animals mostly wild-caught',
  'sheetText.note.kuhli.1':
    'Hides in the sand and among roots: fine substrate and hiding places are essential',
  'sheetText.note.gourami.1':
    'A pair rather than a group; the male is sometimes aggressive toward other labyrinth fish',
  'sheetText.note.gourami.2':
    'Breathing: a labyrinth fish, it regularly rises to touch the surface and breathe air, then swims on',
  'sheetText.note.platy.1':
    'Several females per male, otherwise he harasses them; fairly hard water (pH 7 to 8.2)',
  'sheetText.note.platy.2':
    'Breeding: livebearer; a female fed in healthy water gives birth to 2 to 6 fry, which grow up hidden in the plants in three stages; gestation time is the game one',
  'sheetText.note.ancistrus.1':
    'Does not live on algae alone: varied diet with vegetables; territorial toward its own kind',
  'sheetText.note.otocinclus.1':
    'Not for a new tank: animals almost all wild-caught, fragile on arrival; mature, planted tank rich in algae',
  'sheetText.note.braise.1': 'Very peaceful but tiny: avoid with boisterous or much larger fish',
  'sheetText.note.molly.1':
    'Hard, alkaline water (pH 7 to 8.5, 15 to 30 °dGH): not recommended in an ordinary community tank; farmed strains are often fragile',
  'sheetText.note.molly.2':
    'Hybridizes with the sailfin molly (P. latipinna): only one of the two species per tank',
  'sheetText.note.molly.3':
    'Breeding: livebearer; a female fed in hard, healthy water gives birth to 2 to 6 fry, which grow up hidden in the plants in three stages; gestation time is the game one',
  'sheetText.note.miel.1':
    'Slow and easily intimidated: avoid territorial or aggressive species; plant cover at the surface and a lid (it jumps)',
  'sheetText.note.miel.2':
    'Breathing: a labyrinth fish, it regularly rises to touch the surface and breathe air, then swims on',
  'sheetText.note.chromis.1': 'Lives in a group; prey for large predatory fish',
  'sheetText.note.gobie.1': 'Lives in a burrow it shares with an Alpheus shrimp: deep sand needed',
  'sheetText.note.gramma.1':
    'Territorial among the rocks; aggressive toward its neighbors in a small tank',
  'sheetText.note.crevette.1':
    'Cleans fish of their parasites; no more than two per tank, they kill each other when molting',
  'sheetText.note.crevette.2':
    'Sensitive to salinity changes: slow acclimation; never salt or medication',
  'sheetText.note.blennie.1': 'Solitary; lives in abandoned tubes on algae-covered rocks',
  'sheetText.note.xipho.1':
    'Tank at least 90 cm long; a single male in a small tank, males fight; more females than males',
  'sheetText.note.xipho.2':
    'Community fish, but not with very small species: eats fry and dwarf shrimp',
  'sheetText.note.xipho.3':
    'Hard water (pH 7 to 8, 8 to 20 °dH); potential pest outside its range: never release',
  'sheetText.note.cerise.1': 'Only with small peaceful fish: larger tankmates take it for a snack',
  'sheetText.note.cerise.2': 'Does not tolerate copper-based medications or high nitrates',
  'sheetText.note.neritine.1':
    'Hard, alkaline water (pH 7.2 to 8.2) to protect the shell; does not tolerate copper; keep the tank well covered, it climbs out of the water',
  'sheetText.note.neritine.2':
    'Breeding: small, hard white capsules stuck to the decor, which do not hatch in fresh water; in the game (approximation), a fed pair between 22 and 26 °C sticks a few on the rocks each period, and they fade without hatching',
  'sheetText.note.rouge.1':
    'Coldwater fish: no heater, not with tropical fish; pond at least 60 cm deep in places',
  'sheetText.note.rouge.2':
    'Large adult: 100 L for the first, 50 L more per adult; never release into the wild',
  'sheetText.note.rouge.3':
    'Breeding: spawns from 15 °C, when the water warms up; eggs laid among aquatic plants, hatching in 48 to 72 h; in the game, the fed group spawns under the water lilies or at the foot of plants, and the adults eat the eggs they come across',
  'sheetText.note.nuage.1': 'Cool-water fish: no heater; constant warmth shortens its life',
  'sheetText.note.nuage.2': 'Not with goldfish, which end up eating it',
  'sheetText.note.nuage.3':
    'Rare in the wild (China, Vietnam); animals on sale are all captive-bred: never release into the wild',
};
