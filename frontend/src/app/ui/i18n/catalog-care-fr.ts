/**
 * Catalogue français du statut légal et des soins des espèces (#1070, ADR 0212) : partie de
 * `catalog-fr.ts`, fusionnée dans `FR`. Textes de `sim/species-legal.ts` (`legalText.*`) et de
 * `sim/species-care.ts` (`careText.*`), mot pour mot (un test le vérifie) : la simulation garde
 * les siens (bilan, tests, empreintes). Les précisions légales et les fréquences de repas sont
 * retrouvées par leur texte français ; la nourriture l'est par espèce
 * (`careText.foods.<espèce>`). Références, noms scientifiques et noms de produits restent tels
 * quels.
 */
export const CARE_FR = {
  'legalText.regime.sansFormalite': 'sans formalité',
  'legalText.regime.sansFormaliteMax': 'sans formalité jusqu’à {count} individus',
  'legalText.regime.declaration': 'déclaration avant l’acquisition',
  'legalText.regime.certificat': 'certificat de capacité dès le premier individu',
  'legalText.regime.interdit': 'détention interdite',
  'legalText.regime.aVerifier': 'statut non établi',
  'legalText.join': '{first} ; {next}',
  'legalText.ddpp': 'à vérifier auprès de la DDPP',
  'legalText.confidence.elevee': 'confiance élevée',
  'legalText.confidence.moyenne': 'confiance moyenne',
  'legalText.confidence.faible': 'confiance faible',
  'legalText.confidence.nonVerifie': 'non vérifié',
  'legalText.note.annexe': 'aucune ligne de l’annexe 2 vérifiée',
  'legalText.note.domestique': 'statut de la forme domestique non vérifié',
  'legalText.note.caudata': 'certificat de capacité au-delà ; ne jamais relâcher',
  'legalText.note.anoures':
    'certificat de capacité au-delà ; Bombina variegata (indigène) exclu ; ne jamais relâcher',
  'legalText.note.triton':
    'certificat de capacité au-delà ; préférer les sujets nés en captivité ; ne jamais relâcher',
  'legalText.note.otocinclus':
    'aucune ligne de l’annexe 2 vérifiée ; sujets presque tous prélevés dans la nature',
  'legalText.note.elevages':
    'aucune ligne de l’annexe 2 vérifiée ; sujets du commerce issus d’élevages',
  'legalText.note.chromis':
    'aucune ligne de l’annexe 2 ni de la CITES vérifiée ; origine des sujets du commerce non vérifiée',
  'legalText.note.gobie':
    'aucune ligne de l’annexe 2 ni de la CITES vérifiée ; existe en élevage, origine des sujets non vérifiée',
  'legalText.note.gramma':
    'aucune ligne de l’annexe 2 ni de la CITES vérifiée ; élevé en captivité, préférer ces sujets',
  'legalText.note.crevette':
    'aucune ligne de l’annexe 2 ni de la CITES vérifiée ; élevage possible mais rare dans le commerce, origine des sujets non vérifiée',
  'legalText.note.blennie':
    'aucune ligne de l’annexe 2 ni de la CITES vérifiée (FishBase : CITES « non évaluée ») ; origine des sujets non vérifiée',
  'legalText.note.xipho':
    'aucune ligne de l’annexe 2 ni de la liste de l’Union vérifiée ; sujets du commerce surtout issus d’élevages ; nuisible potentiel hors de son aire (FishBase) : ne jamais relâcher',
  'legalText.note.cerise':
    'aucune ligne de l’annexe 2 ni de la liste de l’Union vérifiée ; origine des sujets non vérifiée ; ne jamais relâcher',
  'legalText.note.rouge': 'statut de la forme domestique non vérifié ; ne jamais relâcher (OATA)',
  'legalText.note.nuage':
    'aucune ligne de l’annexe 2 ni de la liste de l’Union vérifiée ; hors CITES (FishBase) ; sujets du commerce issus d’élevages (Seriously Fish) ; ne jamais relâcher',
  'legalText.note.neritine':
    'aucune ligne de l’annexe 2 ni de la liste de l’Union vérifiée ; sujets sauvages probables (ne se reproduit pas en eau douce), origine non vérifiée',
  'careText.label.foods': 'Nourriture',
  'careText.label.frequency': 'Fréquence',
  'careText.label.quantity': 'Quantité prudente',
  'careText.label.zone': 'Où elle mange dans le jeu',
  'careText.foods.neon': 'micro-prédateur omnivore ; aliments précis non vérifiés',
  'careText.foods.guppy':
    'omnivore ; dans la nature, surtout des débris d’algues ; mange aussi œufs et alevins',
  'careText.foods.corydora':
    'aliment sec coulant de qualité et petites proies vivantes ou congelées ; ce n’est pas un « nettoyeur » : il doit recevoir sa propre nourriture',
  'careText.foods.koi': 'omnivore ; aliments précis non vérifiés (FishBase à consulter)',
  'careText.foods.axolotl': 'carnivore ; aliments précis non vérifiés',
  'careText.foods.grenouille': 'insectes, vers, petites proies',
  'careText.foods.triton': 'vers, insectes, crustacés',
  'careText.foods.clown': 'omnivore ; aliments précis non vérifiés',
  'careText.foods.chirurgien': 'zooplancton et algues',
  'careText.foods.rasbora':
    'micro-prédateur de petits insectes ; en bac, aliment sec et proies vivantes ou congelées (daphnies, artémias)',
  'careText.foods.tetra':
    'probablement omnivore : petits invertébrés, crustacés, algues filamenteuses, fruits tombés',
  'careText.foods.kuhli':
    'micro-prédateur qui fouille le sable ; aliment sec coulant et proies vivantes ou congelées (daphnies, vers de vase)',
  'careText.foods.gourami': 'omnivore ; un aliment sec de qualité comme base',
  'careText.foods.platy': 'peu difficile : aliments secs, congelés ou vivants',
  'careText.foods.danio':
    'micro-prédateur en nature ; en bac, aliment sec de qualité et petites proies vivantes ou congelées (daphnies, artémias, vers de vase)',
  'careText.foods.ancistrus':
    'régime varié : aliments secs coulants, proies congelées, légumes et fruits frais ; ne vit pas des seules algues',
  'careText.foods.otocinclus':
    'surtout végétal : algues du bac, légumes blanchis, aliments secs à base d’algues ; peu de proies',
  'careText.foods.braise':
    'aliments secs fins, et chaque jour de petites proies vivantes ou congelées (nauplies d’artémias, moinas)',
  'careText.foods.molly':
    'omnivore : aliment sec de qualité, pastilles d’algues, en bonne part végétal (épinards blanchis, flocons végétaux)',
  'careText.foods.miel':
    'aliments secs, et régulièrement de petites proies vivantes ou congelées (daphnies, artémias, vers de vase)',
  'careText.foods.chromis': 'phytoplancton, zooplancton, algues, copépodes et amphipodes',
  'careText.foods.gobie':
    'granulés et flocons après sevrage ; invertébrés congelés (plancton marin, mysis, artémias, calmar haché)',
  'careText.foods.gramma':
    'zooplancton et petits crustacés ; en nature, aussi des parasites d’autres poissons',
  'careText.foods.crevette':
    'mysis, artémias, copépodes, krill, œufs de poisson, flocons et granulés ; en nature, parasites, peau morte et détritus',
  'careText.foods.blennie': 'surtout végétal : algues et détritus (niveau trophique 2,0)',
  'careText.foods.xipho':
    'flocons (dont végétaux), granulés, pastilles d’algues et proies congelées (larves de moustique, artémias, daphnies) ; broute algues et biofilm',
  'careText.foods.cerise':
    'broute les algues ; aussi flocons, granulés, pastilles d’algues, aliments congelés et épinards blanchis',
  'careText.foods.neritine':
    'pastilles d’algues et de spiruline, légumes (concombre, épinards blanchis) ; peu d’aliments riches en protéines',
  'careText.foods.rouge':
    'granulés, bâtonnets, flocons, aliments congelés ou vivants ; en fin d’automne, aliment au germe de blé moins riche en protéines',
  'careText.foods.nuage':
    'flocons, micro-granulés et petits aliments congelés (daphnies, artémias, larves de moustique, cyclops)',
  'careText.frequency.fish': 'une à deux fois par jour, un jour de jeûne par semaine possible',
  'careText.frequency.amphibian': 'deux à trois fois par semaine pour un adulte',
  'careText.frequency.coldWater':
    'selon la température de l’eau : moins souvent quand elle est froide',
  'careText.quantity':
    'ce qui est mangé en deux minutes environ ; retirer les restes, qui polluent l’eau',
  'careText.zone.bottom': 'fond',
  'careText.zone.middle': 'pleine eau',
  'careText.zone.surface': 'surface',
  'careText.zone.all': 'toute la hauteur d’eau',
  'careText.zone.pair': '{first} et {second}',
  'careText.reason.predator': 'les {big} mangent ou blessent les {small}',
  'careText.reason.predatorSmaller': 'les {big} mangent ou blessent les {small}, plus petits',
  'careText.reason.predatorSmallerFeminine':
    'les {big} mangent ou blessent les {small}, plus petites',
  'careText.reason.territorial': 'deux espèces territoriales : elles se disputent l’espace',
  'careText.reason.temperature':
    'l’une vit en eau froide, l’autre en eau tropicale : aucune température commune',
  'careText.reason.compatible': 'aucun conflit de caractère ({first} et {second})',
  'careText.temperament.paisible': 'paisible',
  'careText.temperament.territorial': 'territorial',
  'careText.temperament.predateur': 'prédateur',
  'careText.plural.neon': 'néons',
  'careText.plural.guppy': 'guppys',
  'careText.plural.corydora': 'corydoras',
  'careText.plural.koi': 'koïs',
  'careText.plural.axolotl': 'axolotls',
  'careText.plural.grenouille': 'sonneurs orientaux',
  'careText.plural.triton': 'tritons à ventre de feu',
  'careText.plural.clown': 'poissons-clowns',
  'careText.plural.chirurgien': 'chirurgiens bleus',
  'careText.plural.rasbora': 'rasboras arlequins',
  'careText.plural.tetra': 'tétras citrons',
  'careText.plural.kuhli': 'loches kuhli',
  'careText.plural.gourami': 'gouramis nains',
  'careText.plural.platy': 'platys',
  'careText.plural.danio': 'danios zébrés',
  'careText.plural.ancistrus': 'ancistrus communs',
  'careText.plural.otocinclus': 'otocinclus',
  'careText.plural.braise': 'tétras braise',
  'careText.plural.molly': 'mollys',
  'careText.plural.miel': 'gouramis miel',
  'careText.plural.chromis': 'chromis verts',
  'careText.plural.gobie': 'gobies à crevette jaunes',
  'careText.plural.gramma': 'grammas royaux',
  'careText.plural.crevette': 'crevettes nettoyeuses',
  'careText.plural.blennie': 'blennies bicolores',
  'careText.plural.xipho': 'xiphos',
  'careText.plural.cerise': 'crevettes cerises',
  'careText.plural.neritine': 'néritines zèbres',
  'careText.plural.rouge': 'poissons rouges',
  'careText.plural.nuage': 'white clouds',
  'careText.compare.temperature': 'Température',
  'careText.compare.ph': 'pH',
  'careText.compare.unknown': 'inconnue',
  'careText.fit.inRange': 'dans la plage',
  'careText.fit.borderline': 'limite',
  'careText.fit.outOfRange': 'hors plage',
  'careText.rangeLabel.preferred': 'Préférée',
  'careText.rangeLabel.single': 'Plage',
  'careText.rangeName.preferred': 'plage préférée',
  'careText.rangeName.single': 'plage',
  'careText.gap.unknown': 'valeur du bac inconnue',
  'careText.gap.above': '{amount} au-dessus de la {range}',
  'careText.gap.below': '{amount} en dessous de la {range}',
  'careText.gap.inside': 'dans la {range}',
} as const;
