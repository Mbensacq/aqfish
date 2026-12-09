/**
 * Catalogue français des noms d'espèces et du cartel du wiki (#1069, ADR 0212) : partie de
 * `catalog-fr.ts`, fusionnée dans `FR`. Noms affichés de `sim/species.ts`
 * (`speciesText.name.<espèce>`) et phrases du cartel de `sim/species-wiki.ts`
 * (`speciesText.cartel.*`), mot pour mot (un test le vérifie) : la simulation garde les siens
 * (recherche, sauvegardes, tests, empreintes).
 */
export const SPECIES_FR = {
  'speciesText.name.neon': 'Néon',
  'speciesText.name.guppy': 'Guppy',
  'speciesText.name.corydora': 'Corydora',
  'speciesText.name.koi': 'Koï',
  'speciesText.name.axolotl': 'Axolotl',
  'speciesText.name.grenouille': 'Sonneur oriental',
  'speciesText.name.triton': 'Triton à ventre de feu',
  'speciesText.name.clown': 'Poisson-clown',
  'speciesText.name.chirurgien': 'Chirurgien bleu',
  'speciesText.name.rasbora': 'Rasbora arlequin',
  'speciesText.name.tetra': 'Tétra citron',
  'speciesText.name.kuhli': 'Loche kuhli',
  'speciesText.name.gourami': 'Gourami nain',
  'speciesText.name.platy': 'Platy',
  'speciesText.name.danio': 'Danio zébré',
  'speciesText.name.ancistrus': 'Ancistrus commun',
  'speciesText.name.otocinclus': 'Otocinclus',
  'speciesText.name.braise': 'Tétra braise',
  'speciesText.name.molly': 'Molly',
  'speciesText.name.miel': 'Gourami miel',
  'speciesText.name.chromis': 'Chromis vert',
  'speciesText.name.gobie': 'Gobie à crevette jaune',
  'speciesText.name.gramma': 'Gramma royal',
  'speciesText.name.crevette': 'Crevette nettoyeuse',
  'speciesText.name.blennie': 'Blennie bicolore',
  'speciesText.name.xipho': 'Xipho',
  'speciesText.name.cerise': 'Crevette cerise',
  'speciesText.name.neritine': 'Néritine zèbre',
  'speciesText.name.rouge': 'Poisson rouge',
  'speciesText.name.nuage': 'White cloud',
  'speciesText.cartel.group':
    'Adulte : {size}. Eau à {temperature}, pH {ph}. En groupe de {group} au moins, {liters} conseillés.',
  'speciesText.cartel.alone':
    'Adulte : {size}. Eau à {temperature}, pH {ph}. Peut vivre seul, {liters} conseillés.',
} as const;
