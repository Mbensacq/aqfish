/**
 * Catalogue français des précisions des références de sources (#1094, ADR 0212) : partie de
 * `catalog-fr.ts`, fusionnée dans `FR`. Les références des statuts de sourçage de
 * `sim/species-sheet.ts` et de ses voisins (« Source : … ») gardent leurs précisions
 * françaises ; `ui/source-text/source-notes.ts` remplace chacune par sa clé
 * `sourceNote.<précision>`, dont le français est, mot pour mot, le fragment de `sim/` (un test
 * vérifie que chaque fragment y figure). Les adresses web, noms de sources et nombres restent
 * tels quels ; le titre officiel d'un texte réglementaire français (« arrêté du … ») et les
 * catégories qu'il cite (« Autres Anoures ») ne se traduisent pas.
 *
 * `sourceText.range`, `sourceText.colon` et `sourceText.semicolon` composent les plages
 * (« 5 à 19 ») et la ponctuation (« FishBase : … ; … ») selon la langue.
 */
export const SOURCES_FR = {
  'sourceText.range': '{min} à {max}',
  'sourceText.colon': '{left} : {right}',
  'sourceText.semicolon': '{left} ; {right}',

  // Mots et tournures partagés par plusieurs références.
  'sourceNote.secondary': 'secondaire',
  'sourceNote.secondarySources': 'sources secondaires',
  'sourceNote.otherSources': "d'autres sources",
  'sourceNote.disagreement': 'désaccord',
  'sourceNote.according': 'selon',
  'sourceNote.about': 'environ',
  'sourceNote.upTo': "jusqu'à",
  'sourceNote.orMore': 'et plus',
  'sourceNote.totalLength': 'longueur totale',
  'sourceNote.standardLength': 'longueur standard',
  'sourceNote.wholeHabitat': 'milieu entier',
  'sourceNote.inTank': 'en bac',
  'sourceNote.inWild': 'en nature',
  'sourceNote.viaDocumentation': '(via la documentation du projet)',
  'sourceNote.annex': 'annexe',
  'sourceNote.viaRetailer': 'via un revendeur',
  'sourceNote.reviewCiting': 'synthèse citant',
  'sourceNote.trophicLevel': 'niveau trophique',

  // Groupes et couples.
  'sourceNote.atLeast6': '6 au moins',
  'sourceNote.atLeast5or6': '5 ou 6 au moins',
  'sourceNote.atLeast8to10': '8 à 10 au moins',
  'sourceNote.atLeast30Gallons': '30 gallons au moins',
  'sourceNote.pair': 'un couple',
  'sourceNote.forPair': 'pour un couple',
  'sourceNote.alonePair': 'seul ou en couple',
  'sourceNote.bestPair': 'au mieux en couple',
  'sourceNote.onePair': 'un sujet ou un couple',
  'sourceNote.pairGroup': 'un couple ou un petit groupe',
  'sourceNote.veryActive': 'espèce très active',

  // Volumes.
  'sourceNote.goldfishVolume': '100 L pour un adulte, 50 L par adulte en plus',
  'sourceNote.goldfishAlone': 'peut vivre seul : 100 L pour un adulte',
  'sourceNote.toadPairMax': '10 gallons pour un couple au plus, milieu entier',
  'sourceNote.toadPair': '10 gallons pour un couple, soit 18,9 L par sonneur',
  'sourceNote.toadFive': '15 gallons pour cinq adultes',
  'sourceNote.newtOne': '15 gallons pour un triton, milieu entier',
  'sourceNote.newtTwo': '20 gallons pour deux : 5 gallons par triton de plus, milieu entier',

  // Tailles.
  'sourceNote.adultSize': 'taille adulte',
  'sourceNote.goldfishSize': 'jusqu’à 25 cm environ en aquarium',
  'sourceNote.swordtailSize': 'longueur totale du mâle, épée comprise',
  'sourceNote.whiteCloudSize': '4,0 cm LT ; 40 mm LS pour Seriously Fish',

  // Alimentation.
  'sourceNote.diet': 'alimentation',
  'sourceNote.planktivore': 'planctonophage : zooplancton, crustacés',
  'sourceNote.plankton': 'phytoplancton, zooplancton, algues',
  'sourceNote.zooplanktonDetritus': 'zooplancton et détritus',
  'sourceNote.wormsCrustaceans': 'vers, crustacés, insectes et végétaux',
  'sourceNote.wormsInsects': 'vers, insectes, crustacés',
  'sourceNote.smallPrey': 'insectes, vers, petites proies',
  'sourceNote.grazesAlgae': 'broute les algues, accepte flocons et congelés',
  'sourceNote.algaeWafers': 'pastilles d’algues, spiruline, légumes',
  'sourceNote.pellets': 'granulés, flocons, aliments congelés ou vivants',
  'sourceNote.mostlyPlants': 'surtout végétal',
  'sourceNote.microPredator': 'micro-prédateur',
  'sourceNote.omnivorePlants': 'omnivore, part végétale importante',
  'sourceNote.probablyOmnivore': '« probablement omnivore »',

  // Milieu, récif, reproduction, statut.
  'sourceNote.terrariumTemperature': 'température du terrarium',
  'sourceNote.semiAquatic': 'milieu semi-aquatique',
  'sourceNote.reefAlkalinity': 'alcalinité du récif',
  'sourceNote.reefParameters': 'paramètres de récif généraux',
  'sourceNote.eggs': 'rythme et nombre d’œufs : approximation de jeu',
  'sourceNote.dataDeficient': 'UICN « données insuffisantes »',
  'sourceNote.legalUnverified': 'application à Bombina orientalis non vérifiée',

  // Espèces nommées en français.
  'sourceNote.neon': 'néon',
  'sourceNote.koi': 'koï',
} as const;
